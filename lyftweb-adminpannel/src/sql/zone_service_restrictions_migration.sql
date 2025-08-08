-- Migration to add service type and time-based restrictions to zone_overrides table

-- Add service_types_availability column (JSON data for service types available in this zone)
ALTER TABLE IF EXISTS zone_overrides
ADD COLUMN IF NOT EXISTS service_types_availability JSONB DEFAULT '{"cab": true, "bike": true, "auto": true, "toto": true}';

-- Add time_restrictions column (JSON array for time-based restrictions in this zone)
ALTER TABLE IF EXISTS zone_overrides
ADD COLUMN IF NOT EXISTS time_restrictions JSONB DEFAULT NULL;

-- Create index for service types availability
CREATE INDEX IF NOT EXISTS idx_zone_overrides_service_types 
ON zone_overrides USING gin (service_types_availability);

-- Create index for time restrictions
CREATE INDEX IF NOT EXISTS idx_zone_overrides_time_restrictions 
ON zone_overrides USING gin (time_restrictions);

-- Update sample data with service type availability restrictions
UPDATE zone_overrides
SET 
  service_types_availability = '{"cab": true, "bike": true, "auto": true, "toto": true}'
WHERE service_types_availability IS NULL;

-- Get the first available region_id and vehicle_type_id
DO $$
DECLARE
    first_region_id UUID;
    first_vehicle_type_id UUID;
BEGIN
    -- Get a valid region_id
    SELECT id INTO first_region_id FROM pricing_regions LIMIT 1;
    
    -- Get a valid vehicle_type_id
    SELECT id INTO first_vehicle_type_id FROM vehicle_types LIMIT 1;
    
    -- Only insert if we have valid IDs
    IF first_region_id IS NOT NULL AND first_vehicle_type_id IS NOT NULL THEN
        -- Add some sample zone overrides with service type and time restrictions
        INSERT INTO zone_overrides (
          name, 
          description, 
          region_id, 
          vehicle_type_id, 
          fixed_fare, 
          multiplier,
          polygon_coordinates,
          is_active,
          service_availability,
          dispatch_restrictions,
          service_types_availability,
          time_restrictions
        )
        VALUES 
          (
            'Night Restricted Zone', 
            'Area with no service after 10 PM', 
            first_region_id, 
            first_vehicle_type_id,
            NULL, 
            1.0,
            '{"type": "Polygon", "coordinates": [[[77.28, 28.63], [77.29, 28.63], [77.29, 28.64], [77.28, 28.64], [77.28, 28.63]]]}',
            true,
            true,
            NULL,
            '{"cab": true, "bike": false, "auto": true, "toto": false}',
            '[{
              "days_of_week": [0, 1, 2, 3, 4, 5, 6],
              "start_time": "22:00",
              "end_time": "06:00",
              "service_types": ["cab", "bike", "auto", "toto"],
              "message": "No service available after 10 PM until 6 AM"
            }]'
          ),
          (
            'Bike Only Zone', 
            'Congested area with only bike service', 
            first_region_id, 
            first_vehicle_type_id,
            NULL, 
            1.2,
            '{"type": "Polygon", "coordinates": [[[77.21, 28.65], [77.22, 28.65], [77.22, 28.66], [77.21, 28.66], [77.21, 28.65]]]}',
            true,
            true,
            NULL,
            '{"cab": false, "bike": true, "auto": false, "toto": false}',
            NULL
          ),
          (
            'Peak Hour Restrictions', 
            'Zone with rush hour service type restrictions', 
            first_region_id, 
            first_vehicle_type_id,
            NULL, 
            1.3,
            '{"type": "Polygon", "coordinates": [[[77.19, 28.68], [77.20, 28.68], [77.20, 28.69], [77.19, 28.69], [77.19, 28.68]]]}',
            true,
            true,
            NULL,
            '{"cab": true, "bike": true, "auto": true, "toto": true}',
            '[{
              "days_of_week": [1, 2, 3, 4, 5],
              "start_time": "08:00",
              "end_time": "10:00",
              "service_types": ["cab"],
              "message": "Cab service is limited during morning rush hours"
            }, {
              "days_of_week": [1, 2, 3, 4, 5],
              "start_time": "17:00",
              "end_time": "19:00",
              "service_types": ["cab", "auto"],
              "message": "Cab and auto service is limited during evening rush hours"
            }]'
          )
        ON CONFLICT DO NOTHING;
    END IF;
END
$$; 