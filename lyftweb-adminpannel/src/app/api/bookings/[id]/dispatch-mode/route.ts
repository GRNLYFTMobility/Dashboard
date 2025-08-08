import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { updateBookingDispatchMode } from '../../../../../services/bookingService';

// POST - Update booking dispatch mode
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const bookingId = params.id;
    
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
    
    // Get the dispatch mode from request body
    const { dispatch_mode } = await request.json();
    
    if (!dispatch_mode || !['manual', 'auto', 'smart', 'hybrid'].includes(dispatch_mode)) {
      return NextResponse.json(
        { error: 'Valid dispatch mode is required' },
        { status: 400 }
      );
    }
    
    // Verify the booking exists
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, status')
      .eq('id', bookingId)
      .single();
    
    if (bookingError) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }
    
    // Update the dispatch mode
    const { data, error } = await updateBookingDispatchMode(bookingId, dispatch_mode);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to update dispatch mode', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Booking dispatch mode updated successfully',
      booking: data
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Dispatch mode update error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 