-- Payments table for tracking ride payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID REFERENCES rides(id),
  booking_id UUID REFERENCES bookings(id),
  rider_id UUID REFERENCES riders(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('card', 'upi', 'wallet', 'cash')),
  transaction_id TEXT,
  payment_gateway TEXT,
  payment_details JSONB,
  gateway_response JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver payouts table
CREATE TABLE IF NOT EXISTS driver_payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  payout_method TEXT NOT NULL CHECK (payout_method IN ('bank_transfer', 'upi', 'wallet')),
  transaction_id TEXT,
  payment_details JSONB,
  reference_period_start TIMESTAMP WITH TIME ZONE,
  reference_period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver earnings table to track per-ride earnings
CREATE TABLE IF NOT EXISTS driver_earnings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id) NOT NULL,
  ride_id UUID REFERENCES rides(id) NOT NULL,
  payment_id UUID REFERENCES payments(id),
  base_fare DECIMAL(10,2) NOT NULL,
  distance_fare DECIMAL(10,2) NOT NULL,
  time_fare DECIMAL(10,2) NOT NULL,
  surge_multiplier DECIMAL(3,2) DEFAULT 1.0,
  driver_commission_percentage DECIMAL(5,2) NOT NULL,
  platform_fee DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) NOT NULL,
  earnings_amount DECIMAL(10,2) NOT NULL, -- net amount after deductions
  is_paid BOOLEAN DEFAULT FALSE,
  payout_id UUID REFERENCES driver_payouts(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(driver_id, ride_id)
);

-- Refunds table for tracking payment refunds
CREATE TABLE IF NOT EXISTS payment_refunds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID REFERENCES payments(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  refund_transaction_id TEXT,
  gateway_response JSONB,
  processed_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Platform commission settings
CREATE TABLE IF NOT EXISTS commission_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  commission_percentage DECIMAL(5,2) NOT NULL,
  base_fare DECIMAL(10,2) NOT NULL,
  per_km_rate DECIMAL(10,2) NOT NULL,
  per_minute_rate DECIMAL(10,2) NOT NULL,
  minimum_fare DECIMAL(10,2) NOT NULL,
  cancellation_fee DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  effective_from TIMESTAMP WITH TIME ZONE DEFAULT now(),
  effective_to TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Transaction logs for full audit trail
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('payment', 'refund', 'payout', 'adjustment')),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('payment', 'refund', 'driver_payout', 'driver_earning')),
  entity_id UUID NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  transaction_id TEXT,
  gateway TEXT,
  gateway_response JSONB,
  ip_address TEXT,
  user_agent TEXT,
  processed_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS payments_ride_id_idx ON payments(ride_id);
CREATE INDEX IF NOT EXISTS payments_booking_id_idx ON payments(booking_id);
CREATE INDEX IF NOT EXISTS payments_rider_id_idx ON payments(rider_id);
CREATE INDEX IF NOT EXISTS payments_status_idx ON payments(status);
CREATE INDEX IF NOT EXISTS payments_created_at_idx ON payments(created_at);

CREATE INDEX IF NOT EXISTS driver_payouts_driver_id_idx ON driver_payouts(driver_id);
CREATE INDEX IF NOT EXISTS driver_payouts_status_idx ON driver_payouts(status);
CREATE INDEX IF NOT EXISTS driver_payouts_created_at_idx ON driver_payouts(created_at);

CREATE INDEX IF NOT EXISTS driver_earnings_driver_id_idx ON driver_earnings(driver_id);
CREATE INDEX IF NOT EXISTS driver_earnings_ride_id_idx ON driver_earnings(ride_id);
CREATE INDEX IF NOT EXISTS driver_earnings_payment_id_idx ON driver_earnings(payment_id);
CREATE INDEX IF NOT EXISTS driver_earnings_is_paid_idx ON driver_earnings(is_paid);

CREATE INDEX IF NOT EXISTS payment_refunds_payment_id_idx ON payment_refunds(payment_id);
CREATE INDEX IF NOT EXISTS payment_refunds_status_idx ON payment_refunds(status);

CREATE INDEX IF NOT EXISTS payment_transactions_entity_id_idx ON payment_transactions(entity_id);
CREATE INDEX IF NOT EXISTS payment_transactions_transaction_type_idx ON payment_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS payment_transactions_created_at_idx ON payment_transactions(created_at);

-- Enable Row Level Security
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Payments - Admin, super_admin, and dispatcher can view all payments
CREATE POLICY payments_select_policy ON payments
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher', 'operator'));

-- Admin and super_admin can modify payments
CREATE POLICY payments_modify_policy ON payments
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payments_delete_policy ON payments
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payments_insert_policy ON payments
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Driver payouts - Admin and super_admin have full access
CREATE POLICY driver_payouts_select_policy ON driver_payouts
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_payouts_update_policy ON driver_payouts
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_payouts_delete_policy ON driver_payouts
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_payouts_insert_policy ON driver_payouts
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Dispatchers and operators can view payouts
CREATE POLICY driver_payouts_view_policy ON driver_payouts
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('dispatcher', 'operator'));

-- Driver earnings - Admin and super_admin have full access
CREATE POLICY driver_earnings_select_policy ON driver_earnings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_earnings_update_policy ON driver_earnings
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_earnings_delete_policy ON driver_earnings
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY driver_earnings_insert_policy ON driver_earnings
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Dispatchers and operators can view earnings
CREATE POLICY driver_earnings_view_policy ON driver_earnings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('dispatcher', 'operator'));

-- Refunds - Admin and super_admin have full access
CREATE POLICY payment_refunds_select_policy ON payment_refunds
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_refunds_update_policy ON payment_refunds
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_refunds_delete_policy ON payment_refunds
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_refunds_insert_policy ON payment_refunds
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Dispatchers can view and create refunds
CREATE POLICY payment_refunds_dispatcher_policy ON payment_refunds
  FOR SELECT USING (auth.jwt() ->> 'role' = 'dispatcher');

CREATE POLICY payment_refunds_dispatcher_insert_policy ON payment_refunds
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' = 'dispatcher');

-- Commission settings - Admin and super_admin have full access
CREATE POLICY commission_settings_select_policy ON commission_settings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY commission_settings_update_policy ON commission_settings
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY commission_settings_delete_policy ON commission_settings
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY commission_settings_insert_policy ON commission_settings
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Dispatchers and operators can view commission settings
CREATE POLICY commission_settings_view_policy ON commission_settings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('dispatcher', 'operator'));

-- Transaction logs - Admin and super_admin have full access
CREATE POLICY payment_transactions_select_policy ON payment_transactions
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_transactions_update_policy ON payment_transactions
  FOR UPDATE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_transactions_delete_policy ON payment_transactions
  FOR DELETE USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

CREATE POLICY payment_transactions_insert_policy ON payment_transactions
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Dispatchers and operators can view transaction logs
CREATE POLICY payment_transactions_view_policy ON payment_transactions
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('dispatcher', 'operator'));

-- Function to log payment transactions
CREATE OR REPLACE FUNCTION log_payment_transaction()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO payment_transactions (
    transaction_type,
    entity_type,
    entity_id,
    amount,
    status,
    transaction_id,
    gateway,
    gateway_response,
    processed_by
  ) VALUES (
    CASE
      WHEN TG_TABLE_NAME = 'payments' THEN 'payment'
      WHEN TG_TABLE_NAME = 'payment_refunds' THEN 'refund'
      WHEN TG_TABLE_NAME = 'driver_payouts' THEN 'payout'
      ELSE 'adjustment'
    END,
    TG_TABLE_NAME,
    NEW.id,
    NEW.amount,
    NEW.status,
    NEW.transaction_id,
    CASE
      WHEN TG_TABLE_NAME = 'payments' THEN NEW.payment_gateway
      ELSE NULL
    END,
    CASE
      WHEN TG_TABLE_NAME = 'payments' THEN NEW.gateway_response
      WHEN TG_TABLE_NAME = 'payment_refunds' THEN NEW.gateway_response
      ELSE NULL
    END,
    COALESCE(NEW.processed_by, (SELECT auth.uid()))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for transaction logging
CREATE TRIGGER payments_transaction_log_trigger
AFTER INSERT OR UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION log_payment_transaction();

CREATE TRIGGER refunds_transaction_log_trigger
AFTER INSERT OR UPDATE ON payment_refunds
FOR EACH ROW
EXECUTE FUNCTION log_payment_transaction();

CREATE TRIGGER payouts_transaction_log_trigger
AFTER INSERT OR UPDATE ON driver_payouts
FOR EACH ROW
EXECUTE FUNCTION log_payment_transaction();

-- Default commission settings
INSERT INTO commission_settings 
  (service_type, commission_percentage, base_fare, per_km_rate, per_minute_rate, minimum_fare, cancellation_fee)
VALUES
  ('cab', 20.00, 50.00, 12.00, 2.00, 100.00, 50.00),
  ('bike', 15.00, 30.00, 8.00, 1.50, 50.00, 30.00),
  ('auto', 18.00, 40.00, 10.00, 1.80, 80.00, 40.00),
  ('toto', 15.00, 35.00, 9.00, 1.50, 70.00, 35.00)
ON CONFLICT DO NOTHING; 