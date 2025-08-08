-- Enhanced Commission and Payout Management

-- City-based commission structure table
CREATE TABLE IF NOT EXISTS city_commission_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_id UUID REFERENCES cities(id) NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  vehicle_type TEXT, -- Optional specific vehicle type (sedan, suv, etc.)
  commission_percentage DECIMAL(5,2) NOT NULL,
  base_fare DECIMAL(10,2) NOT NULL,
  per_km_rate DECIMAL(10,2) NOT NULL,
  per_minute_rate DECIMAL(10,2) NOT NULL,
  minimum_fare DECIMAL(10,2) NOT NULL,
  cancellation_fee DECIMAL(10,2) NOT NULL,
  driver_cancellation_fee DECIMAL(10,2) NOT NULL,
  rider_cancellation_fee DECIMAL(10,2) NOT NULL,
  waiting_charge_per_minute DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  effective_from TIMESTAMP WITH TIME ZONE NOT NULL,
  effective_to TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(city_id, service_type, vehicle_type, effective_from)
);

-- Time-based commission modifiers (for peak hours, etc.)
CREATE TABLE IF NOT EXISTS time_based_commission_modifiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_id UUID REFERENCES cities(id) NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  name TEXT NOT NULL, -- e.g., "Morning Peak", "Weekend"
  description TEXT,
  day_of_week INTEGER[], -- Array of days (0=Sunday, 6=Saturday)
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  commission_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0,
  fare_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0, -- surge pricing
  is_active BOOLEAN DEFAULT TRUE,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver bonus rules
CREATE TABLE IF NOT EXISTS driver_bonus_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_id UUID REFERENCES cities(id) NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('ride_count', 'earnings_target', 'acceptance_rate', 'rating_threshold', 'custom')),
  threshold_value DECIMAL(10,2) NOT NULL, -- The target value to achieve
  bonus_amount DECIMAL(10,2) NOT NULL, -- Fixed amount
  bonus_percentage DECIMAL(5,2), -- Or percentage of earnings
  time_period TEXT NOT NULL CHECK (time_period IN ('daily', 'weekly', 'monthly', 'custom')),
  custom_period_days INTEGER, -- For custom periods
  is_active BOOLEAN DEFAULT TRUE,
  effective_from DATE NOT NULL,
  effective_to DATE,
  eligibility_criteria JSONB, -- Additional criteria in JSON format
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver applied bonuses tracking
CREATE TABLE IF NOT EXISTS driver_applied_bonuses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id) NOT NULL,
  bonus_rule_id UUID REFERENCES driver_bonus_rules(id) NOT NULL,
  period_start_date DATE NOT NULL,
  period_end_date DATE NOT NULL,
  achieved_value DECIMAL(10,2) NOT NULL, -- The actual value achieved by driver
  bonus_amount DECIMAL(10,2) NOT NULL, -- Amount awarded
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  payout_id UUID REFERENCES driver_payouts(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enhanced driver payout processing with approval workflow
CREATE TABLE IF NOT EXISTS payout_approval_workflows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payout_id UUID REFERENCES driver_payouts(id) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending_approval', 'approved', 'rejected', 'processing', 'completed')),
  approval_level INTEGER NOT NULL DEFAULT 1,
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Payout schedule settings
CREATE TABLE IF NOT EXISTS payout_schedule_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'bi-weekly', 'monthly')),
  day_of_week INTEGER, -- For weekly (0=Sunday)
  day_of_month INTEGER, -- For monthly
  cutoff_day INTEGER, -- For calculating period end
  payment_day INTEGER, -- Days after cutoff when payment is processed
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver deduction types
CREATE TABLE IF NOT EXISTS driver_deduction_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  deduction_type TEXT NOT NULL CHECK (deduction_type IN ('fixed', 'percentage')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver deductions applied to payouts
CREATE TABLE IF NOT EXISTS driver_deductions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id) NOT NULL,
  payout_id UUID REFERENCES driver_payouts(id),
  deduction_type_id UUID REFERENCES driver_deduction_types(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  applied_by UUID REFERENCES users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Payout Report Templates
CREATE TABLE IF NOT EXISTS payout_report_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  format TEXT NOT NULL CHECK (format IN ('csv', 'pdf', 'excel')),
  included_fields JSONB NOT NULL,
  created_by UUID REFERENCES users(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Generated Payout Reports
CREATE TABLE IF NOT EXISTS generated_payout_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_id UUID REFERENCES payout_report_templates(id) NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('individual', 'batch', 'summary')),
  period_start DATE,
  period_end DATE,
  filters JSONB,
  file_url TEXT,
  generated_by UUID REFERENCES users(id) NOT NULL,
  download_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- External Payment Gateway Integration Settings
CREATE TABLE IF NOT EXISTS payment_gateway_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  gateway_type TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  config JSONB NOT NULL,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_city_commission_settings_city ON city_commission_settings(city_id);
CREATE INDEX IF NOT EXISTS idx_city_commission_settings_service ON city_commission_settings(service_type);
CREATE INDEX IF NOT EXISTS idx_city_commission_settings_dates ON city_commission_settings(effective_from, effective_to);

CREATE INDEX IF NOT EXISTS idx_time_commission_city ON time_based_commission_modifiers(city_id);
CREATE INDEX IF NOT EXISTS idx_time_commission_service ON time_based_commission_modifiers(service_type);
CREATE INDEX IF NOT EXISTS idx_time_commission_dates ON time_based_commission_modifiers(effective_from, effective_to);

CREATE INDEX IF NOT EXISTS idx_driver_bonus_rules_city ON driver_bonus_rules(city_id);
CREATE INDEX IF NOT EXISTS idx_driver_bonus_rules_dates ON driver_bonus_rules(effective_from, effective_to);

CREATE INDEX IF NOT EXISTS idx_driver_applied_bonuses_driver ON driver_applied_bonuses(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_applied_bonuses_rule ON driver_applied_bonuses(bonus_rule_id);
CREATE INDEX IF NOT EXISTS idx_driver_applied_bonuses_period ON driver_applied_bonuses(period_start_date, period_end_date);

CREATE INDEX IF NOT EXISTS idx_payout_approval_payout ON payout_approval_workflows(payout_id);
CREATE INDEX IF NOT EXISTS idx_payout_approval_status ON payout_approval_workflows(status);

CREATE INDEX IF NOT EXISTS idx_driver_deductions_driver ON driver_deductions(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_deductions_payout ON driver_deductions(payout_id);

-- Adjust foreign key in existing driver_earnings table to point to city-based commissions
ALTER TABLE driver_earnings ADD COLUMN IF NOT EXISTS applied_commission_id UUID REFERENCES city_commission_settings(id);
ALTER TABLE driver_earnings ADD COLUMN IF NOT EXISTS time_modifier_id UUID REFERENCES time_based_commission_modifiers(id);

-- Enable Row Level Security
ALTER TABLE city_commission_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_based_commission_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_bonus_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_applied_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_approval_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_schedule_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_deduction_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_deductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_report_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_payout_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_gateway_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admin access
CREATE POLICY admin_all_access ON city_commission_settings
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON time_based_commission_modifiers
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON driver_bonus_rules
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON driver_applied_bonuses
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON payout_approval_workflows
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON payout_schedule_settings
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON driver_deduction_types
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON driver_deductions
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON payout_report_templates
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON generated_payout_reports
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY admin_all_access ON payment_gateway_settings
  USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'))
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Allow finance team to view commission settings
CREATE POLICY finance_view_commission ON city_commission_settings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('finance', 'dispatcher', 'operator'));

CREATE POLICY finance_view_time_modifiers ON time_based_commission_modifiers
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('finance', 'dispatcher', 'operator'));

CREATE POLICY finance_view_bonus_rules ON driver_bonus_rules
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('finance', 'dispatcher', 'operator'));

-- Finance team can view and approve payouts
CREATE POLICY finance_view_bonuses ON driver_applied_bonuses
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('finance', 'dispatcher', 'operator'));

CREATE POLICY finance_approve_payouts ON payout_approval_workflows
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('finance', 'admin', 'super_admin'));

-- Function to apply commission rules based on city, vehicle type, and time
CREATE OR REPLACE FUNCTION get_applicable_commission(
  p_city_id UUID,
  p_service_type TEXT,
  p_vehicle_type TEXT,
  p_timestamp TIMESTAMP WITH TIME ZONE
)
RETURNS UUID AS $$
DECLARE
  commission_id UUID;
BEGIN
  -- Find the most specific matching commission setting that's active at the given time
  SELECT id INTO commission_id
  FROM city_commission_settings
  WHERE city_id = p_city_id
    AND service_type = p_service_type
    AND (vehicle_type = p_vehicle_type OR vehicle_type IS NULL)
    AND effective_from <= p_timestamp
    AND (effective_to IS NULL OR effective_to > p_timestamp)
    AND is_active = TRUE
  ORDER BY 
    -- Prioritize more specific matches (with vehicle_type) over general ones
    CASE WHEN vehicle_type IS NOT NULL THEN 0 ELSE 1 END,
    -- Use the most recently created setting if multiple match
    created_at DESC
  LIMIT 1;

  RETURN commission_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check for applicable time modifiers
CREATE OR REPLACE FUNCTION get_time_commission_modifier(
  p_city_id UUID,
  p_service_type TEXT,
  p_timestamp TIMESTAMP WITH TIME ZONE
)
RETURNS UUID AS $$
DECLARE
  modifier_id UUID;
  day_num INTEGER;
  time_val TIME;
BEGIN
  -- Extract day of week (0-6, Sunday is 0) and time
  day_num := EXTRACT(DOW FROM p_timestamp);
  time_val := EXTRACT(HOUR FROM p_timestamp)::INTEGER * 60 + EXTRACT(MINUTE FROM p_timestamp)::INTEGER;
  
  -- Find applicable time modifier
  SELECT id INTO modifier_id
  FROM time_based_commission_modifiers
  WHERE city_id = p_city_id
    AND service_type = p_service_type
    AND day_num = ANY(day_of_week)
    AND start_time <= time_val
    AND end_time > time_val
    AND effective_from <= CAST(p_timestamp AS DATE)
    AND (effective_to IS NULL OR effective_to >= CAST(p_timestamp AS DATE))
    AND is_active = TRUE
  LIMIT 1;
  
  RETURN modifier_id;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate driver earnings with enhanced commission structure
CREATE OR REPLACE FUNCTION calculate_driver_earnings(
  p_ride_id UUID,
  p_override_commission_id UUID DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_ride RECORD;
  v_commission RECORD;
  v_time_modifier RECORD;
  v_commission_id UUID;
  v_modifier_id UUID;
  v_base_fare DECIMAL(10,2);
  v_distance_fare DECIMAL(10,2);
  v_time_fare DECIMAL(10,2);
  v_surge_multiplier DECIMAL(3,2) := 1.0;
  v_commission_percentage DECIMAL(5,2);
  v_platform_fee DECIMAL(10,2);
  v_tax_percentage DECIMAL(5,2) := 5.0; -- Default tax
  v_tax_amount DECIMAL(10,2);
  v_gross_amount DECIMAL(10,2);
  v_net_earnings DECIMAL(10,2);
BEGIN
  -- Get ride details
  SELECT r.id, r.driver_id, r.city_id, r.service_type, r.vehicle_type, 
         r.distance, r.duration, r.pickup_time, r.fare
  INTO v_ride
  FROM rides r
  WHERE r.id = p_ride_id;
  
  IF v_ride.driver_id IS NULL THEN
    RAISE EXCEPTION 'No driver assigned to this ride';
  END IF;
  
  -- Get applicable commission setting
  IF p_override_commission_id IS NULL THEN
    v_commission_id := get_applicable_commission(
      v_ride.city_id, 
      v_ride.service_type, 
      v_ride.vehicle_type, 
      v_ride.pickup_time
    );
  ELSE
    v_commission_id := p_override_commission_id;
  END IF;
  
  -- Get commission details
  SELECT * INTO v_commission
  FROM city_commission_settings
  WHERE id = v_commission_id;
  
  IF v_commission.id IS NULL THEN
    RAISE EXCEPTION 'No commission structure found for this ride';
  END IF;
  
  -- Check for time-based modifiers
  v_modifier_id := get_time_commission_modifier(
    v_ride.city_id,
    v_ride.service_type,
    v_ride.pickup_time
  );
  
  -- Apply time modifier if exists
  IF v_modifier_id IS NOT NULL THEN
    SELECT * INTO v_time_modifier
    FROM time_based_commission_modifiers
    WHERE id = v_modifier_id;
    
    -- Apply surge multiplier
    v_surge_multiplier := v_time_modifier.fare_multiplier;
  END IF;
  
  -- Calculate fare components
  v_base_fare := v_commission.base_fare;
  v_distance_fare := v_ride.distance * v_commission.per_km_rate;
  v_time_fare := v_ride.duration * v_commission.per_minute_rate;
  
  -- Calculate total fare with surge
  v_gross_amount := (v_base_fare + v_distance_fare + v_time_fare) * v_surge_multiplier;
  
  -- Apply minimum fare if needed
  IF v_gross_amount < v_commission.minimum_fare THEN
    v_gross_amount := v_commission.minimum_fare;
  END IF;
  
  -- Apply commission
  v_commission_percentage := v_commission.commission_percentage;
  
  -- Adjust commission if time modifier applies
  IF v_modifier_id IS NOT NULL THEN
    v_commission_percentage := v_commission_percentage * v_time_modifier.commission_multiplier;
  END IF;
  
  v_platform_fee := (v_gross_amount * v_commission_percentage / 100);
  v_tax_amount := (v_gross_amount * v_tax_percentage / 100);
  v_net_earnings := v_gross_amount - v_platform_fee - v_tax_amount;
  
  -- Store driver earnings
  INSERT INTO driver_earnings (
    driver_id,
    ride_id,
    base_fare,
    distance_fare,
    time_fare,
    surge_multiplier,
    driver_commission_percentage,
    platform_fee,
    tax_amount,
    earnings_amount,
    is_paid,
    applied_commission_id,
    time_modifier_id
  ) VALUES (
    v_ride.driver_id,
    p_ride_id,
    v_base_fare,
    v_distance_fare,
    v_time_fare,
    v_surge_multiplier,
    v_commission_percentage,
    v_platform_fee,
    v_tax_amount,
    v_net_earnings,
    FALSE,
    v_commission_id,
    v_modifier_id
  )
  ON CONFLICT (driver_id, ride_id) 
  DO UPDATE SET
    base_fare = EXCLUDED.base_fare,
    distance_fare = EXCLUDED.distance_fare,
    time_fare = EXCLUDED.time_fare,
    surge_multiplier = EXCLUDED.surge_multiplier,
    driver_commission_percentage = EXCLUDED.driver_commission_percentage,
    platform_fee = EXCLUDED.platform_fee,
    tax_amount = EXCLUDED.tax_amount,
    earnings_amount = EXCLUDED.earnings_amount,
    applied_commission_id = EXCLUDED.applied_commission_id,
    time_modifier_id = EXCLUDED.time_modifier_id,
    updated_at = now();
  
END;
$$ LANGUAGE plpgsql; 