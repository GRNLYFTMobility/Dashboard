import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import {
  getPaymentById,
  updatePaymentStatus
} from '../../../../services/paymentService';

// GET - Get a single payment by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const paymentId = params.id;
    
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
    
    // Fetch the payment
    const { data, error } = await getPaymentById(paymentId);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch payment', details: error },
        { status: error.includes('not found') ? 404 : 500 }
      );
    }
    
    return NextResponse.json({ payment: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Payment fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Update a payment's status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const paymentId = params.id;
    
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
    
    // Get update data from request body
    const { status, gateway_response } = await request.json();
    
    if (!status || !['pending', 'completed', 'failed', 'refunded'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status value' },
        { status: 400 }
      );
    }
    
    // Update the payment status
    const { data, error } = await updatePaymentStatus(paymentId, status, gateway_response);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to update payment status', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      payment: data
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Payment status update error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 