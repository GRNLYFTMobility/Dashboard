# SQL Scripts for Lyft India Admin Panel

This directory contains SQL scripts that set up and seed the database for the Lyft India Admin Panel application.

## Files

- **init_db.sql**: Creates the database schema with all required tables, including:
  - users (admin accounts)
  - drivers
  - vehicles
  - riders
  - locations
  - rides
  - driver_locations
  - zones
  - zone_boundaries

- **seed_data.sql**: Populates the database with sample data for all tables except zones. This includes:
  - Admin users with different roles
  - Drivers for all service types (cab, auto, bike, toto)
  - Vehicles
  - Riders
  - Sample pickup and dropoff locations
  - Rides in various states (completed, in-progress, requested, cancelled)
  - Current driver locations

- **seed_zones.sql**: Populates the zones table with sample zones for major Indian cities:
  - Delhi (5 zones)
  - Mumbai (5 zones)
  - Bangalore (5 zones)
  - Kolkata (5 zones)
  - Chennai (5 zones)
  - Test inactive zones (3 zones)

- **setup_all.sql**: A convenience script that runs all the above scripts in the correct order.

## Usage

You can run these scripts directly in the Supabase SQL Editor or via the Supabase CLI.

### Option 1: Supabase SQL Editor

1. Log in to your Supabase account and select your project
2. Navigate to the SQL Editor
3. Upload and execute `setup_all.sql` to set up everything in one go
   
   OR
   
   Run the scripts individually in this order:
   - `init_db.sql`
   - `seed_data.sql`
   - `seed_zones.sql`

### Option 2: Supabase CLI

If you have the Supabase CLI installed and configured:

```bash
# Navigate to the sql directory
cd src/sql

# Run the setup script
supabase db execute -f setup_all.sql
```

## Notes

- The sample data is designed for testing and development purposes only
- In a production environment, you would need to provide actual GeoJSON polygon data for the zone_boundaries table
- Some SQL constructs used in these scripts (e.g., `\i` for including files) are PostgreSQL-specific and may not work in other database systems 