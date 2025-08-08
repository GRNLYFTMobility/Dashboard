import { NextRequest, NextResponse } from 'next/server';
import { cancelScheduledNotification } from '../../../../../services/pushNotificationService';

// DELETE /api/notifications/scheduled/[id] - Cancel a scheduled notification
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authentication would be checked here
    
    const { id } = params;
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