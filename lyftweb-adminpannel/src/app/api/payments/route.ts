import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getPayments, 
  createPayment, 
  PaymentFilters,
  PaymentData
} from '../../../services/paymentService';

// GET - List payments with filtering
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
    const filters: PaymentFilters = {
      status: searchParams.get('status') || undefined,
      rider_id: searchParams.get('rider_id') || undefined,
      payment_method: searchParams.get('payment_method') || undefined,
      service_type: searchParams.get('service_type') || undefined,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      ride_id: searchParams.get('ride_id') || undefined,
      booking_id: searchParams.get('booking_id') || undefined
    };
    
    // Fetch payments with filters
    const { data, error } = await getPayments(filters);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch payments', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ payments: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Payments fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Create a new payment
export async function POST(request: NextRequest) {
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
    
    const hasPermission = userData?.role && ['admin', 'super_admin'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Get payment data from request body
    const paymentData: PaymentData = await request.json();
    
    // Validate required fields
    if (!paymentData.rider_id || !paymentData.amount || !paymentData.payment_method) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Create the payment
    const { data, error } = await createPayment(paymentData);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to create payment', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      payment: data
    }, { status: 201 });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Payment creation error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
