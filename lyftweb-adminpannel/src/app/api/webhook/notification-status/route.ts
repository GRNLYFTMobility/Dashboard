import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';
import { updateDeliveryStatus as updateBroadcastDeliveryStatus } from '../../../../services/broadcastNotificationService';
import { updateDeliveryStatus as updatePushDeliveryStatus } from '../../../../services/pushNotificationService';
import { createHmac, timingSafeEqual } from 'crypto';

type DeliveryStatusWebhookPayload = {
  provider: string;
  event_type: string;
  notification_id: string;
  delivery_id?: string;
  token: string;
  status: 'delivered' | 'read' | 'failed';
  timestamp: string;
  metadata?: Record<string, any>;
  error?: {
    code: string;
    message: string;
  };
};

/**
 * Validate webhook signature to ensure authenticity
 */
async function validateWebhookSignature(request: NextRequest): Promise<boolean> {
  try {
    const signature = request.headers.get('x-notification-signature');
    if (!signature) return false;
    
    const webhookSecret = process.env.NOTIFICATION_WEBHOOK_SECRET;
    if (!webhookSecret) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Notification webhook secret is not configured');
      }
      return false;
    }
    
    // Get raw request body as text
    const clonedRequest = request.clone();
    const rawBody = await clonedRequest.text();
    
    // Compute signature
    const hmac = createHmac('sha256', webhookSecret);
    hmac.update(rawBody);
    const computedSignature = hmac.digest('hex');
    
    // Timing-safe comparison of signatures
    return timingSafeEqual(
      Buffer.from(computedSignature),
      Buffer.from(signature)
    );
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error validating webhook signature:', error);
    }
    return false;
  }
}

/**
 * Handle delivery status webhooks from different notification providers
 */
export async function POST(request: NextRequest) {
  try {
    // Skip signature validation in development
    if (process.env.NODE_ENV !== 'development') {
      // Validate webhook signature
      const isValid = await validateWebhookSignature(request);
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }
    
    const payload: DeliveryStatusWebhookPayload = await request.json();
    
    // Validate required fields
    if (!payload.notification_id || !payload.status || !payload.token) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // Log the webhook request
    await supabaseServer.from('webhook_logs').insert({
      provider: payload.provider,
      event_type: payload.event_type,
      payload: payload,
      processed_at: new Date().toISOString()
    });
    
    let success = false;
    
    // Try to update status in the scheduled notification system first
    success = await updatePushDeliveryStatus(
      payload.token,
      payload.notification_id,
      payload.status,
      payload.error?.message
    );
    
    // If not found there, try the broadcast system
    if (!success && payload.delivery_id) {
      success = await updateBroadcastDeliveryStatus(
        payload.delivery_id,
        payload.status,
        payload.error?.message
      );
    }
    
    if (!success) {
      return NextResponse.json({ error: 'Failed to update delivery status' }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      message: `Delivery status updated to ${payload.status}`
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error processing notification webhook:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message
    }, { status: 500 });
  }
}

/**
 * Provide documentation for the webhook integration
 */
export async function GET() {
  return NextResponse.json({
    name: 'Notification Status Webhook',
    description: 'Endpoint for receiving delivery status updates from notification providers',
    version: '1.0',
    required_headers: {
      'x-notification-signature': 'HMAC-SHA256 signature of the payload using the webhook secret'
    },
    expected_payload: {
      provider: 'Service provider name (e.g., "firebase", "twilio", "sendgrid")',
      event_type: 'Event type (e.g., "delivery.success", "delivery.failure")',
      notification_id: 'The notification ID in our system',
      delivery_id: 'Optional delivery ID for broadcast notifications',
      token: 'The device token or recipient identifier',
      status: 'One of: "delivered", "read", "failed"',
      timestamp: 'ISO-8601 timestamp of the event',
      metadata: 'Optional provider-specific metadata',
      error: 'Optional error details if status is "failed"'
    },
    documentation_url: 'https://docs.lyftindia.com/api/webhooks/notification-status'
  });
} 
