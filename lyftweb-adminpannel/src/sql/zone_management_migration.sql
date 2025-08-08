-- Migration to add new fields to zone_overrides table for enhanced zone management

-- Add service_availability column (boolean to indicate if service is available in this zone)
ALTER TABLE IF EXISTS zone_overrides
ADD COLUMN IF NOT EXISTS service_availability BOOLEAN DEFAULT true;

-- Add dispatch_restrictions column (JSON data for any driver dispatch restrictions in this zone)
ALTER TABLE IF EXISTS zone_overrides
ADD COLUMN IF NOT EXISTS dispatch_restrictions JSONB DEFAULT NULL;

-- Create index for faster spatial queries
CREATE INDEX IF NOT EXISTS idx_zone_overrides_region_vehicle
ON zone_overrides(region_id, vehicle_type_id);

-- Create a function to find zones that contain a point
CREATE OR REPLACE FUNCTION get_zones_for_point(
  lat FLOAT, 
  lng FLOAT, 
  vehicle_type_id UUID = NULL,
  region_id UUID = NULL
) 
RETURNS SETOF zone_overrides AS $$
BEGIN
  -- In a real implementation, you would use PostGIS ST_Contains to find
  -- zones that contain this point. This is a simplified placeholder.
  RETURN QUERY
  SELECT *
  FROM zone_overrides
  WHERE (region_id = $4 OR $4 IS NULL)
    AND (vehicle_type_id = $3 OR vehicle_type_id IS NULL OR $3 IS NULL)
    AND is_active = true;
  
  -- With PostGIS, the query would be like:
  -- RETURN QUERY
  -- SELECT *
  -- FROM zone_overrides
  -- WHERE (region_id = $4 OR $4 IS NULL)
  --   AND (vehicle_type_id = $3 OR vehicle_type_id IS NULL OR $3 IS NULL)
  --   AND is_active = true
  --   AND ST_Contains(ST_GeomFromGeoJSON(polygon_coordinates), ST_SetSRID(ST_MakePoint($2, $1), 4326));
END;
$$ LANGUAGE plpgsql;

-- Update sample data to include new fields
UPDATE zone_overrides
SET 
  service_availability = true,
  dispatch_restrictions = NULL
WHERE service_availability IS NULL;

-- Add some sample zone overrides with dispatch restrictions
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
  dispatch_restrictions
)
VALUES 
  (
    'No-Go Zone', 
    'Area with restricted service', 
    (SELECT id FROM pricing_regions WHERE name = 'Central Delhi' LIMIT 1), 
    (SELECT id FROM vehicle_types WHERE name = 'Hatchback' LIMIT 1),
    NULL, 
    1.0,
    '{"type": "Polygon", "coordinates": [[[77.18, 28.61], [77.19, 28.61], [77.19, 28.62], [77.18, 28.62], [77.18, 28.61]]]}',
    true,
    false, -- service not available
    NULL
  ),
  (
    'Premium Zone', 
    'High-end area with special driver requirements', 
    (SELECT id FROM pricing_regions WHERE name = 'South Delhi' LIMIT 1), 
    (SELECT id FROM vehicle_types WHERE name = 'Sedan' LIMIT 1),
    NULL, 
    1.5,
    '{"type": "Polygon", "coordinates": [[[77.21, 28.52], [77.24, 28.52], [77.24, 28.54], [77.21, 28.54], [77.21, 28.52]]]}',
    true,
    true,
    '{"min_driver_rating": 4.7, "min_completed_rides": 100, "vehicle_age_max_years": 3}'
  ),
  (
    'Event Zone', 
    'Temporary zone for a major event', 
    (SELECT id FROM pricing_regions WHERE name = 'Central Delhi' LIMIT 1), 
    (SELECT id FROM vehicle_types WHERE name = 'SUV' LIMIT 1),
    300, -- fixed fare for all rides
    NULL,
    '{"type": "Polygon", "coordinates": [[[77.22, 28.63], [77.23, 28.63], [77.23, 28.64], [77.22, 28.64], [77.22, 28.63]]]}',
    true,
    true,
    '{"queue_dispatch": true, "max_waiting_time_minutes": 15}'
  )
ON CONFLICT DO NOTHING; 