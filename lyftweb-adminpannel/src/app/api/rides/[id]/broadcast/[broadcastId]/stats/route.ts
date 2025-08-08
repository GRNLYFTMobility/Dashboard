import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../../../../../lib/auth';
import { getBroadcastDeliveryStats } from '../../../../../../../services/broadcastNotificationService';

// GET /api/rides/[id]/broadcast/[broadcastId]/stats - Get delivery statistics for a broadcast
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; broadcastId: string } }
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

    const { id, broadcastId } = params;

    // Verify the broadcast belongs to the specified ride
    const { data: broadcast, error: broadcastError } = await supabaseServer
      .from('notification_broadcasts')
      .select('id')
      .eq('id', broadcastId)
      .eq('ride_id', id)
      .single();

    if (broadcastError) {
      if (broadcastError.code === 'PGRST116') {
        return NextResponse.json({ 
          error: 'Broadcast not found or does not belong to the specified ride' 
        }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error verifying broadcast:', broadcastError);
      }
      return NextResponse.json({ error: 'Failed to verify broadcast' }, { status: 500 });
    }

    // Get delivery statistics
    const stats = await getBroadcastDeliveryStats(broadcastId);

    // Get the current ride status
    const { data: ride, error: rideError } = await supabaseServer
      .from('rides')
      .select('status')
      .eq('id', id)
      .single();

    if (rideError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching ride status:', rideError);
      }
    }

    return NextResponse.json({
      ride_id: id,
      broadcast_id: broadcastId,
      ride_status: ride?.status || 'unknown',
      ...stats
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in get broadcast statistics endpoint:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 