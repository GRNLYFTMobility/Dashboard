-- Scheduled and targeted notifications for push, SMS, and email

-- Scheduled notifications table
CREATE TABLE IF NOT EXISTS scheduled_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('push', 'sms', 'email')),
  template_id UUID REFERENCES notification_templates(id),
  variables JSONB,
  target_type TEXT NOT NULL CHECK (target_type IN ('all', 'segment', 'specific')),
  target_segment JSONB,
  recipient_ids TEXT[] DEFAULT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'sending', 'completed', 'failed', 'cancelled')),
  repeat_type TEXT CHECK (repeat_type IN ('none', 'daily', 'weekly', 'monthly')),
  repeat_config JSONB,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- User segments for targeted notifications
CREATE TABLE IF NOT EXISTS notification_segments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  user_type TEXT NOT NULL CHECK (user_type IN ('driver', 'rider', 'both')),
  filter_criteria JSONB NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- User notification preferences
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL CHECK (user_type IN ('driver', 'rider')),
  channel TEXT NOT NULL CHECK (channel IN ('push', 'sms', 'email')),
  notification_type TEXT NOT NULL, -- ride_updates, promotions, account_alerts, etc.
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, user_type, channel, notification_type)
);

-- Detailed notification delivery tracking
CREATE TABLE IF NOT EXISTS notification_deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scheduled_notification_id UUID REFERENCES scheduled_notifications(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL CHECK (user_type IN ('driver', 'rider')),
  channel TEXT NOT NULL CHECK (channel IN ('push', 'sms', 'email')),
  recipient_identifier TEXT NOT NULL, -- token for push, phone for SMS, email for emails
  status TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'delivered', 'read', 'failed')),
  error_message TEXT,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Function to find users matching segment criteria
CREATE OR REPLACE FUNCTION get_users_in_segment(segment_id UUID)
RETURNS TABLE (
  user_id UUID,
  user_type TEXT,
  push_tokens TEXT[],
  phone TEXT,
  email TEXT,
  language TEXT
) AS $$
DECLARE
  segment_record RECORD;
BEGIN
  -- Get segment details
  SELECT * INTO segment_record FROM notification_segments WHERE id = segment_id;
  
  -- If segment doesn't exist, return empty result
  IF segment_record IS NULL THEN
    RETURN;
  END IF;
  
  -- Return matching drivers
  IF segment_record.user_type IN ('driver', 'both') THEN
    RETURN QUERY
    WITH driver_tokens AS (
      SELECT 
        user_id, 
        ARRAY_AGG(token) AS tokens
      FROM push_tokens
      WHERE user_type = 'driver'
      GROUP BY user_id
    )
    SELECT
      d.id AS user_id,
      'driver' AS user_type,
      COALESCE(dt.tokens, ARRAY[]::TEXT[]) AS push_tokens,
      d.phone,
      d.email,
      d.preferred_language
    FROM drivers d
    LEFT JOIN driver_tokens dt ON d.id = dt.user_id
    WHERE
      -- Apply filter criteria based on the segment
      CASE
        -- Filter for active drivers
        WHEN segment_record.filter_criteria->>'status' = 'active' THEN
          d.status = 'active' AND d.is_online = TRUE
        -- Filter for all drivers (active or inactive)
        WHEN segment_record.filter_criteria->>'status' = 'all' THEN
          TRUE
        -- Filter for new drivers (joined in last 30 days)
        WHEN segment_record.filter_criteria->>'status' = 'new' THEN
          d.created_at > (NOW() - INTERVAL '30 days')
        ELSE
          -- Default to all drivers if no status filter
          TRUE
      END
      -- Filter for specific regions if provided
      AND CASE
        WHEN segment_record.filter_criteria->'regions' IS NOT NULL AND 
             jsonb_array_length(segment_record.filter_criteria->'regions') > 0 THEN
          d.region::TEXT IN (
            SELECT jsonb_array_elements_text(segment_record.filter_criteria->'regions')
          )
        ELSE TRUE
      END
      -- Filter for vehicle types if provided
      AND CASE
        WHEN segment_record.filter_criteria->'vehicle_types' IS NOT NULL AND 
             jsonb_array_length(segment_record.filter_criteria->'vehicle_types') > 0 THEN
          EXISTS (
            SELECT 1 FROM vehicles v 
            WHERE v.driver_id = d.id AND v.vehicle_type::TEXT IN (
              SELECT jsonb_array_elements_text(segment_record.filter_criteria->'vehicle_types')
            )
          )
        ELSE TRUE
      END
      -- Filter for language if provided
      AND CASE
        WHEN segment_record.filter_criteria->'languages' IS NOT NULL AND 
             jsonb_array_length(segment_record.filter_criteria->'languages') > 0 THEN
          d.preferred_language IN (
            SELECT jsonb_array_elements_text(segment_record.filter_criteria->'languages')
          )
        ELSE TRUE
      END;
  END IF;
  
  -- Return matching riders
  IF segment_record.user_type IN ('rider', 'both') THEN
    RETURN QUERY
    WITH rider_tokens AS (
      SELECT 
        user_id, 
        ARRAY_AGG(token) AS tokens
      FROM push_tokens
      WHERE user_type = 'rider'
      GROUP BY user_id
    )
    SELECT
      r.id AS user_id,
      'rider' AS user_type,
      COALESCE(rt.tokens, ARRAY[]::TEXT[]) AS push_tokens,
      r.phone,
      r.email,
      r.preferred_language
    FROM riders r
    LEFT JOIN rider_tokens rt ON r.id = rt.user_id
    WHERE
      -- Apply filter criteria based on the segment
      CASE
        -- Filter for active riders (has taken a ride in last 30 days)
        WHEN segment_record.filter_criteria->>'status' = 'active' THEN
          EXISTS (
            SELECT 1 FROM rides 
            WHERE rider_id = r.id AND created_at > (NOW() - INTERVAL '30 days')
          )
        -- Filter for all riders
        WHEN segment_record.filter_criteria->>'status' = 'all' THEN
          TRUE
        -- Filter for new riders (joined in last 30 days)
        WHEN segment_record.filter_criteria->>'status' = 'new' THEN
          r.created_at > (NOW() - INTERVAL '30 days')
        ELSE
          -- Default to all riders if no status filter
          TRUE
      END
      -- Filter for specific regions if provided
      AND CASE
        WHEN segment_record.filter_criteria->'regions' IS NOT NULL AND 
             jsonb_array_length(segment_record.filter_criteria->'regions') > 0 THEN
          r.region::TEXT IN (
            SELECT jsonb_array_elements_text(segment_record.filter_criteria->'regions')
          )
        ELSE TRUE
      END
      -- Filter for language if provided
      AND CASE
        WHEN segment_record.filter_criteria->'languages' IS NOT NULL AND 
             jsonb_array_length(segment_record.filter_criteria->'languages') > 0 THEN
          r.preferred_language IN (
            SELECT jsonb_array_elements_text(segment_record.filter_criteria->'languages')
          )
        ELSE TRUE
      END;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_status ON scheduled_notifications(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_scheduled_at ON scheduled_notifications(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_status ON notification_deliveries(status);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_user_id ON notification_deliveries(user_id, user_type);
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_user ON user_notification_preferences(user_id, user_type); 