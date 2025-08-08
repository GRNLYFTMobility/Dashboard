import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getUnpaidEarningsForDriver } from '../../../../../services/driverPayoutService';

// GET - Get unpaid earnings for a specific driver
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const driverId = params.id;
    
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
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher', 'operator'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Verify the driver exists
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('id')
      .eq('id', driverId)
      .single();
    
    if (driverError) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Fetch the unpaid earnings
    const { data, error } = await getUnpaidEarningsForDriver(driverId);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch unpaid earnings', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      unpaid_earnings: data
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Unpaid earnings fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 