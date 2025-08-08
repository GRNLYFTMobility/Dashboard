import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { createPayment } from '../../../../../services/paymentService';

// GET - Get payment details for a booking
export async function GET(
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
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher', 'operator'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Fetch payments for this booking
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
      .eq('booking_id', bookingId);
    
    if (paymentsError) {
      return NextResponse.json(
        { error: 'Failed to fetch booking payments', details: paymentsError.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      payments: payments
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Booking payment fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Process advance payment for a booking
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
    
    // Get the booking details
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, rider_id, status, fare_estimate')
      .eq('id', bookingId)
      .single();
    
    if (bookingError) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }
    
    if (!['scheduled', 'confirmed'].includes(booking.status)) {
      return NextResponse.json(
        { error: 'Only scheduled or confirmed bookings can be processed for advance payment' },
        { status: 400 }
      );
    }
    
    // Check if payment already exists
    const { data: existingPayments } = await supabase
      .from('payments')
      .select('id, status')
      .eq('booking_id', bookingId);
    
    if (existingPayments && existingPayments.length > 0) {
      return NextResponse.json(
        { error: 'Payment already exists for this booking', payment: existingPayments[0] },
        { status: 409 }
      );
    }
    
    // Get payment data from request body
    const { payment_method, amount, transaction_id, payment_gateway } = await request.json();
    
    // Use fare estimate from booking or amount from request
    const paymentAmount = amount || booking.fare_estimate;
    
    if (!paymentAmount) {
      return NextResponse.json(
        { error: 'Payment amount is required' },
        { status: 400 }
      );
    }
    
    if (!payment_method) {
      return NextResponse.json(
        { error: 'Payment method is required' },
        { status: 400 }
      );
    }
    
    // Create the payment
    const { data: payment, error: paymentError } = await createPayment({
      booking_id: bookingId,
      rider_id: booking.rider_id,
      amount: paymentAmount,
      status: payment_method === 'cash' ? 'pending' : 'completed',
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
    
    // Update booking status if payment is successful
    if (payment_method !== 'cash') {
      await supabase
        .from('bookings')
        .update({ status: 'confirmed' })
        .eq('id', bookingId);
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Payment processed successfully',
      payment: payment
    }, { status: 201 });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Booking payment processing error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 