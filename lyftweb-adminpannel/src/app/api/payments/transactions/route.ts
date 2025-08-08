import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getPaymentTransactions } from '../../../../services/paymentService';

// GET - Fetch payment transaction logs with filtering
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
    const entityType = searchParams.get('entity_type') || undefined;
    const entityId = searchParams.get('entity_id') || undefined;
    const transactionType = searchParams.get('transaction_type') || undefined;
    const startDate = searchParams.get('start_date') || undefined;
    const endDate = searchParams.get('end_date') || undefined;
    
    // Fetch transaction logs with filters
    const { data, error } = await getPaymentTransactions(
      entityType,
      entityId,
      transactionType,
      startDate,
      endDate
    );
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch transaction logs', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ transactions: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Transaction logs fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
