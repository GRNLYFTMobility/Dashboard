import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { calculateDriverEarnings } from '../../../../../services/driverPayoutService';

// POST - Calculate driver earnings for a specific ride
export async function POST(
  request: NextRequest,
  { params }: { params: { ride_id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const rideId = params.ride_id;
    
    // Authorize the request
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user role has permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Verify the ride exists and has completed status
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, status, driver_id')
      .eq('id', rideId)
      .single();
    
    if (rideError) {
      return NextResponse.json(
        { error: 'Ride not found' },
        { status: 404 }
      );
    }
    
    if (ride.status !== 'completed') {
      return NextResponse.json(
        { error: 'Earnings can only be calculated for completed rides' },
        { status: 400 }
      );
    }
    
    if (!ride.driver_id) {
      return NextResponse.json(
        { error: 'No driver assigned to this ride' },
        { status: 400 }
      );
    }
    
    // Check if earnings already exist for this ride
    const { data: existingEarnings } = await supabase
      .from('driver_earnings')
      .select('id')
      .eq('ride_id', rideId);
    
    if (existingEarnings && existingEarnings.length > 0) {
      return NextResponse.json(
        { error: 'Earnings have already been calculated for this ride' },
        { status: 409 }
      );
    }
    
    // Calculate the earnings
    const { data, error } = await calculateDriverEarnings(rideId);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to calculate driver earnings', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Driver earnings calculated successfully',
      earning: data
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Driver earnings calculation error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 