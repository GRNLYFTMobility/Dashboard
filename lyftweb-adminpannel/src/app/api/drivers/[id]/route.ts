import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get a single driver's details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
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
    
    // Fetch driver details with vehicle information
    const { data: driver, error } = await supabase
      .from('drivers')
      .select(`
        *,
        vehicle:vehicle_id (
          id,
          make,
          model,
          year,
          color,
          license_plate,
          registration_number,
          insurance_policy_number,
          insurance_expiry,
          type,
          is_active
        ),
        documents:driver_documents (
          id,
          type,
          document_url,
          verification_status,
          verification_notes,
          expiry_date,
          is_verified,
          uploaded_at
        )
      `)
      .eq('id', id)
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    if (!driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Get driver statistics if available
    const { data: stats, error: statsError } = await supabase
      .rpc('get_driver_statistics', { driver_id: id });
      
    if (statsError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver statistics:', statsError);
      }
      // Continue anyway, but without stats
    }
    
    // Get current location if driver is online
    let location = null;
    if (driver.is_online) {
      const { data: locationData, error: locationError } = await supabase
        .from('driver_locations')
        .select('*')
        .eq('driver_id', id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();
        
      if (!locationError && locationData) {
        location = locationData;
      }
    }
    
    return NextResponse.json({
      driver,
      statistics: stats || {},
      current_location: location
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver details:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update driver details and status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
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
    
    if (!['super_admin', 'admin'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const requestData = await request.json();
    
    // Check if driver exists
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id, status, is_verified')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString()
    };
    
    // Only include fields that are provided and should be updateable
    const allowedFields = [
      'full_name', 'phone', 'address', 'status', 'is_verified', 
      'verification_status', 'license_number', 'license_expiry',
      'commission_rate', 'notes'
    ];
    
    allowedFields.forEach(field => {
      if (requestData[field] !== undefined) {
        updateData[field] = requestData[field];
      }
    });
    
    // Special handling for activation/deactivation
    if (requestData.status !== undefined) {
      updateData.status = requestData.status;
      
      // If activating a driver, ensure they are verified
      if (requestData.status === 'active' && !existingDriver.is_verified) {
        return NextResponse.json(
          { error: 'Cannot activate an unverified driver. Please verify documents first.' },
          { status: 400 }
        );
      }
      
      // If deactivating, require a reason
      if (requestData.status === 'inactive' && !requestData.deactivation_reason) {
        return NextResponse.json(
          { error: 'Deactivation reason is required' },
          { status: 400 }
        );
      }
      
      if (requestData.status === 'inactive') {
        updateData.deactivation_reason = requestData.deactivation_reason;
        updateData.deactivated_at = new Date().toISOString();
      } else if (existingDriver.status === 'inactive' && requestData.status === 'active') {
        // Clear deactivation details if reactivating
        updateData.deactivation_reason = null;
        updateData.deactivated_at = null;
      }
    }
    
    // Update driver
    const { data: updatedDriver, error } = await supabase
      .from('drivers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: `update_driver_${requestData.status || 'details'}`,
        resource_type: 'driver',
        resource_id: id,
        details: {
          fields_updated: Object.keys(updateData).filter(key => key !== 'updated_at'),
          status_change: requestData.status ? `${existingDriver.status} -> ${requestData.status}` : null,
          reason: requestData.deactivation_reason || null
        },
      });
    
    return NextResponse.json({ driver: updatedDriver });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating driver details:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 