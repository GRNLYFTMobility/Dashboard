-- Migration to create driver_locations table for real-time tracking

-- Create the driver_locations table
CREATE TABLE IF NOT EXISTS driver_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL,
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  accuracy FLOAT, -- GPS accuracy in meters
  heading FLOAT, -- Direction in degrees (0-360)
  speed FLOAT, -- Speed in m/s
  metadata JSONB, -- Additional data like battery level, device info, etc.
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index on driver_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_driver_locations_driver_id
ON driver_locations(driver_id);

-- Create index on recorded_at for faster time-based queries
CREATE INDEX IF NOT EXISTS idx_driver_locations_recorded_at
ON driver_locations(recorded_at);

-- Create a spatial index for PostGIS queries (if PostGIS extension is available)
-- This would be used in a production environment
-- CREATE INDEX IF NOT EXISTS idx_driver_locations_position
-- ON driver_locations USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- Add a function to clean up old location data (keep only recent history)
CREATE OR REPLACE FUNCTION cleanup_old_driver_locations() RETURNS void AS $$
BEGIN
  -- Delete locations older than 7 days
  DELETE FROM driver_locations 
  WHERE recorded_at < (now() - INTERVAL '7 days');
END;
$$ LANGUAGE plpgsql;

-- Add a scheduled job to run the cleanup function daily
-- Note: This requires pg_cron extension in PostgreSQL
-- SELECT cron.schedule('0 0 * * *', 'SELECT cleanup_old_driver_locations()');

-- Create view to get the latest location for each driver
CREATE OR REPLACE VIEW latest_driver_locations AS
SELECT DISTINCT ON (driver_id)
  driver_id,
  latitude,
  longitude,
  recorded_at,
  accuracy,
  heading,
  speed,
  metadata
FROM driver_locations
ORDER BY driver_id, recorded_at DESC;

-- Create function to find drivers within a specific zone
CREATE OR REPLACE FUNCTION get_drivers_in_zone(zone_id UUID) 
RETURNS TABLE (
  driver_id UUID,
  latitude FLOAT,
  longitude FLOAT,
  recorded_at TIMESTAMP WITH TIME ZONE,
  distance_to_center FLOAT
) AS $$
DECLARE
  zone_record RECORD;
BEGIN
  -- Get the zone details
  SELECT * INTO zone_record FROM zone_overrides WHERE id = zone_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Zone not found: %', zone_id;
  END IF;
  
  -- In a real implementation with PostGIS, you would:
  -- RETURN QUERY
  -- SELECT 
  --   dl.driver_id,
  --   dl.latitude,
  --   dl.longitude,
  --   dl.recorded_at,
  --   ST_Distance(
  --     ST_SetSRID(ST_MakePoint(dl.longitude, dl.latitude), 4326),
  --     ST_Centroid(ST_GeomFromGeoJSON(zone_record.polygon_coordinates))
  --   ) AS distance_to_center
  -- FROM latest_driver_locations dl
  -- WHERE ST_Contains(
  --   ST_GeomFromGeoJSON(zone_record.polygon_coordinates),
  --   ST_SetSRID(ST_MakePoint(dl.longitude, dl.latitude), 4326)
  -- );
  
  -- Simplified placeholder implementation
  RETURN QUERY
  SELECT 
    dl.driver_id,
    dl.latitude,
    dl.longitude,
    dl.recorded_at,
    0::FLOAT AS distance_to_center
  FROM latest_driver_locations dl
  LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- Add sample data for testing
INSERT INTO driver_locations (
  driver_id,
  latitude,
  longitude,
  recorded_at,
  accuracy,
  heading,
  speed
)
VALUES 
  ('9f47d600-8d2d-4af8-a87a-20e6a96f3c8c', 28.6139, 77.2090, now(), 5.2, 180, 12.5),
  ('9f47d600-8d2d-4af8-a87a-20e6a96f3c8c', 28.6130, 77.2095, now() - INTERVAL '5 minutes', 4.7, 170, 10.2),
  ('753f6f28-0e1b-49f8-ab7c-8a4b161c8484', 28.5556, 77.1001, now(), 3.8, 90, 0),
  ('a8f4d600-7e5c-4bf9-b86b-30e6a96f3d7b', 28.7041, 77.1025, now(), 6.1, 270, 15.3); 