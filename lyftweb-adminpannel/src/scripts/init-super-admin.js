const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Create a Supabase client with admin privileges
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

async function initSuperAdmin() {
  try {
    
    
    // Delete all existing users except the Super Admin if it exists
    const superAdminEmail = 'admin@lyftindia.in';
    
    // Check if super admin already exists
    const { data: existingSuperAdmin, error: checkError } = await supabaseAdmin
      .from('users')
      .select('id, email, role')
      .eq('email', superAdminEmail)
      .maybeSingle();
    
    if (checkError) {
      process.env.NODE_ENV !== "production" && console.error('Error checking for existing Super Admin:', checkError);
      // If the users table doesn't exist yet, create it
      if (checkError.code === '42P01') { // undefined_table error code
        
        const { error: createTableError } = await supabaseAdmin.rpc('create_users_table');
        if (createTableError) {
          process.env.NODE_ENV !== "production" && console.error('Error creating users table:', createTableError);
          return;
        }
      } else {
        return;
      }
    }
    
    if (existingSuperAdmin) {
      
      
      // Ensure Super Admin has the correct role
      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({ role: 'super_admin' })
        .eq('id', existingSuperAdmin.id);
      
      if (updateError) {
        process.env.NODE_ENV !== "production" && console.error('Error updating Super Admin role:', updateError);
      } else {
        
      }
      
      // Delete all other users
      
      
      // First get their IDs
      const { data: otherUsers, error: fetchError } = await supabaseAdmin
        .from('users')
        .select('id')
        .neq('email', superAdminEmail);
      
      if (fetchError) {
        process.env.NODE_ENV !== "production" && console.error('Error fetching other users:', fetchError);
      } else if (otherUsers && otherUsers.length > 0) {
        
        
        // Delete from the Auth service
        let deletedCount = 0;
        for (const user of otherUsers) {
          const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
          if (!deleteAuthError) {
            deletedCount++;
          }
        }
        
        
        // Delete from the users table
        const { error: deleteDbError } = await supabaseAdmin
          .from('users')
          .delete()
          .neq('email', superAdminEmail);
        
        if (deleteDbError) {
          process.env.NODE_ENV !== "production" && console.error('Error deleting users from database:', deleteDbError);
        } else {
          
        }
      } else {
        
      }
      
      return;
    }
    
    // If Super Admin doesn't exist, create it
    
    
    // Try to create the Super Admin user in Auth
    let authUser;
    try {
      
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: superAdminEmail,
        password: 'lyftindia50k',
        email_confirm: true,
        user_metadata: {
          full_name: 'Super Administrator',
        },
      });
      
      if (error) {
        if (error.code === 'email_exists') {
          
          // User already exists, try to fetch user from auth by email via sign in
          const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
            email: superAdminEmail,
            password: 'lyftindia50k',
          });
          
          if (signInError) throw signInError;
          authUser = signInData;
        } else {
          throw error;
        }
      } else {
        authUser = data;
      }
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error with Super Admin auth user:', error);
      return;
    }
    
    if (!authUser || !authUser.user) {
      process.env.NODE_ENV !== "production" && console.error('Failed to get or create auth user');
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
        password_hash: 'handled_by_supabase_auth',
      });
    
    if (userError) {
      process.env.NODE_ENV !== "production" && console.error('Error creating Super Admin in users table:', userError);
    } else {
      
      
      
    }
  } catch (error) {
    process.env.NODE_ENV !== "production" && console.error('Error initializing Super Admin:', error);
  }
}

// Run the initialization
initSuperAdmin()
  .then(() => {
    
    process.exit(0);
  })
  .catch((error) => {
    process.env.NODE_ENV !== "production" && console.error('Initialization failed:', error);
    process.exit(1);
  }); 