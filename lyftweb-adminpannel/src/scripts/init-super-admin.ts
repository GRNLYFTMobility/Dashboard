import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

// Create a Supabase client with admin privileges
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

async function initSuperAdmin() {
  try {
    
    
    // Initialize the RBAC system first
    const { error: rbacError } = await supabaseAdmin.rpc('initialize_rbac_system');
    if (rbacError) {
      console.error('Error initializing RBAC system:', rbacError);
      return;
    }
    
    // Delete all existing users except the Super Admin if it exists
    const superAdminEmail = 'admin@lyftindia.in';
    
    // Check if super admin already exists
    const { data: existingSuperAdmin } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('email', superAdminEmail)
      .single();
    
    if (existingSuperAdmin) {
      
      
      // Ensure Super Admin has the correct role
      await supabaseAdmin
        .from('users')
        .update({ role: 'super_admin' })
        .eq('email', superAdminEmail);
      
      // Delete all other users
      
      
      // First get their IDs
      const { data: otherUsers } = await supabaseAdmin
        .from('users')
        .select('id')
        .neq('email', superAdminEmail);
      
      if (otherUsers && otherUsers.length > 0) {
        // Delete from the Auth service
        for (const user of otherUsers) {
          await supabaseAdmin.auth.admin.deleteUser(user.id);
        }
        
        // Delete from the users table
        await supabaseAdmin
          .from('users')
          .delete()
          .neq('email', superAdminEmail);
      }
      
      
      return;
    }
    
    // If Super Admin doesn't exist, create it
    
    
    // First, delete all users
    const { data: allUsers } = await supabaseAdmin
      .from('users')
      .select('id');
    
    if (allUsers && allUsers.length > 0) {
      // Delete from Auth service
      for (const user of allUsers) {
        await supabaseAdmin.auth.admin.deleteUser(user.id);
      }
      
      // Delete from users table
      await supabaseAdmin
        .from('users')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');  // A non-existent ID
    }
    
    // Create the Super Admin user
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: superAdminEmail,
      password: 'lyftindia50k',
      email_confirm: true,
      user_metadata: {
        full_name: 'Super Administrator',
      },
    });
    
    if (authError) {
      console.error('Error creating Super Admin auth user:', authError);
      return;
    }
    
    // Create Super Admin in users table
    const { error: userError } = await supabaseAdmin
      .from('users')
      .insert({
        id: authUser.user.id,
        email: superAdminEmail,
        full_name: 'Super Administrator',
        role: 'super_admin',
      });
    
    if (userError) {
      console.error('Error creating Super Admin in users table:', userError);
      return;
    }
    
    
    
    
  } catch (error) {
    console.error('Error initializing Super Admin:', error);
  }
}

// Run the initialization
initSuperAdmin()
  .then(() => {
    
    process.exit(0);
  })
  .catch((error) => {
    console.error('Initialization failed:', error);
    process.exit(1);
  }); 
