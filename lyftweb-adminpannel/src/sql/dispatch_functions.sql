-- Drop the existing function first to avoid return type conflict
DROP FUNCTION IF EXISTS find_nearby_drivers(FLOAT, FLOAT, FLOAT, TEXT);

-- Function to find nearby drivers with proper service type for a ride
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
  service_type TEXT,
  status TEXT,
  rating DECIMAL,
  latitude FLOAT,
  longitude FLOAT,
  distance FLOAT, -- Distance in kilometers
  last_updated TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.full_name,
    d.phone,
    d.service_type,
    d.status,
    d.rating,
    dl.latitude,
    dl.longitude,
    -- Calculate distance using the Haversine formula (Earth radius ≈ 6371 km)
    (
      6371 * acos(
        cos(radians(p_latitude)) * cos(radians(dl.latitude)) * 
        cos(radians(dl.longitude) - radians(p_longitude)) + 
        sin(radians(p_latitude)) * sin(radians(dl.latitude))
      )
    ) AS distance,
    dl.updated_at AS last_updated
  FROM
    drivers d
    JOIN driver_locations dl ON d.id = dl.driver_id
  WHERE
    d.status = 'active'
    AND d.service_type = p_service_type
    AND dl.is_available = TRUE
    -- Filter by radius (pre-filter to improve query performance)
    AND dl.latitude BETWEEN (p_latitude - (p_radius_km / 111.0)) AND (p_latitude + (p_radius_km / 111.0))
    AND dl.longitude BETWEEN (p_longitude - (p_radius_km / (111.0 * cos(radians(p_latitude))))) 
                          AND (p_longitude + (p_radius_km / (111.0 * cos(radians(p_latitude)))))
  -- Post-filter with exact distance calculation
  HAVING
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
    dl.updated_at DESC;
END;
$$;

-- Drop the existing function first
DROP FUNCTION IF EXISTS log_driver_assignment(UUID, UUID, UUID);

-- Function to record driver assignments
CREATE OR REPLACE FUNCTION log_driver_assignment(
  p_ride_id UUID,
  p_driver_id UUID,
  p_admin_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert a record of the assignment
  INSERT INTO admin_actions (
    action_type,
    admin_id,
    details,
    created_at
  ) VALUES (
    CASE WHEN p_admin_id IS NULL THEN 'auto_driver_assignment' ELSE 'manual_driver_assignment' END,
    p_admin_id,
    jsonb_build_object('ride_id', p_ride_id, 'driver_id', p_driver_id),
    NOW()
  );
  
  -- Update the ride
  UPDATE rides
  SET 
    driver_id = p_driver_id,
    status = 'accepted',
    updated_at = NOW()
  WHERE 
    id = p_ride_id;
END;
$$; 