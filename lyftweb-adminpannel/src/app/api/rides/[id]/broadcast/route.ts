import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../../../lib/auth';
import { broadcastRideToDrivers } from '../../../../../services/broadcastNotificationService';
import { NotificationChannel } from '../../../../../services/notificationService';

export interface BroadcastRequest {
  radiusKm?: number;
  maxDrivers?: number;
  channels?: NotificationChannel[];
  fallbackDelay?: number;
  fallbackOrder?: NotificationChannel[];
  strategy?: 'sequential' | 'parallel';
  messageTemplates?: {
    [key in NotificationChannel]?: string;
  };
}

// POST /api/rides/[id]/broadcast - Broadcast a ride to nearby drivers
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'rides.edit');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;
    const body: BroadcastRequest = await request.json();

    // Validate ride exists and get location data
    const { data: ride, error: rideError } = await supabaseServer
      .from('rides')
      .select('id, status, pickup_location')
      .eq('id', id)
      .single();

    if (rideError) {
      if (rideError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Ride not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching ride:', rideError);
      }
      return NextResponse.json({ error: 'Failed to fetch ride' }, { status: 500 });
    }

    // Check if ride is in a broadcastable state
    if (ride.status !== 'requested') {
      return NextResponse.json({ 
        error: `Cannot broadcast ride in ${ride.status} status. Ride must be in 'requested' status.` 
      }, { status: 400 });
    }

    // Check if pickup location is available
    if (!ride.pickup_location || !ride.pickup_location.latitude || !ride.pickup_location.longitude) {
      return NextResponse.json({ error: 'Ride does not have pickup location data' }, { status: 400 });
    }

    // Set default values if not provided
    const broadcastConfig = {
      radiusKm: body.radiusKm || 5,
      maxDrivers: body.maxDrivers || 20,
      channels: body.channels || ['push'],
      fallbackDelay: body.fallbackDelay,
      fallbackOrder: body.fallbackOrder,
      messageTemplates: body.messageTemplates
    };

    // Broadcast the ride
    const result = await broadcastRideToDrivers(
      id,
      ride.pickup_location.latitude,
      ride.pickup_location.longitude,
      broadcastConfig,
      body.strategy || 'sequential'
    );

    // Log the broadcast action
    await supabaseServer.from('admin_actions').insert({
      action_type: 'ride_broadcast',
      admin_id: session.user.id,
      details: {
        ride_id: id,
        configuration: broadcastConfig,
        result: {
          notified_count: result.notifiedCount,
          broadcast_id: result.broadcastId
        }
      },
      created_at: new Date().toISOString()
    });

    return NextResponse.json({
      success: result.success,
      broadcast_id: result.broadcastId,
      notified_count: result.notifiedCount,
      channel_stats: result.channelStats,
      message: `Ride broadcast to ${result.notifiedCount} drivers`
    });

  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in ride broadcast endpoint:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
}

// GET /api/rides/[id]/broadcast - Get broadcast history for a ride
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'rides.read');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;

    // Get all broadcasts for this ride
    const { data: broadcasts, error: broadcastsError } = await supabaseServer
      .from('notification_broadcasts')
      .select('id, strategy, config, status, started_at, completed_at, drivers_notified, channel_stats')
      .eq('ride_id', id)
      .order('started_at', { ascending: false });

    if (broadcastsError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching broadcast history:', broadcastsError);
      }
      return NextResponse.json({ error: 'Failed to fetch broadcast history' }, { status: 500 });
    }

    return NextResponse.json({
      ride_id: id,
      broadcasts: broadcasts || []
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in get broadcast history endpoint:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 