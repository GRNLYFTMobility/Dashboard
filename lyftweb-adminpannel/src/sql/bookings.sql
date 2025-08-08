-- Bookings table for scheduled rides
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID REFERENCES riders(id) NOT NULL,
  driver_id UUID REFERENCES drivers(id),
  pickup_location_id UUID REFERENCES locations(id),
  dropoff_location_id UUID REFERENCES locations(id),
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  scheduled_time TIMESTAMP WITH TIME ZONE,
  fare_estimate DECIMAL(10,2),
  distance_estimate DECIMAL(10,2),
  duration_estimate INTEGER, -- in seconds
  dispatch_mode TEXT NOT NULL DEFAULT 'manual' CHECK (dispatch_mode IN ('manual', 'auto', 'smart', 'hybrid')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Bookings audit log for tracking changes
CREATE TABLE IF NOT EXISTS booking_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'cancelled', 'assigned', 'completed')),
  previous_status TEXT,
  new_status TEXT,
  changed_by UUID REFERENCES users(id),
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS bookings_rider_id_idx ON bookings(rider_id);
CREATE INDEX IF NOT EXISTS bookings_driver_id_idx ON bookings(driver_id);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings(status);
CREATE INDEX IF NOT EXISTS bookings_scheduled_time_idx ON bookings(scheduled_time);
CREATE INDEX IF NOT EXISTS bookings_service_type_idx ON bookings(service_type);
CREATE INDEX IF NOT EXISTS bookings_dispatch_mode_idx ON bookings(dispatch_mode);
CREATE INDEX IF NOT EXISTS booking_history_booking_id_idx ON booking_history(booking_id);

-- Enable Row Level Security
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_history ENABLE ROW LEVEL SECURITY;

-- Admin and dispatchers can view/manage all bookings
CREATE POLICY admin_view_bookings ON bookings
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher', 'operator'));

CREATE POLICY admin_manage_bookings ON bookings
  FOR ALL USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher'));

-- Admin and dispatchers can view booking history
CREATE POLICY admin_view_booking_history ON booking_history
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher', 'operator'));

-- Function to log booking changes
CREATE OR REPLACE FUNCTION log_booking_change()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO booking_history (
    booking_id,
    action,
    previous_status,
    new_status,
    changed_by,
    details
  ) VALUES (
    NEW.id,
    CASE
      WHEN TG_OP = 'INSERT' THEN 'created'
      WHEN OLD.status = NEW.status THEN 'updated'
      WHEN NEW.status = 'cancelled' THEN 'cancelled'
      WHEN NEW.status = 'completed' THEN 'completed'
      WHEN NEW.driver_id IS NOT NULL AND OLD.driver_id IS NULL THEN 'assigned'
      ELSE 'updated'
    END,
    CASE WHEN TG_OP = 'UPDATE' THEN OLD.status ELSE NULL END,
    NEW.status,
    (SELECT auth.uid()),
    jsonb_build_object(
      'service_type', NEW.service_type,
      'scheduled_time', NEW.scheduled_time,
      'driver_id', NEW.driver_id,
      'dispatch_mode', NEW.dispatch_mode
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for changes
CREATE TRIGGER booking_change_trigger
AFTER INSERT OR UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION log_booking_change(); 