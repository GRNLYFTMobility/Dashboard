-- Tokenized Booking System Migration
-- This migration adds support for token-based ride booking confirmations

-- Create booking tokens table
CREATE TABLE IF NOT EXISTS booking_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  origin_lat FLOAT NOT NULL,
  origin_lng FLOAT NOT NULL,
  destination_lat FLOAT NOT NULL,
  destination_lng FLOAT NOT NULL,
  vehicle_type_id UUID NOT NULL,
  estimated_fare DECIMAL(10, 2) NOT NULL,
  service_type VARCHAR(20) NOT NULL,
  city_id UUID REFERENCES cities(id),
  region_id UUID REFERENCES pricing_regions(id),
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, confirmed, expired, canceled
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  confirmed_at TIMESTAMP WITH TIME ZONE,
  booking_id UUID, -- Reference to the confirmed booking (if confirmed)
  metadata JSONB -- Additional booking details like promo codes, special instructions, etc.
);

-- Create indexes for fast lookups
CREATE INDEX idx_booking_tokens_rider_id ON booking_tokens(rider_id);
CREATE INDEX idx_booking_tokens_token ON booking_tokens(token);
CREATE INDEX idx_booking_tokens_status ON booking_tokens(status);
CREATE INDEX idx_booking_tokens_expires_at ON booking_tokens(expires_at);
CREATE INDEX idx_booking_tokens_city_id ON booking_tokens(city_id);

-- Create rate limiting table to prevent spammy requests
CREATE TABLE IF NOT EXISTS token_rate_limits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID NOT NULL UNIQUE,
  token_count INTEGER NOT NULL DEFAULT 0,
  last_token_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX idx_token_rate_limits_rider_id ON token_rate_limits(rider_id);

-- Create token_request_logs table for monitoring
CREATE TABLE IF NOT EXISTS token_request_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID NOT NULL,
  ip_address VARCHAR(45), -- Support for IPv6
  user_agent TEXT,
  request_type VARCHAR(20) NOT NULL, -- 'generate', 'confirm', 'cancel'
  success BOOLEAN NOT NULL,
  error_message TEXT,
  token_id UUID REFERENCES booking_tokens(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX idx_token_request_logs_rider_id ON token_request_logs(rider_id);
CREATE INDEX idx_token_request_logs_created_at ON token_request_logs(created_at);

-- Create function to clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Archive tokens to token_history before deleting
  INSERT INTO token_request_logs (rider_id, request_type, success, token_id, error_message, created_at)
  SELECT 
    rider_id, 
    'expired', 
    false, 
    id, 
    'Token expired without confirmation', 
    now()
  FROM booking_tokens
  WHERE status = 'pending' AND expires_at < now();
  
  -- Update status to expired
  UPDATE booking_tokens
  SET status = 'expired'
  WHERE status = 'pending' AND expires_at < now();
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create function to check if a rider is rate limited
CREATE OR REPLACE FUNCTION is_rider_rate_limited(
  p_rider_id UUID,
  p_max_tokens INTEGER DEFAULT 5,
  p_time_window_minutes INTEGER DEFAULT 15
)
RETURNS BOOLEAN AS $$
DECLARE
  v_count INTEGER;
  v_last_token TIMESTAMP WITH TIME ZONE;
  v_rate_limit RECORD;
BEGIN
  -- Get the current rate limit record for the rider
  SELECT * INTO v_rate_limit
  FROM token_rate_limits
  WHERE rider_id = p_rider_id;
  
  -- If no record, create one and return false (not rate limited)
  IF v_rate_limit IS NULL THEN
    INSERT INTO token_rate_limits (rider_id, token_count, last_token_at)
    VALUES (p_rider_id, 1, now());
    RETURN false;
  END IF;
  
  -- Check if the time window has passed since the last token
  IF v_rate_limit.last_token_at < (now() - (p_time_window_minutes || ' minutes')::interval) THEN
    -- Reset count if time window has passed
    UPDATE token_rate_limits
    SET token_count = 1, last_token_at = now(), updated_at = now()
    WHERE rider_id = p_rider_id;
    RETURN false;
  END IF;
  
  -- Check if the rider has reached the maximum number of tokens
  IF v_rate_limit.token_count >= p_max_tokens THEN
    RETURN true; -- Rate limited
  END IF;
  
  -- Increment the token count
  UPDATE token_rate_limits
  SET token_count = token_count + 1, last_token_at = now(), updated_at = now()
  WHERE rider_id = p_rider_id;
  
  RETURN false; -- Not rate limited
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to run cleanup_expired_tokens every minute
-- Note: In PostgreSQL, you would typically use pg_cron extension or external scheduler
-- Example with pg_cron (if installed):
-- SELECT cron.schedule('* * * * *', 'SELECT cleanup_expired_tokens()');

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON booking_tokens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON token_rate_limits TO authenticated;
GRANT SELECT, INSERT ON token_request_logs TO authenticated; 