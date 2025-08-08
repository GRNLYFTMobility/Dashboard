import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get vehicle details for a driver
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
    
    if (!['super_admin', 'admin', 'operations_manager', 'support_agent'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Get the driver with vehicle ID
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('vehicle_id')
      .eq('id', id)
      .single();
      
    if (driverError || !driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    if (!driver.vehicle_id) {
      return NextResponse.json(
        { error: 'Driver has no associated vehicle' },
        { status: 404 }
      );
    }
    
    // Fetch vehicle details
    const { data: vehicle, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', driver.vehicle_id)
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ vehicle });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching vehicle details:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update or assign a vehicle to a driver
export async function POST(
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
    
    // Check if driver exists
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id, vehicle_id')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const { 
      vehicle_id,
      vehicle_details,
      // New vehicle details if creating a new one
      make,
      model,
      year,
      color,
      license_plate,
      registration_number,
      type,
      insurance_policy_number,
      insurance_expiry
    } = await request.json();
    
    // Either vehicle_id or vehicle_details must be provided
    if (!vehicle_id && !vehicle_details && !make) {
      return NextResponse.json(
        { error: 'Either vehicle ID or vehicle details must be provided' },
        { status: 400 }
      );
    }
    
    let vehicleId = vehicle_id;
    
    // If vehicle details are provided, create a new vehicle
    if (!vehicleId && (vehicle_details || make)) {
      const newVehicle = vehicle_details || {
        make,
        model,
        year,
        color,
        license_plate,
        registration_number,
        type,
        insurance_policy_number,
        insurance_expiry,
        is_active: true,
        created_at: new Date().toISOString(),
        created_by: session.user.id
      };
      
      // Insert the new vehicle
      const { data: insertedVehicle, error: insertError } = await supabase
        .from('vehicles')
        .insert(newVehicle)
        .select()
        .single();
        
      if (insertError) {
        return NextResponse.json(
          { error: insertError.message },
          { status: 500 }
        );
      }
      
      vehicleId = insertedVehicle.id;
    }
    
    // Update the driver with the vehicle ID
    const { data: updatedDriver, error: updateError } = await supabase
      .from('drivers')
      .update({
        vehicle_id: vehicleId,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
      
    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }
    
    // Get the vehicle details
    const { data: vehicle, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('id', vehicleId)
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
        action: existingDriver.vehicle_id ? 'update_driver_vehicle' : 'assign_driver_vehicle',
        resource_type: 'driver',
        resource_id: id,
        details: {
          vehicle_id: vehicleId,
          previous_vehicle_id: existingDriver.vehicle_id,
          vehicle_make: vehicle.make,
          vehicle_model: vehicle.model
        },
      });
    
    return NextResponse.json({
      driver: updatedDriver,
      vehicle
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error managing driver vehicle:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update existing vehicle details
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
    
    // Get the driver with vehicle ID
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('vehicle_id')
      .eq('id', id)
      .single();
      
    if (driverError || !driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    if (!driver.vehicle_id) {
      return NextResponse.json(
        { error: 'Driver has no associated vehicle' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const requestData = await request.json();
    
    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: session.user.id
    };
    
    // Only include fields that are provided and should be updateable
    const allowedFields = [
      'make', 'model', 'year', 'color', 'license_plate', 
      'registration_number', 'type', 'insurance_policy_number',
      'insurance_expiry', 'is_active'
    ];
    
    allowedFields.forEach(field => {
      if (requestData[field] !== undefined) {
        updateData[field] = requestData[field];
      }
    });
    
    // Update the vehicle
    const { data: updatedVehicle, error } = await supabase
      .from('vehicles')
      .update(updateData)
      .eq('id', driver.vehicle_id)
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
        action: 'update_vehicle_details',
        resource_type: 'vehicle',
        resource_id: driver.vehicle_id,
        details: {
          driver_id: id,
          fields_updated: Object.keys(updateData).filter(key => !['updated_at', 'updated_by'].includes(key))
        },
      });
    
    return NextResponse.json({ vehicle: updatedVehicle });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating vehicle details:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 