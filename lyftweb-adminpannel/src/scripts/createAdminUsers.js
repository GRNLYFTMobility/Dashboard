// Script to create admin users for Lyft India Admin Panel
// Run this script with Node.js to create the admin users

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Service key needed for admin operations

if (!supabaseUrl || !supabaseServiceKey) {
  process.env.NODE_ENV !== "production" && console.error('Error: Missing environment variables');
  process.env.NODE_ENV !== "production" && console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Admin user definitions
const adminUsers = [
  {
    email: 'superadmin@lyftindia.com',
    password: 'lyftindia50k',
    full_name: 'Super Admin',
    role: 'super_admin'
  },
  {
    email: 'admin@lyftindia.com',
    password: 'lyftindia50k',
    full_name: 'Admin User',
    role: 'admin'
  },
  {
    email: 'operator@lyftindia.com',
    password: 'lyftindia50k',
    full_name: 'Demo Operator',
    role: 'operator'
  },
  {
    email: 'dispatcher@lyftindia.com',
    password: 'lyftindia50k',
    full_name: 'Demo Dispatcher',
    role: 'dispatcher'
  }
];

async function createUser(userData) {
  try {
    
    
    // Step 1: Create the user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true // Auto-confirm email so the user can login immediately
    });
    
    if (authError) {
      throw authError;
    }
    
    
    
    // Step 2: Add user to the users table with role information
    const { error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role
      });
    
    if (userError) {
      throw userError;
    }
    
    
    return true;
  } catch (error) {
    // Check if it's a "User already registered" error, which is fine
    if (error.message && error.message.includes('already registered')) {
      
      
      // Try to get the existing user
      const { data: existingAuthUser, error: getUserError } = await supabase.auth.admin
        .listUsers({ filter: `email eq ${userData.email}` });
      
      if (getUserError) {
        process.env.NODE_ENV !== "production" && console.error(`- Error finding existing user: ${getUserError.message}`);
        return false;
      }
      
      // If we found the user, update the role in the users table
      if (existingAuthUser && existingAuthUser.users && existingAuthUser.users.length > 0) {
        const userId = existingAuthUser.users[0].id;
        
        const { error: updateError } = await supabase
          .from('users')
          .upsert({
            id: userId,
            email: userData.email,
            full_name: userData.full_name,
            role: userData.role
          });
        
        if (updateError) {
          process.env.NODE_ENV !== "production" && console.error(`- Error updating user role: ${updateError.message}`);
          return false;
        }
        
        
        return true;
      }
    }
    
    process.env.NODE_ENV !== "production" && console.error(`Error creating user ${userData.email}:`, error.message);
    return false;
  }
}

async function createAllUsers() {
  
  
  for (const userData of adminUsers) {
    await createUser(userData);
    
  }
  
  
}

createAllUsers()
  .catch(error => {
    process.env.NODE_ENV !== "production" && console.error('Fatal error:', error);
    process.exit(1);
  }); 