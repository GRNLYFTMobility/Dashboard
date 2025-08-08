import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { createPayment } from '../../../../../services/paymentService';
import { calculateDriverEarnings } from '../../../../../services/driverPayoutService';

// GET - Get payment details for a ride
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const rideId = params.id;
    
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
    
    // Fetch payments for this ride
    const { data: payments, error: paymentsError } = await supabase
      .from('payments')
      .select(`
        id,
        ride_id,
        booking_id,
        rider_id,
        amount,
        status,
        payment_method,
        transaction_id,
        created_at,
        updated_at
      `)
      .eq('ride_id', rideId);
    
    if (paymentsError) {
      return NextResponse.json(
        { error: 'Failed to fetch ride payments', details: paymentsError.message },
        { status: 500 }
      );
    }
    
    // Fetch driver earnings for this ride, if any
    const { data: earnings, error: earningsError } = await supabase
      .from('driver_earnings')
      .select(`
        id,
        driver_id,
        earnings_amount,
        platform_fee,
        tax_amount,
        is_paid,
        created_at
      `)
      .eq('ride_id', rideId);
    
    if (earningsError) {
      return NextResponse.json(
        { error: 'Failed to fetch driver earnings', details: earningsError.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      payments: payments,
      driver_earnings: earnings
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Ride payment fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Process payment for a ride
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const rideId = params.id;
    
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
    
    // Get the ride details
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, rider_id, status, fare, booking_id')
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
        { error: 'Only completed rides can be processed for payment' },
        { status: 400 }
      );
    }
    
    // Check if payment already exists
    const { data: existingPayments } = await supabase
      .from('payments')
      .select('id, status')
      .eq('ride_id', rideId);
    
    if (existingPayments && existingPayments.length > 0) {
      return NextResponse.json(
        { error: 'Payment already exists for this ride', payment: existingPayments[0] },
        { status: 409 }
      );
    }
    
    // Get payment data from request body
    const { payment_method = 'cash', amount, transaction_id, payment_gateway } = await request.json();
    
    // Use fare from ride or amount from request
    const paymentAmount = amount || ride.fare;
    
    if (!paymentAmount) {
      return NextResponse.json(
        { error: 'Payment amount is required' },
        { status: 400 }
      );
    }
    
    // Create the payment
    const { data: payment, error: paymentError } = await createPayment({
      ride_id: rideId,
      booking_id: ride.booking_id,
      rider_id: ride.rider_id,
      amount: paymentAmount,
      status: 'completed', // Auto-complete for the demo
      payment_method,
      transaction_id,
      payment_gateway: payment_gateway || 'internal'
    });
    
    if (paymentError) {
      return NextResponse.json(
        { error: 'Failed to create payment', details: paymentError },
        { status: 500 }
      );
    }
    
    // Calculate driver earnings
    const { data: earnings, error: earningsError } = await calculateDriverEarnings(rideId);
    
    if (earningsError) {
      if (process.env.NODE_ENV !== "production") {
      console.warn(`Warning: Driver earnings calculation failed: ${earningsError}`);
      }
      // Continue even if earnings calculation fails
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Payment processed successfully',
      payment: payment,
      driver_earnings: earnings || null
    }, { status: 201 });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Ride payment processing error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 