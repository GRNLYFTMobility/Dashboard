import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getPaymentStats } from '../../../../services/paymentService';

// GET - Fetch payment statistics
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
    const startDate = searchParams.get('start_date') || undefined;
    const endDate = searchParams.get('end_date') || undefined;
    
    // Fetch payment statistics
    const { data, error } = await getPaymentStats(startDate, endDate);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch payment statistics', details: error },
        { status: 500 }
      );
    }
    
    // Get service type breakdown
    const { data: serviceBreakdown, error: serviceError } = await supabase
      .from('payments')
      .select(`
        id,
        amount,
        status,
        rides!inner(
          service_type
        )
      `)
      .eq('status', 'completed');
    
    if (serviceError) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error fetching service type breakdown:', serviceError);
      }
      // Continue even if service breakdown fails
    }
    
    // Calculate service type breakdown
    let totalByCab = 0;
    let totalByBike = 0;
    let totalByRickshaw = 0;
    
    interface ServiceBreakdownItem {
      id: string;
      amount: number;
      status: string;
      rides: {
        service_type: string;
      };
    }
    
    if (serviceBreakdown) {
      const typedBreakdown = serviceBreakdown as unknown as any[];
      
      totalByCab = typedBreakdown
        .filter(p => p.rides?.service_type === 'cab')
        .reduce((sum, p) => sum + p.amount, 0);
      
      totalByBike = typedBreakdown
        .filter(p => p.rides?.service_type === 'bike')
        .reduce((sum, p) => sum + p.amount, 0);
      
      totalByRickshaw = typedBreakdown
        .filter(p => p.rides?.service_type === 'rickshaw')
        .reduce((sum, p) => sum + p.amount, 0);
    }
    
    return NextResponse.json({ 
      stats: {
        ...data,
        totalByCab,
        totalByBike,
        totalByRickshaw
      }
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Payment statistics fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
