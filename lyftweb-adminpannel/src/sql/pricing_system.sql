-- Pricing Regions table (geographic regions for pricing)
CREATE TABLE IF NOT EXISTS pricing_regions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  polygon_coordinates JSONB NOT NULL, -- GeoJSON polygon representation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Vehicle Types table
CREATE TABLE IF NOT EXISTS vehicle_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  capacity INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Base Fares table (fundamental pricing for each vehicle type in each region)
CREATE TABLE IF NOT EXISTS base_fares (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_type_id UUID NOT NULL REFERENCES vehicle_types(id),
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  base_amount DECIMAL NOT NULL,
  per_km_rate DECIMAL NOT NULL,
  per_minute_rate DECIMAL NOT NULL,
  minimum_fare DECIMAL NOT NULL,
  cancellation_fee DECIMAL NOT NULL,
  waiting_charge_per_minute DECIMAL NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(vehicle_type_id, region_id)
);

-- Time-based Multipliers (for peak hours, weekends, etc.)
CREATE TABLE IF NOT EXISTS time_multipliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  start_time TIME NOT NULL, -- 24-hour format (HH:MM)
  end_time TIME NOT NULL, -- 24-hour format (HH:MM)
  day_of_week INTEGER[] NOT NULL, -- Array of days (0-6, where 0 is Sunday)
  multiplier DECIMAL NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Surge Pricing Configuration
CREATE TABLE IF NOT EXISTS surge_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  threshold_demand INTEGER NOT NULL, -- Minimum number of ride requests to trigger surge
  min_multiplier DECIMAL NOT NULL DEFAULT 1.0,
  max_multiplier DECIMAL NOT NULL,
  increment_step DECIMAL NOT NULL, -- How much to increase multiplier per additional demand
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Distance Thresholds for long-distance multipliers
CREATE TABLE IF NOT EXISTS distance_thresholds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_type_id UUID NOT NULL REFERENCES vehicle_types(id),
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  min_distance DECIMAL NOT NULL, -- In kilometers
  max_distance DECIMAL, -- Null means no upper limit
  multiplier DECIMAL NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Route Overrides (for specific origin-destination pairs)
CREATE TABLE IF NOT EXISTS route_overrides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  from_region_id UUID NOT NULL REFERENCES pricing_regions(id),
  to_region_id UUID NOT NULL REFERENCES pricing_regions(id),
  vehicle_type_id UUID NOT NULL REFERENCES vehicle_types(id),
  fixed_fare DECIMAL, -- If not null, this is a fixed price route
  multiplier DECIMAL, -- If not null and fixed_fare is null, apply this multiplier
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(from_region_id, to_region_id, vehicle_type_id),
  CHECK (fixed_fare IS NOT NULL OR multiplier IS NOT NULL) -- One must be set
);

-- Zone Overrides (for special pricing zones within regions)
CREATE TABLE IF NOT EXISTS zone_overrides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  vehicle_type_id UUID NOT NULL REFERENCES vehicle_types(id),
  fixed_fare DECIMAL, -- If not null, this is a fixed price zone
  multiplier DECIMAL, -- If not null and fixed_fare is null, apply this multiplier
  is_active BOOLEAN DEFAULT true,
  polygon_coordinates JSONB NOT NULL, -- GeoJSON polygon representation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CHECK (fixed_fare IS NOT NULL OR multiplier IS NOT NULL) -- One must be set
);

-- Ride Fares (record of calculated fares for completed rides)
CREATE TABLE IF NOT EXISTS ride_fares (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID NOT NULL UNIQUE, -- One fare record per ride
  base_fare DECIMAL NOT NULL,
  distance_fare DECIMAL NOT NULL,
  time_fare DECIMAL NOT NULL,
  waiting_charge DECIMAL NOT NULL DEFAULT 0,
  surge_multiplier DECIMAL NOT NULL DEFAULT 1,
  time_multiplier DECIMAL NOT NULL DEFAULT 1,
  distance_multiplier DECIMAL NOT NULL DEFAULT 1, 
  subtotal DECIMAL NOT NULL,
  taxes DECIMAL NOT NULL,
  booking_fee DECIMAL NOT NULL,
  total_fare DECIMAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  breakdown JSONB, -- Detailed fare breakdown
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Current Surge Status (real-time surge status per region)
CREATE TABLE IF NOT EXISTS current_surge_status (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  region_id UUID NOT NULL REFERENCES pricing_regions(id),
  current_demand INTEGER NOT NULL DEFAULT 0,
  available_drivers INTEGER NOT NULL DEFAULT 0,
  current_multiplier DECIMAL NOT NULL DEFAULT 1.0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(region_id)
);

-- Function to determine if a point is in a zone
CREATE OR REPLACE FUNCTION is_point_in_zone(lat FLOAT, lng FLOAT, zone_id UUID) 
RETURNS BOOLEAN AS $$
DECLARE
  zone_poly JSONB;
  result BOOLEAN;
BEGIN
  -- Get the polygon for the zone
  SELECT polygon_coordinates INTO zone_poly
  FROM zone_overrides
  WHERE id = zone_id AND is_active = true;
  
  IF zone_poly IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- In a real implementation, you would use PostGIS ST_Contains to check
  -- if the point is within the polygon. This is a simplified placeholder.
  -- For now, let's assume all points are within the zone for demonstration
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Function to get the region for a given point
CREATE OR REPLACE FUNCTION get_region_for_point(lat FLOAT, lng FLOAT) 
RETURNS UUID AS $$
DECLARE
  region_id UUID;
BEGIN
  -- In a real implementation, you would use PostGIS ST_Contains to find
  -- which region polygon contains this point. This is a simplified placeholder.
  -- For now, return the first active region as a demonstration
  SELECT id INTO region_id
  FROM pricing_regions
  WHERE is_active = true
  LIMIT 1;
  
  RETURN region_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get zone overrides for a point
CREATE OR REPLACE FUNCTION get_zone_overrides_for_point(
  lat FLOAT, 
  lng FLOAT, 
  vehicle_type_id UUID,
  region_id UUID
) 
RETURNS SETOF zone_overrides AS $$
BEGIN
  -- In a real implementation, you would use PostGIS ST_Contains to find
  -- which zone polygons contain this point. This is a simplified placeholder.
  RETURN QUERY
  SELECT *
  FROM zone_overrides
  WHERE region_id = $4
    AND vehicle_type_id = $3
    AND is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate surge multiplier for a region
CREATE OR REPLACE FUNCTION calculate_surge_multiplier(region_id UUID) 
RETURNS DECIMAL AS $$
DECLARE
  surge_config RECORD;
  current_status RECORD;
  calculated_multiplier DECIMAL;
BEGIN
  -- Get the surge configuration for this region
  SELECT * INTO surge_config
  FROM surge_configs
  WHERE region_id = $1 AND is_active = true
  ORDER BY created_at DESC
  LIMIT 1;
  
  IF surge_config IS NULL THEN
    RETURN 1.0; -- No surge if no config
  END IF;
  
  -- Get the current demand/supply status
  SELECT * INTO current_status
  FROM current_surge_status
  WHERE region_id = $1;
  
  IF current_status IS NULL THEN
    RETURN 1.0; -- No surge if no status
  END IF;
  
  -- Calculate multiplier based on demand and config
  IF current_status.current_demand <= surge_config.threshold_demand THEN
    RETURN 1.0; -- Below threshold, no surge
  END IF;
  
  -- Calculate how many steps above threshold
  calculated_multiplier = surge_config.min_multiplier + 
                         (current_status.current_demand - surge_config.threshold_demand) * 
                         surge_config.increment_step;
  
  -- Cap at max multiplier
  IF calculated_multiplier > surge_config.max_multiplier THEN
    calculated_multiplier = surge_config.max_multiplier;
  END IF;
  
  RETURN calculated_multiplier;
END;
$$ LANGUAGE plpgsql;

-- Insert sample data
-- Sample Pricing Regions
INSERT INTO pricing_regions (name, description, polygon_coordinates, is_active)
VALUES 
  ('Central Delhi', 'Central Delhi area', '{"type": "Polygon", "coordinates": [[[77.1, 28.5], [77.3, 28.5], [77.3, 28.7], [77.1, 28.7], [77.1, 28.5]]]}', true),
  ('South Delhi', 'South Delhi area', '{"type": "Polygon", "coordinates": [[[77.1, 28.3], [77.3, 28.3], [77.3, 28.5], [77.1, 28.5], [77.1, 28.3]]]}', true),
  ('North Delhi', 'North Delhi area', '{"type": "Polygon", "coordinates": [[[77.1, 28.7], [77.3, 28.7], [77.3, 28.9], [77.1, 28.9], [77.1, 28.7]]]}', true)
ON CONFLICT DO NOTHING;

-- Sample Vehicle Types
INSERT INTO vehicle_types (name, description, capacity, is_active)
VALUES 
  ('Hatchback', 'Small economical car', 4, true),
  ('Sedan', 'Standard comfortable car', 4, true),
  ('SUV', 'Spacious vehicle for larger groups', 6, true)
ON CONFLICT DO NOTHING;

-- Sample Base Fares
INSERT INTO base_fares (
  vehicle_type_id, 
  region_id, 
  base_amount, 
  per_km_rate, 
  per_minute_rate, 
  minimum_fare, 
  cancellation_fee,
  waiting_charge_per_minute,
  is_active
)
VALUES 
  ((SELECT id FROM vehicle_types WHERE name = 'Hatchback'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 30, 8, 1, 60, 50, 2, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Sedan'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 40, 10, 1.5, 80, 60, 2.5, true),
  ((SELECT id FROM vehicle_types WHERE name = 'SUV'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 50, 12, 2, 100, 70, 3, true),
  
  ((SELECT id FROM vehicle_types WHERE name = 'Hatchback'), (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 35, 8, 1, 70, 50, 2, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Sedan'), (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 45, 10, 1.5, 90, 60, 2.5, true),
  ((SELECT id FROM vehicle_types WHERE name = 'SUV'), (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 55, 12, 2, 110, 70, 3, true),
  
  ((SELECT id FROM vehicle_types WHERE name = 'Hatchback'), (SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 25, 7, 1, 50, 50, 2, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Sedan'), (SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 35, 9, 1.5, 70, 60, 2.5, true),
  ((SELECT id FROM vehicle_types WHERE name = 'SUV'), (SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 45, 11, 2, 90, 70, 3, true)
ON CONFLICT DO NOTHING;

-- Sample Time Multipliers (Peak Hours)
INSERT INTO time_multipliers (
  name, 
  description, 
  region_id, 
  start_time, 
  end_time, 
  day_of_week, 
  multiplier,
  is_active
)
VALUES 
  ('Morning Peak', 'Weekday morning rush hour', (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), '08:00', '10:00', ARRAY[1,2,3,4,5], 1.5, true),
  ('Evening Peak', 'Weekday evening rush hour', (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), '17:00', '20:00', ARRAY[1,2,3,4,5], 1.7, true),
  ('Weekend Night', 'Weekend night pricing', (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), '22:00', '02:00', ARRAY[5,6], 1.8, true)
ON CONFLICT DO NOTHING;

-- Sample Surge Configuration
INSERT INTO surge_configs (
  name, 
  description, 
  region_id, 
  threshold_demand, 
  min_multiplier, 
  max_multiplier, 
  increment_step,
  is_active
)
VALUES 
  ('Standard Surge', 'Standard surge pricing model', (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 10, 1.2, 3.0, 0.1, true),
  ('Conservative Surge', 'Lower surge rates for price-sensitive areas', (SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 12, 1.1, 2.0, 0.05, true),
  ('Aggressive Surge', 'Higher surge rates for high-demand areas', (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 8, 1.3, 3.5, 0.15, true)
ON CONFLICT DO NOTHING;

-- Sample Distance Thresholds
INSERT INTO distance_thresholds (
  vehicle_type_id, 
  region_id, 
  min_distance, 
  max_distance, 
  multiplier,
  is_active
)
VALUES 
  ((SELECT id FROM vehicle_types WHERE name = 'Hatchback'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 20, 50, 1.1, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Hatchback'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 50, NULL, 1.2, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Sedan'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 20, 50, 1.1, true),
  ((SELECT id FROM vehicle_types WHERE name = 'Sedan'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 50, NULL, 1.2, true),
  ((SELECT id FROM vehicle_types WHERE name = 'SUV'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 20, 50, 1.1, true),
  ((SELECT id FROM vehicle_types WHERE name = 'SUV'), (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 50, NULL, 1.2, true)
ON CONFLICT DO NOTHING;

-- Sample Route Overrides
INSERT INTO route_overrides (
  name, 
  description, 
  from_region_id, 
  to_region_id, 
  vehicle_type_id, 
  fixed_fare, 
  multiplier,
  is_active
)
VALUES 
  ('Airport to South Delhi', 
   'Fixed fare from airport to South Delhi', 
   (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 
   (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 
   (SELECT id FROM vehicle_types WHERE name = 'Sedan'), 
   300, 
   NULL, 
   true),
  ('North to South Long Distance', 
   'Special rate for long North to South trips', 
   (SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 
   (SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 
   (SELECT id FROM vehicle_types WHERE name = 'Sedan'), 
   NULL, 
   1.2, 
   true)
ON CONFLICT DO NOTHING;

-- Sample Zone Overrides (Special zones within regions)
INSERT INTO zone_overrides (
  name, 
  description, 
  region_id, 
  vehicle_type_id, 
  fixed_fare, 
  multiplier,
  polygon_coordinates,
  is_active
)
VALUES 
  ('Airport Zone', 
   'Special pricing for airport pickup/dropoff', 
   (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 
   (SELECT id FROM vehicle_types WHERE name = 'Sedan'), 
   NULL, 
   1.3,
   '{"type": "Polygon", "coordinates": [[[77.08, 28.55], [77.12, 28.55], [77.12, 28.58], [77.08, 28.58], [77.08, 28.55]]]}',
   true),
  ('Stadium Zone', 
   'Fixed price for stadium events', 
   (SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 
   (SELECT id FROM vehicle_types WHERE name = 'Hatchback'), 
   200, 
   NULL,
   '{"type": "Polygon", "coordinates": [[[77.15, 28.63], [77.17, 28.63], [77.17, 28.65], [77.15, 28.65], [77.15, 28.63]]]}',
   true)
ON CONFLICT DO NOTHING;

-- Sample Current Surge Status
INSERT INTO current_surge_status (region_id, current_demand, available_drivers, current_multiplier)
VALUES 
  ((SELECT id FROM pricing_regions WHERE name = 'Central Delhi'), 15, 10, 1.5),
  ((SELECT id FROM pricing_regions WHERE name = 'South Delhi'), 12, 9, 1.3),
  ((SELECT id FROM pricing_regions WHERE name = 'North Delhi'), 8, 12, 1.0)
ON CONFLICT DO NOTHING; 