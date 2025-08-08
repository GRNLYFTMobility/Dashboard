import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get all drivers with optional filtering
export async function GET(request: NextRequest) {
  try {
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin', 'operations_manager'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Get URL parameters for pagination and filtering
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const status = url.searchParams.get('status'); // 'active', 'inactive', 'pending', 'rejected'
    const availability = url.searchParams.get('availability'); // 'online', 'offline'
    const vehicleType = url.searchParams.get('vehicleType');
    const verificationStatus = url.searchParams.get('verificationStatus'); // 'verified', 'unverified', 'pending'
    const sortBy = url.searchParams.get('sortBy') || 'created_at';
    const sortOrder = url.searchParams.get('sortOrder') || 'desc';

    // Calculate offset based on page and limit
    const offset = (page - 1) * limit;
    
    // Build query
    let query = supabase
      .from('drivers')
      .select(`
        *,
        vehicle:vehicle_id (
          id,
          make,
          model,
          year,
          color,
          license_plate
        )
      `, { count: 'exact' });
      
    // Apply status filter if provided
    if (status) {
      query = query.eq('status', status);
    }
    
    // Apply availability filter if provided
    if (availability === 'online') {
      query = query.eq('is_online', true);
    } else if (availability === 'offline') {
      query = query.eq('is_online', false);
    }
    
    // Apply vehicle type filter if provided
    if (vehicleType) {
      query = query.eq('vehicle.type', vehicleType);
    }
    
    // Apply verification status filter if provided
    if (verificationStatus === 'verified') {
      query = query.eq('is_verified', true);
    } else if (verificationStatus === 'unverified') {
      query = query.eq('is_verified', false);
    } else if (verificationStatus === 'pending') {
      query = query.eq('verification_status', 'pending');
    }
    
    // Apply sorting
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });
    
    // Apply pagination
    query = query.range(offset, offset + limit - 1);
    
    // Execute query
    const { data: drivers, error, count } = await query;
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Format response with pagination info
    return NextResponse.json({
      drivers,
      pagination: {
        total: count || 0,
        page,
        limit,
        pages: count ? Math.ceil(count / limit) : 0
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching drivers:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Search drivers
export async function POST(request: NextRequest) {
  try {
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin', 'operations_manager'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const { 
      searchTerm, 
      page = 1, 
      limit = 20, 
      status,
      availability,
      vehicleType,
      verificationStatus,
      sortBy = 'created_at', 
      sortOrder = 'desc' 
    } = await request.json();
    
    if (!searchTerm) {
      return NextResponse.json(
        { error: 'Search term is required' },
        { status: 400 }
      );
    }
    
    // Calculate offset based on page and limit
    const offset = (page - 1) * limit;
    
    // Build query for search
    let query = supabase
      .from('drivers')
      .select(`
        *,
        vehicle:vehicle_id (
          id,
          make,
          model,
          year,
          color,
          license_plate
        )
      `, { count: 'exact' })
      .or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,license_number.ilike.%${searchTerm}%`);
      
    // Apply status filter if provided
    if (status) {
      query = query.eq('status', status);
    }
    
    // Apply availability filter if provided
    if (availability === 'online') {
      query = query.eq('is_online', true);
    } else if (availability === 'offline') {
      query = query.eq('is_online', false);
    }
    
    // Apply vehicle type filter if provided
    if (vehicleType) {
      query = query.eq('vehicle.type', vehicleType);
    }
    
    // Apply verification status filter if provided
    if (verificationStatus === 'verified') {
      query = query.eq('is_verified', true);
    } else if (verificationStatus === 'unverified') {
      query = query.eq('is_verified', false);
    } else if (verificationStatus === 'pending') {
      query = query.eq('verification_status', 'pending');
    }
    
    // Apply sorting
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });
    
    // Apply pagination
    query = query.range(offset, offset + limit - 1);
    
    // Execute query
    const { data: drivers, error, count } = await query;
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Format response with pagination info
    return NextResponse.json({
      drivers,
      pagination: {
        total: count || 0,
        page,
        limit,
        pages: count ? Math.ceil(count / limit) : 0
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error searching drivers:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 
