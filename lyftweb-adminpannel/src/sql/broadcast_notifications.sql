-- Broadcast notifications tracking tables

-- Main notification broadcasts table to track broadcast jobs
CREATE TABLE IF NOT EXISTS notification_broadcasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('queued', 'in_progress', 'completed', 'failed')),
  strategy TEXT NOT NULL CHECK (strategy IN ('all', 'sequential', 'parallel')),
  config JSONB NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  drivers_notified INTEGER DEFAULT 0,
  channel_stats JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Individual notification delivery tracking
CREATE TABLE IF NOT EXISTS notification_delivery_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  broadcast_id UUID NOT NULL REFERENCES notification_broadcasts(id) ON DELETE CASCADE,
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES drivers(id),
  channel TEXT NOT NULL CHECK (channel IN ('push', 'sms', 'email')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'delivered', 'failed', 'read')),
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  failed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Broadcast notification configuration table (system-wide defaults)
CREATE TABLE IF NOT EXISTS broadcast_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  default_radius_km FLOAT NOT NULL DEFAULT 5.0,
  max_drivers_per_broadcast INTEGER DEFAULT 20,
  default_channels TEXT[] NOT NULL DEFAULT ARRAY['push', 'sms'],
  fallback_delay_seconds INTEGER DEFAULT 30,
  fallback_order TEXT[] NOT NULL DEFAULT ARRAY['push', 'sms', 'email'],
  default_templates JSONB DEFAULT '{"push": "new_ride_request", "sms": "new_ride_request", "email": "new_ride_request"}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Notification templates for each channel
INSERT INTO notification_templates (name, type, subject, body)
VALUES
  ('new_ride_request', 'push', 'New Ride Request', 'New ride request from {{rider_name}}. {{pickup_address}} to {{dropoff_address}} ({{distance_km}}km away from you)'),
  ('new_ride_request', 'sms', NULL, 'Lyft India: New ride request - {{pickup_address}} to {{dropoff_address}}. Est. fare: {{fare}}. Tap to open app: https://lyftindia.app/rides/{{ride_id}}'),
  ('new_ride_request', 'email', 'New Ride Request Available', '<div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;"><h2>New Ride Request</h2><p>Hello Driver,</p><p>A new ride request is available in your area:</p><ul><li><strong>Pickup:</strong> {{pickup_address}}</li><li><strong>Dropoff:</strong> {{dropoff_address}}</li><li><strong>Distance:</strong> {{distance_km}}km from your current location</li><li><strong>Estimated Fare:</strong> {{fare}}</li><li><strong>Rider:</strong> {{rider_name}}</li></ul><p>Please log in to the app to accept this ride.</p><a href="https://lyftindia.app/rides/{{ride_id}}" style="display: inline-block; background-color: #ff00bf; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Ride Details</a></div>')
ON CONFLICT (name, type) DO UPDATE 
SET subject = EXCLUDED.subject,
    body = EXCLUDED.body,
    updated_at = now();

-- Default broadcast configuration
INSERT INTO broadcast_config (
  default_radius_km,
  max_drivers_per_broadcast,
  default_channels,
  fallback_delay_seconds,
  fallback_order,
  default_templates
)
VALUES (
  5.0,  -- 5km radius
  20,   -- max 20 drivers per broadcast
  ARRAY['push', 'sms'],  -- default channels to try
  30,   -- 30 seconds fallback delay
  ARRAY['push', 'sms', 'email'],  -- fallback order
  '{"push": "new_ride_request", "sms": "new_ride_request", "email": "new_ride_request"}'  -- default templates
)
ON CONFLICT DO NOTHING;

-- Index for faster lookup
CREATE INDEX IF NOT EXISTS idx_notification_broadcasts_ride_id ON notification_broadcasts(ride_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_broadcast_id ON notification_delivery_logs(broadcast_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_driver_id ON notification_delivery_logs(driver_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_channel_status ON notification_delivery_logs(channel, status);

-- Function to check if driver has active notifications
CREATE OR REPLACE FUNCTION has_active_notifications(p_driver_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  has_notifications BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM notification_delivery_logs ndl
    JOIN notification_broadcasts nb ON ndl.broadcast_id = nb.id
    JOIN rides r ON nb.ride_id = r.id
    WHERE ndl.driver_id = p_driver_id
    AND r.status = 'requested'
    AND ndl.sent_at > (now() - interval '15 minutes')
    AND ndl.status IN ('sent', 'delivered')
  ) INTO has_notifications;
  
  RETURN has_notifications;
END;
$$ LANGUAGE plpgsql; 