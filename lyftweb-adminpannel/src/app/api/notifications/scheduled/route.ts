import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';
import { 
  scheduleNotification, 
  cancelScheduledNotification
} from '../../../../services/pushNotificationService';
import { NotificationChannel } from '../../../../services/notificationService';

// POST /api/notifications/scheduled - Schedule a notification
export async function POST(request: NextRequest) {
  try {
    // Authentication would be checked here
    // For now, using a simplified approach
    
    // Get request body
    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.body || !body.channel || !body.target_type || !body.scheduled_at) {
      return NextResponse.json({ 
        error: 'Missing required fields',
        required: ['title', 'body', 'channel', 'target_type', 'scheduled_at'] 
      }, { status: 400 });
    }

    // Parse scheduled time
    const scheduledAt = new Date(body.scheduled_at);
    if (isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ 
        error: 'Invalid scheduled_at time format, must be ISO date string'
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

    // Schedule the notification
    const result = await scheduleNotification(
      body.title,
      body.body,
      body.channel as NotificationChannel,
      body.target_type,
      scheduledAt,
      body.created_by || 'api',
      body.template_id,
      body.variables,
      body.target_segment,
      body.recipient_ids,
      body.repeat_type || 'none',
      body.repeat_config
    );

    if (!result.success) {
      return NextResponse.json({ 
        error: 'Failed to schedule notification',
        details: result.error
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      notification_id: result.notification_id,
      scheduled_at: scheduledAt.toISOString(),
      message: 'Notification scheduled successfully'
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in POST /api/notifications/scheduled:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
}

// DELETE /api/notifications/scheduled/[id] - Cancel a scheduled notification
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authentication would be checked here
    
    const id = request.url.split('/').pop();
    if (!id) {
      return NextResponse.json({ 
        error: 'Missing notification ID'
      }, { status: 400 });
    }

    // Cancel the notification
    const success = await cancelScheduledNotification(id);

    if (!success) {
      return NextResponse.json({ 
        error: 'Failed to cancel notification or notification already sent'
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Notification cancelled successfully'
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in DELETE /api/notifications/scheduled/[id]:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 
