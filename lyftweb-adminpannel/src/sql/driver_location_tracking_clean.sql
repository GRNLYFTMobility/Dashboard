-- Full clean recreation of driver location tracking tables and functions
-- Uses timestamp column name consistently throughout

-- Drop everything first
DROP VIEW IF EXISTS latest_driver_locations CASCADE;
DROP FUNCTION IF EXISTS cleanup_old_driver_locations() CASCADE;
DROP FUNCTION IF EXISTS get_drivers_in_zone(UUID) CASCADE;
DROP TABLE IF EXISTS driver_locations CASCADE;

-- Create table with timestamp column
CREATE TABLE driver_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id UUID NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    accuracy FLOAT,
    heading FLOAT,
    speed FLOAT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_driver_locations_driver_id 
ON driver_locations(driver_id);

CREATE INDEX idx_driver_locations_timestamp 
ON driver_locations(timestamp);

-- Create view
CREATE VIEW latest_driver_locations AS
SELECT DISTINCT ON (driver_id)
    driver_id,
    latitude,
    longitude,
    timestamp,
    accuracy,
    heading,
    speed,
    metadata
FROM driver_locations
ORDER BY driver_id, timestamp DESC;

-- Create cleanup function
CREATE FUNCTION cleanup_old_driver_locations() 
RETURNS void AS $$
BEGIN
    DELETE FROM driver_locations 
    WHERE timestamp < (now() - INTERVAL '7 days');
END;
$$ LANGUAGE plpgsql;

-- Create zone function
CREATE FUNCTION get_drivers_in_zone(zone_id UUID) 
RETURNS TABLE (
    driver_id UUID,
    latitude FLOAT,
    longitude FLOAT,
    time_recorded TIMESTAMP WITH TIME ZONE,
    distance_to_center FLOAT
) AS $$
DECLARE
    zone_record RECORD;
BEGIN
    SELECT * INTO zone_record FROM zone_overrides WHERE id = zone_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Zone not found: %', zone_id;
    END IF;
    
    RETURN QUERY
    SELECT 
        dl.driver_id,
        dl.latitude,
        dl.longitude,
        dl.timestamp,
        0::FLOAT AS distance_to_center
    FROM latest_driver_locations dl
    LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- Add some sample data
INSERT INTO driver_locations (
    driver_id,
    latitude,
    longitude,
    timestamp,
    accuracy,
    heading,
    speed
)
VALUES 
    ('9f47d600-8d2d-4af8-a87a-20e6a96f3c8c', 28.6139, 77.2090, now(), 5.2, 180, 12.5),
    ('9f47d600-8d2d-4af8-a87a-20e6a96f3c8c', 28.6130, 77.2095, now() - INTERVAL '5 minutes', 4.7, 170, 10.2),
    ('753f6f28-0e1b-49f8-ab7c-8a4b161c8484', 28.5556, 77.1001, now(), 3.8, 90, 0),
    ('a8f4d600-7e5c-4bf9-b86b-30e6a96f3d7b', 28.7041, 77.1025, now(), 6.1, 270, 15.3);