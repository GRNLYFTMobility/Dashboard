import { NextRequest, NextResponse } from 'next/server';
import { processScheduledNotification } from '../../../../../../services/pushNotificationService';

// POST /api/notifications/scheduled/[id]/send - Send a scheduled notification immediately
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authentication would be checked here
    
    // Get notification ID from URL params
    const id = params.id;
    if (!id) {
      return NextResponse.json({ 
        error: 'Missing notification ID'
      }, { status: 400 });
    }

    // Process the notification immediately
    const result = await processScheduledNotification(id);

    if (!result.success) {
      return NextResponse.json({ 
        error: 'Failed to process notification',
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
      console.error('Error in POST /api/notifications/scheduled/[id]/send:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 