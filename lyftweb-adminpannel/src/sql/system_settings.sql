-- System settings table for application-wide configurations
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- User settings table for user-specific preferences
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) NOT NULL,
  setting_key TEXT NOT NULL,
  setting_value JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, setting_key)
);

-- Dispatch configuration table for managing dispatch modes
CREATE TABLE IF NOT EXISTS dispatch_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  global_dispatch_mode TEXT NOT NULL CHECK (global_dispatch_mode IN ('manual', 'auto', 'smart', 'hybrid')),
  auto_dispatch_threshold_minutes INTEGER DEFAULT 5,
  smart_routing_enabled BOOLEAN DEFAULT true,
  priority_factor TEXT DEFAULT 'balanced' CHECK (priority_factor IN ('balanced', 'driver_rating', 'proximity', 'wait_time')),
  hybrid_rules JSONB, -- Rules for hybrid mode (combination of auto/manual based on conditions)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Ride dispatch settings table for per-ride dispatch settings
CREATE TABLE IF NOT EXISTS ride_dispatch_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID REFERENCES rides(id) UNIQUE NOT NULL,
  dispatch_mode TEXT NOT NULL CHECK (dispatch_mode IN ('manual', 'auto', 'smart', 'hybrid')),
  priority_factor TEXT DEFAULT 'balanced' CHECK (priority_factor IN ('balanced', 'driver_rating', 'proximity', 'wait_time')),
  max_distance_km DECIMAL(5,2) DEFAULT 5.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS user_settings_user_id_idx ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS system_settings_key_idx ON system_settings(setting_key);
CREATE INDEX IF NOT EXISTS ride_dispatch_settings_ride_id_idx ON ride_dispatch_settings(ride_id);

-- Create RLS policies
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatch_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE ride_dispatch_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can modify system settings
CREATE POLICY admin_manage_system_settings ON system_settings
  FOR ALL USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Users can view and modify their own settings
CREATE POLICY user_manage_own_settings ON user_settings
  FOR ALL USING (auth.jwt() ->> 'user_id' = user_id::text);

-- Only admins can modify global dispatch config
CREATE POLICY admin_manage_dispatch_config ON dispatch_config
  FOR ALL USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Admins and dispatchers can view the global dispatch config
CREATE POLICY dispatch_view_config ON dispatch_config
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher'));

-- Dispatchers can manage ride-specific dispatch settings
CREATE POLICY dispatcher_manage_ride_settings ON ride_dispatch_settings
  FOR ALL USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher'));

-- Insert default system settings
INSERT INTO system_settings (setting_key, setting_value, description)
VALUES 
  ('default_dispatch_mode', '"manual"', 'Default dispatch mode for new users'),
  ('enable_smart_routing', 'true', 'Whether the smart routing algorithm is enabled system-wide'),
  ('max_auto_dispatch_radius_km', '10', 'Maximum radius in kilometers for auto-dispatch searches')
ON CONFLICT (setting_key) DO NOTHING;

-- Insert default dispatch configuration
INSERT INTO dispatch_config (
  global_dispatch_mode, 
  auto_dispatch_threshold_minutes, 
  smart_routing_enabled, 
  priority_factor,
  hybrid_rules
)
VALUES (
  'manual', 
  5, 
  true, 
  'balanced',
  '{
    "conditions": [
      {
        "service_type": "cab",
        "time_range": ["09:00", "19:00"],
        "mode": "auto"
      },
      {
        "service_type": "bike",
        "time_range": ["08:00", "23:00"],
        "mode": "smart"
      },
      {
        "fallback": "manual"
      }
    ]
  }'
)
ON CONFLICT DO NOTHING; 