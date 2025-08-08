-- Notification Templates table
CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('push', 'sms', 'email')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(name, type)
);

-- Notification Logs table for tracking sent notifications
CREATE TABLE IF NOT EXISTS notifications_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel TEXT NOT NULL CHECK (channel IN ('push', 'sms', 'email')),
  recipient_ids TEXT[] NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'delivered', 'read')),
  response JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Push Notification Tokens table
CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL CHECK (user_type IN ('driver', 'rider')),
  token TEXT NOT NULL,
  device_type TEXT NOT NULL CHECK (device_type IN ('ios', 'android', 'web')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(token)
);

-- Ride Broadcast table to track which drivers received broadcast for a ride
CREATE TABLE IF NOT EXISTS ride_broadcasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID NOT NULL,
  driver_id UUID NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'accepted', 'declined', 'expired')),
  responded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(ride_id, driver_id)
);

-- Function to find nearby drivers with proper service type
CREATE OR REPLACE FUNCTION find_nearby_drivers(
  p_latitude FLOAT,
  p_longitude FLOAT,
  p_radius_km FLOAT,
  p_service_type TEXT
) RETURNS TABLE (
  id UUID,
  distance FLOAT
) AS $$
BEGIN
  -- This is a simplified version - in production you'd want to use PostGIS
  -- for accurate geographic distance calculations
  RETURN QUERY
  SELECT 
    d.id,
    -- Simplified distance calculation - in production use PostGIS
    SQRT(
      POW(69.1 * (d.last_latitude - p_latitude), 2) +
      POW(69.1 * (p_longitude - d.last_longitude) * COS(d.last_latitude / 57.3), 2)
    ) * 1.609344 AS distance
  FROM 
    drivers d
  WHERE 
    d.status = 'active' AND
    d.service_type = p_service_type AND
    d.last_latitude IS NOT NULL AND
    d.last_longitude IS NOT NULL AND
    -- Simplified distance filter - in production use PostGIS
    SQRT(
      POW(69.1 * (d.last_latitude - p_latitude), 2) +
      POW(69.1 * (p_longitude - d.last_longitude) * COS(d.last_latitude / 57.3), 2)
    ) * 1.609344 <= p_radius_km
  ORDER BY 
    distance ASC;
END;
$$ LANGUAGE plpgsql; 