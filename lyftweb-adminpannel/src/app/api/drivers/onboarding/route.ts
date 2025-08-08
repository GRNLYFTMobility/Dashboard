import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Create a new driver (onboarding)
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
      full_name,
      email,
      phone,
      license_number,
      license_expiry,
      address,
      date_of_birth,
      vehicle_details,
      documents = []
    } = await request.json();
    
    // Validate required fields
    if (!full_name || !email || !phone) {
      return NextResponse.json(
        { error: 'Full name, email, and phone are required' },
        { status: 400 }
      );
    }
    
    // Start a transaction
    const { data, error } = await supabase.rpc('begin_driver_onboarding', {
      driver_data: {
        full_name,
        email,
        phone,
        license_number,
        license_expiry,
        address,
        date_of_birth,
        created_by: session.user.id,
        is_verified: false,
        verification_status: 'pending',
        status: 'pending'
      },
      vehicle_data: vehicle_details || null,
      document_data: documents || []
    });
    
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Get the newly created driver
    const { data: driver, error: driverError } = await supabase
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
        ),
        documents:driver_documents (
          id,
          type,
          document_url,
          verification_status,
          uploaded_at
        )
      `)
      .eq('email', email)
      .single();
      
    if (driverError) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error fetching new driver:', driverError);
      }
      return NextResponse.json(
        { error: 'Driver created but failed to retrieve details', driver_id: data.driver_id },
        { status: 201 }
      );
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: 'driver_onboarding',
        resource_type: 'driver',
        resource_id: driver.id,
        details: {
          email,
          document_count: documents.length,
          has_vehicle: !!vehicle_details
        },
      });
    
    return NextResponse.json({ driver }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in driver onboarding:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get onboarding steps and requirements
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
    
    // Verify user is authenticated
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get document requirements
    const { data: documentRequirements, error: docError } = await supabase
      .from('document_requirements')
      .select('*')
      .order('order', { ascending: true });
      
    if (docError) {
      return NextResponse.json(
        { error: docError.message },
        { status: 500 }
      );
    }
    
    // Get vehicle types
    const { data: vehicleTypes, error: vehicleError } = await supabase
      .from('vehicle_types')
      .select('*')
      .order('name', { ascending: true });
      
    if (vehicleError) {
      return NextResponse.json(
        { error: vehicleError.message },
        { status: 500 }
      );
    }
    
    // Get onboarding steps
    const { data: onboardingSteps, error: stepsError } = await supabase
      .from('onboarding_steps')
      .select('*')
      .eq('type', 'driver')
      .order('step_number', { ascending: true });
      
    if (stepsError) {
      return NextResponse.json(
        { error: stepsError.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      document_requirements: documentRequirements || [],
      vehicle_types: vehicleTypes || [],
      onboarding_steps: onboardingSteps || []
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching onboarding requirements:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 
