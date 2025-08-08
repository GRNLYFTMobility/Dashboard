import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

// Handle login requests
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    // Check if the email and password are provided
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Sign in with email and password
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    // Handle authentication errors
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }

    // Fetch user role from the users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role, full_name')
      .eq('email', email)
      .single();

    if (userError || !userData) {
      // User in auth but not in users table - handle this edge case
      // You might want to create a record in the users table here
      return NextResponse.json(
        { 
          user: data.user,
          session: data.session,
          role: 'user', // Default role
          full_name: null
        },
        { status: 200 }
      );
    }

    // Return the user data with session
    return NextResponse.json(
      { 
        user: data.user,
        session: data.session,
        role: userData.role,
        full_name: userData.full_name
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle logout requests
export async function DELETE(request: NextRequest) {
  const cookieStore = cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  // Sign out the user
  await supabase.auth.signOut();
  
  return NextResponse.json({ message: 'Logged out successfully' });
}

// Check authentication status
export async function GET(request: NextRequest) {
  const cookieStore = cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }
  
  // Fetch user data with role
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('role, full_name')
    .eq('email', session.user.email)
    .single();
  
  return NextResponse.json({
    authenticated: true,
    user: session.user,
    role: userData?.role || 'user',
    full_name: userData?.full_name || null
  });
} 
