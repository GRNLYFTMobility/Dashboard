const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Get Supabase credentials from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Check if the skipDriverBackfill flag is passed
const skipDriverBackfill = process.argv.includes('--skip-driver-backfill');

if (!supabaseUrl || !supabaseServiceKey) {
  process.env.NODE_ENV !== "production" && console.error('Missing Supabase credentials. Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in your environment.');
  process.exit(1);
}

// Initialize Supabase client with service role key (for admin access)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  try {
    
    
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, '../sql/city_name_migration.sql');
    let migrationSql = fs.readFileSync(migrationPath, 'utf8');
    
    // If skipDriverBackfill is true, remove the driver backfill part
    if (skipDriverBackfill) {
      
      // Replace the driver backfill DO block with a comment
      migrationSql = migrationSql.replace(
        /-- Backfill city_name in drivers table[\s\S]*?END \$\$;/m,
        '-- Driver backfill skipped via command line parameter'
      );
    }
    
    // Split the SQL into separate statements
    const statements = migrationSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    // Execute each statement
    for (const [index, statement] of statements.entries()) {
      
      
      const { error } = await supabase.rpc('exec_sql', { sql: statement + ';' });
      
      if (error) {
        process.env.NODE_ENV !== "production" && console.error(`Error executing statement ${index + 1}:`, error);
        process.env.NODE_ENV !== "production" && console.error('Statement:', statement);
        throw error;
      }
    }
    
    
    
    // Verify the migration results
    const { data: ridesWithCity, error: ridesError } = await supabase
      .from('rides')
      .select('city_name')
      .not('city_name', 'is', null)
      .limit(5);
    
    if (ridesError) {
      process.env.NODE_ENV !== "production" && console.error('Error verifying rides migration:', ridesError);
    } else {
      
    }
    
    const { data: driversWithCity, error: driversError } = await supabase
      .from('drivers')
      .select('city_name')
      .not('city_name', 'is', null)
      .limit(5);
    
    if (driversError) {
      process.env.NODE_ENV !== "production" && console.error('Error verifying drivers migration:', driversError);
    } else {
      
    }
    
  } catch (error) {
    process.env.NODE_ENV !== "production" && console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
runMigration(); 