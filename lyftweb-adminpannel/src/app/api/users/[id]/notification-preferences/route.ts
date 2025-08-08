import { NextRequest, NextResponse } from 'next/server';
import { 
  getUserNotificationPreferences,
  updateUserNotificationPreference 
} from '../../../../../services/pushNotificationService';
import { NotificationChannel } from '../../../../../services/notificationService';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    
    // Parse query parameters
    const url = new URL(request.url);
    const userType = url.searchParams.get('user_type') as 'driver' | 'rider';
    
    if (!userType || (userType !== 'driver' && userType !== 'rider')) {
      return NextResponse.json({ 
        error: 'Valid user_type (driver or rider) is required' 
      }, { status: 400 });
    }
    
    // Get user preferences
    const preferences = await getUserNotificationPreferences(id, userType);
    
    return NextResponse.json({ preferences });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching notification preferences:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message
    }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    
    // Get request body
    const body = await request.json();
    
    // Validate required fields
    if (!body.user_type || !body.notification_type || !body.channel || body.enabled === undefined) {
      return NextResponse.json({ 
        error: 'Missing required fields',
        required: ['user_type', 'notification_type', 'channel', 'enabled'] 
      }, { status: 400 });
    }
    
    if (body.user_type !== 'driver' && body.user_type !== 'rider') {
      return NextResponse.json({ 
        error: 'user_type must be either "driver" or "rider"' 
      }, { status: 400 });
    }
    
    if (typeof body.enabled !== 'boolean') {
      return NextResponse.json({ 
        error: 'enabled must be a boolean value' 
      }, { status: 400 });
    }
    
    // Update preference
    const success = await updateUserNotificationPreference(
      id,
      body.user_type,
      body.notification_type,
      body.channel as NotificationChannel,
      body.enabled
    );
    
    if (!success) {
      return NextResponse.json({ 
        error: 'Failed to update notification preference' 
      }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Notification preference updated successfully'
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating notification preferences:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message
    }, { status: 500 });
  }
} 