import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import {
  processRefund,
  getRefundsByPaymentId
} from '../../../../../services/paymentService';

// GET - Get refunds for a payment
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
    
    // Fetch the refunds
    const { data, error } = await getRefundsByPaymentId(paymentId);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch refunds', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ refunds: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Refunds fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Process a refund for a payment
export async function POST(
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
      .select('role, id')
      .eq('email', session.user.email)
      .single();
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Get refund data from request body
    const { amount, reason } = await request.json();
    
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid refund amount' },
        { status: 400 }
      );
    }
    
    if (!reason) {
      return NextResponse.json(
        { error: 'Refund reason is required' },
        { status: 400 }
      );
    }
    
    // Process the refund
    const { data, error } = await processRefund({
      payment_id: paymentId,
      amount,
      reason,
      processed_by: userData.id
    });
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to process refund', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Refund processed successfully',
      refund: data
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Refund processing error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 