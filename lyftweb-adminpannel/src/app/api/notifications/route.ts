import { NextRequest, NextResponse } from 'next/server';

import { validatePermission, getSession } from '../../../lib/auth';
import { 
  getScheduledNotifications, 
  sendNotificationNow, 
  getNotificationDeliveryStats 
} from '../../../services/pushNotificationService';
import { NotificationChannel } from '../../../services/notificationService';

// GET /api/notifications - Get scheduled notifications
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'notifications.view');
    if (permissionCheck) {
      return permissionCheck;
    }

    // Parse query parameters
    const url = new URL(request.url);
    const status = url.searchParams.get('status') as 'scheduled' | 'sending' | 'completed' | 'failed' | 'cancelled' | undefined;
    const channel = url.searchParams.get('channel') as NotificationChannel | undefined;
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    // Get notifications
    const notifications = await getScheduledNotifications(status, channel, limit, offset);

    return NextResponse.json({
      count: notifications.length,
      notifications
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in GET /api/notifications:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
}

// POST /api/notifications - Send an immediate notification
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'notifications.create');
    if (permissionCheck) {
      return permissionCheck;
    }

    // Get request body
    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.body || !body.channel || !body.target_type) {
      return NextResponse.json({ 
        error: 'Missing required fields',
        required: ['title', 'body', 'channel', 'target_type'] 
      }, { status: 400 });
    }

    // Validate target type specific fields
    if (body.target_type === 'segment' && !body.target_segment) {
      return NextResponse.json({ 
        error: 'Missing target_segment for segment targeting'
      }, { status: 400 });
    }

    if (body.target_type === 'specific' && (!body.recipient_ids || !Array.isArray(body.recipient_ids) || body.recipient_ids.length === 0)) {
      return NextResponse.json({ 
        error: 'Missing or invalid recipient_ids for specific targeting'
      }, { status: 400 });
    }

    // Send notification
    const result = await sendNotificationNow(
      body.title,
      body.body,
      body.channel,
      body.target_type,
      session.user.id,
      body.data,
      body.target_segment,
      body.recipient_ids
    );

    if (!result.success) {
      return NextResponse.json({ 
        error: 'Failed to send notification',
        details: result.error
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      notified_count: result.notified_count,
      message: `Notification sent successfully to ${result.notified_count} recipients`
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in POST /api/notifications:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 
