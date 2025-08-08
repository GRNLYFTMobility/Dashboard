import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getDriverEarnings,
  DriverEarningsFilters
} from '../../../services/driverPayoutService';

// GET - List driver earnings with filtering
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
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
    
    // Get filter parameters from query string
    const searchParams = request.nextUrl.searchParams;
    const filters: DriverEarningsFilters = {
      driver_id: searchParams.get('driver_id') || undefined,
      ride_id: searchParams.get('ride_id') || undefined,
      is_paid: searchParams.get('is_paid') === 'true' ? true : 
               searchParams.get('is_paid') === 'false' ? false : undefined,
      payout_id: searchParams.get('payout_id') || undefined,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined
    };
    
    // Fetch driver earnings with filters
    const { data, error } = await getDriverEarnings(filters);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch driver earnings', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ earnings: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Driver earnings fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
