# City Name Migration

This migration adds `city_name` columns to both the `rides` and `drivers` tables to support filtering and display of city information throughout the admin panel.

## Changes Made

1. **Database Schema Changes**
   - Added `city_name` column to `rides` table
   - Added `city_name` column to `drivers` table
   - Created indexes for faster city name lookups
   - Added backfill logic to populate city_name from existing data

2. **Backend Changes**
   - Updated dashboard service to use city_name in queries
   - Added city_name to driver data in API responses
   - Added city filter support to bookings and drivers lists
   - Created a `/api/dashboard/cities` endpoint to provide city options for filters

3. **Frontend Changes**
   - Added city display to booking cards and details
   - Added city display to driver listings
   - Added city filter dropdown to the recent bookings view
   - Updated dashboard layout to show city information for recent bookings and drivers

## How to Run the Migration

Run the migration script using the following command:

```bash
node src/scripts/runCityNameMigration.js
```

If you encounter errors with the driver location backfill, you can skip that part with:

```bash
node src/scripts/runCityNameMigration.js --skip-driver-backfill
```

This script will:
1. Add the `city_name` columns to the tables
2. Create necessary indexes
3. Attempt to backfill data from related tables
4. Verify the migration was successful

## Error Handling

The migration includes robust error handling for various timestamp column names that might exist in the driver_locations table:
- It will automatically detect if `recorded_at`, `updated_at`, `timestamp`, or `created_at` is used
- If none are found, it will still attempt to backfill driver cities without ordering by time
- As a last resort, it will try to infer driver cities from their completed rides

## Testing the Changes

After running the migration, test the following:

1. The `/dashboard` view should display city information for top drivers and recent bookings
2. The `/bookings` page with `?sort=recent` parameter should have a city filter and show city information
3. The `/drivers/top` page should display city information for each driver
4. All existing functionality should continue to work without errors

## Rollback Plan

If issues are encountered, you can roll back the migration by:

1. Removing the city display elements from the frontend
2. Removing city filtering from the API endpoints
3. Dropping the city_name columns from the tables using:
   ```sql
   ALTER TABLE rides DROP COLUMN IF EXISTS city_name;
   ALTER TABLE drivers DROP COLUMN IF EXISTS city_name;
   ``` 