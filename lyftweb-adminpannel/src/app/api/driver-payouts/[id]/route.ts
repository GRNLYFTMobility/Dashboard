import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import {
  getDriverPayoutById,
  updateDriverPayoutStatus
} from '../../../../services/driverPayoutService';

// GET - Get a single driver payout by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const payoutId = params.id;
    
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
    
    // Fetch the payout
    const { data, error } = await getDriverPayoutById(payoutId);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch driver payout', details: error },
        { status: error.includes('not found') ? 404 : 500 }
      );
    }
    
    return NextResponse.json({ payout: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Driver payout fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Update a driver payout's status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const payoutId = params.id;
    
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
    const { status, transaction_id } = await request.json();
    
    if (!status || !['pending', 'processing', 'completed', 'failed'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status value' },
        { status: 400 }
      );
    }
    
    // Update the payout status
    const { success, error } = await updateDriverPayoutStatus(payoutId, status, transaction_id);
    
    if (!success || error) {
      return NextResponse.json(
        { error: 'Failed to update payout status', details: error },
        { status: 500 }
      );
    }
    
    // Get the updated payout data
    const { data: updatedPayout } = await getDriverPayoutById(payoutId);
    
    return NextResponse.json({ 
      success: true,
      payout: updatedPayout
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Driver payout status update error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 