-- Location-based functions for driver discovery and ride tracking

-- Drop the existing function first to avoid return type conflicts
DROP FUNCTION IF EXISTS find_nearby_drivers(FLOAT, FLOAT, FLOAT, TEXT);

-- Function to find nearby drivers by location and service type
CREATE OR REPLACE FUNCTION find_nearby_drivers(
  p_latitude FLOAT,
  p_longitude FLOAT,
  p_radius_km FLOAT,
  p_service_type TEXT
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  phone TEXT,
  email TEXT,
  service_type TEXT,
  vehicle_type TEXT,
  vehicle_id UUID,
  vehicle_make TEXT,
  vehicle_model TEXT,
  vehicle_color TEXT,
  license_plate TEXT,
  status TEXT,
  rating DECIMAL,
  latitude FLOAT,
  longitude FLOAT,
  accuracy FLOAT,
  heading FLOAT,
  speed FLOAT,
  last_updated TIMESTAMP WITH TIME ZONE,
  distance FLOAT -- Distance in kilometers
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.full_name,
    d.phone,
    d.email,
    d.service_type,
    vt.name as vehicle_type,
    v.id as vehicle_id,
    v.make as vehicle_make,
    v.model as vehicle_model,
    v.color as vehicle_color,
    v.license_plate,
    d.status,
    d.rating,
    dl.latitude,
    dl.longitude,
    dl.accuracy,
    dl.heading,
    dl.speed,
    dl.timestamp as last_updated,
    -- Calculate distance using the Haversine formula (Earth radius ≈ 6371 km)
    (
      6371 * acos(
        cos(radians(p_latitude)) * cos(radians(dl.latitude)) * 
        cos(radians(dl.longitude) - radians(p_longitude)) + 
        sin(radians(p_latitude)) * sin(radians(dl.latitude))
      )
    ) AS distance
  FROM
    drivers d
    JOIN driver_locations dl ON d.id = dl.driver_id
    LEFT JOIN vehicles v ON d.vehicle_id = v.id
    LEFT JOIN vehicle_types vt ON v.vehicle_type_id = vt.id
  WHERE
    d.status = 'active'
    AND d.is_available = TRUE
    AND d.service_type = p_service_type
    AND dl.is_available = TRUE
    -- Timestamp within last 5 minutes to ensure driver is online
    AND dl.timestamp > (NOW() - INTERVAL '5 minutes')
    -- Filter by radius (pre-filter to improve query performance)
    AND dl.latitude BETWEEN (p_latitude - (p_radius_km / 111.0)) AND (p_latitude + (p_radius_km / 111.0))
    AND dl.longitude BETWEEN (p_longitude - (p_radius_km / (111.0 * cos(radians(p_latitude))))) 
                          AND (p_longitude + (p_radius_km / (111.0 * cos(radians(p_latitude)))))
  AND
    -- Post-filter with exact distance calculation
    (
      6371 * acos(
        cos(radians(p_latitude)) * cos(radians(dl.latitude)) * 
        cos(radians(dl.longitude) - radians(p_longitude)) + 
        sin(radians(p_latitude)) * sin(radians(dl.latitude))
      )
    ) <= p_radius_km
  ORDER BY
    distance ASC,
    d.rating DESC,
    dl.timestamp DESC;
END;
$$;

-- Drop the existing function first
DROP FUNCTION IF EXISTS find_drivers_in_zone(UUID, TEXT);

-- Function to find drivers in a specific zone
CREATE OR REPLACE FUNCTION find_drivers_in_zone(
  p_zone_id UUID,
  p_service_type TEXT DEFAULT NULL
)
RETURNS TABLE (
  driver_id UUID,
  full_name TEXT,
  service_type TEXT,
  status TEXT,
  latitude FLOAT,
  longitude FLOAT,
  last_updated TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id as driver_id,
    d.full_name,
    d.service_type,
    d.status,
    dl.latitude,
    dl.longitude,
    dl.timestamp as last_updated
  FROM
    drivers d
    JOIN driver_locations dl ON d.id = dl.driver_id
    -- Join with the zone_overrides table and use the PostGIS ST_Contains function to check if the point is in the polygon
    JOIN zone_overrides zo ON ST_Contains(zo.polygon_coordinates::geometry, ST_SetSRID(ST_Point(dl.longitude, dl.latitude), 4326))
  WHERE
    zo.id = p_zone_id
    AND d.status = 'active'
    AND d.is_available = TRUE
    AND dl.is_available = TRUE
    -- Filter by service type if provided
    AND (p_service_type IS NULL OR d.service_type = p_service_type)
    -- Last update within 5 minutes
    AND dl.timestamp > (NOW() - INTERVAL '5 minutes')
  ORDER BY
    dl.timestamp DESC;
END;
$$;

-- Drop the existing function first
DROP FUNCTION IF EXISTS calculate_eta(FLOAT, FLOAT, FLOAT, FLOAT, FLOAT);

-- Function to calculate ETA between two points
CREATE OR REPLACE FUNCTION calculate_eta(
  p_from_lat FLOAT,
  p_from_lon FLOAT,
  p_to_lat FLOAT,
  p_to_lon FLOAT,
  p_speed_kmh FLOAT DEFAULT 20.0 -- Default average speed of 20 km/h
)
RETURNS TABLE (
  distance_km FLOAT,
  duration_minutes FLOAT,
  eta_min_minutes INTEGER,
  eta_max_minutes INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_distance FLOAT;
  v_duration FLOAT;
  v_eta_min INTEGER;
  v_eta_max INTEGER;
BEGIN
  -- Calculate distance using Haversine formula
  v_distance := (
    6371 * acos(
      cos(radians(p_from_lat)) * cos(radians(p_to_lat)) * 
      cos(radians(p_to_lon) - radians(p_from_lon)) + 
      sin(radians(p_from_lat)) * sin(radians(p_to_lat))
    )
  );
  
  -- Calculate duration in minutes based on average speed
  v_duration := (v_distance / p_speed_kmh) * 60.0;
  
  -- Add a buffer for traffic and variability (±20%)
  v_eta_min := GREATEST(1, FLOOR(v_duration * 0.8))::INTEGER;
  v_eta_max := CEILING(v_duration * 1.2)::INTEGER;
  
  RETURN QUERY SELECT 
    v_distance AS distance_km,
    v_duration AS duration_minutes,
    v_eta_min AS eta_min_minutes,
    v_eta_max AS eta_max_minutes;
END;
$$;

-- Drop the existing function first
DROP FUNCTION IF EXISTS track_ride_location(UUID, UUID, FLOAT, FLOAT, FLOAT, FLOAT, FLOAT, TIMESTAMP WITH TIME ZONE);

-- Function to track and store ride locations
CREATE OR REPLACE FUNCTION track_ride_location(
  p_ride_id UUID,
  p_driver_id UUID,
  p_latitude FLOAT,
  p_longitude FLOAT,
  p_accuracy FLOAT DEFAULT NULL,
  p_heading FLOAT DEFAULT NULL,
  p_speed FLOAT DEFAULT NULL,
  p_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert location update into ride_tracking table
  INSERT INTO ride_tracking (
    ride_id,
    driver_id,
    latitude,
    longitude,
    accuracy,
    heading,
    speed,
    timestamp
  ) VALUES (
    p_ride_id,
    p_driver_id,
    p_latitude,
    p_longitude,
    p_accuracy,
    p_heading,
    p_speed,
    p_timestamp
  );
  
  -- Update the last known location of the ride in the rides table
  UPDATE rides SET
    current_latitude = p_latitude,
    current_longitude = p_longitude,
    last_location_update = p_timestamp,
    updated_at = NOW()
  WHERE id = p_ride_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Drop the existing function first
DROP FUNCTION IF EXISTS check_service_availability(FLOAT, FLOAT, TEXT, TIMESTAMP WITH TIME ZONE);

-- Function to check service availability by location
CREATE OR REPLACE FUNCTION check_service_availability(
  p_latitude FLOAT,
  p_longitude FLOAT,
  p_service_type TEXT,
  p_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  is_available BOOLEAN,
  zone_id UUID,
  zone_name TEXT,
  reason TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_current_day INTEGER;
  v_current_time TIME;
BEGIN
  -- Get current day of week (0=Sunday to 6=Saturday) and time
  v_current_day := EXTRACT(DOW FROM p_timestamp);
  v_current_time := EXTRACT(HOUR FROM p_timestamp)::INTEGER * 100 + EXTRACT(MINUTE FROM p_timestamp)::INTEGER;
  
  RETURN QUERY
  SELECT
    CASE
      -- Check if the service is available in the zone and if the service type is enabled
      WHEN zo.service_availability = TRUE AND 
           (zo.service_types_availability->p_service_type)::BOOLEAN = TRUE AND
           -- Check time restrictions if any exist
           (
             zo.time_restrictions IS NULL OR
             NOT EXISTS (
               SELECT 1
               FROM jsonb_array_elements(zo.time_restrictions) tr
               WHERE 
                 -- Check if current day is in restricted days
                 (tr->>'days_of_week')::jsonb ? v_current_day::TEXT AND
                 -- Check if current time is within restricted hours
                 v_current_time BETWEEN (tr->>'start_time')::INTEGER AND (tr->>'end_time')::INTEGER AND
                 -- Check if this service type is restricted during this time
                 (tr->>'service_types')::jsonb ? p_service_type
             )
           )
      THEN TRUE
      ELSE FALSE
    END AS is_available,
    zo.id AS zone_id,
    zo.name AS zone_name,
    CASE
      WHEN zo.service_availability = FALSE THEN 'Service is not available in this zone'
      WHEN (zo.service_types_availability->p_service_type)::BOOLEAN = FALSE THEN p_service_type || ' service is not supported in this zone'
      WHEN EXISTS (
        SELECT 1
        FROM jsonb_array_elements(zo.time_restrictions) tr
        WHERE 
          (tr->>'days_of_week')::jsonb ? v_current_day::TEXT AND
          v_current_time BETWEEN (tr->>'start_time')::INTEGER AND (tr->>'end_time')::INTEGER AND
          (tr->>'service_types')::jsonb ? p_service_type
      ) THEN COALESCE(
        (
          SELECT tr->>'message'
          FROM jsonb_array_elements(zo.time_restrictions) tr
          WHERE 
            (tr->>'days_of_week')::jsonb ? v_current_day::TEXT AND
            v_current_time BETWEEN (tr->>'start_time')::INTEGER AND (tr->>'end_time')::INTEGER AND
            (tr->>'service_types')::jsonb ? p_service_type
          LIMIT 1
        ),
        'Service not available at this time'
      )
      ELSE 'Unknown restriction'
    END AS reason
  FROM
    zone_overrides zo
  WHERE
    ST_Contains(zo.polygon_coordinates::geometry, ST_SetSRID(ST_Point(p_longitude, p_latitude), 4326))
  ORDER BY
    is_available DESC, -- Available zones first
    zo.multiplier DESC -- Higher multiplier zones as tie-breaker
  LIMIT 1;
END;
$$; 