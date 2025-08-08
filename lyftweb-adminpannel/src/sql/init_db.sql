-- Lyft India Admin Database Schema

-- Users table to store admin and operator accounts
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'super_admin', 'operator', 'dispatcher')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Drivers table for ride service providers
CREATE TABLE IF NOT EXISTS drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'inactive', 'pending', 'suspended')),
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  vehicle_id UUID,
  rating DECIMAL(3,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id),
  type TEXT NOT NULL CHECK (type IN ('cab', 'auto', 'bike', 'toto')),
  make TEXT,
  model TEXT,
  year INTEGER,
  license_plate TEXT NOT NULL,
  color TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Riders (customers) table
CREATE TABLE IF NOT EXISTS riders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'inactive', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Locations table for saved rider/driver locations
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  address TEXT,
  name TEXT,
  type TEXT NOT NULL CHECK (type IN ('pickup', 'dropoff', 'driver_current', 'saved')),
  user_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Rides table for tracking ride requests and trips
CREATE TABLE IF NOT EXISTS rides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID REFERENCES riders(id) NOT NULL,
  driver_id UUID REFERENCES drivers(id),
  pickup_location_id UUID REFERENCES locations(id),
  dropoff_location_id UUID REFERENCES locations(id),
  status TEXT NOT NULL CHECK (status IN ('requested', 'accepted', 'driver_assigned', 'in_progress', 'completed', 'cancelled')),
  service_type TEXT NOT NULL CHECK (service_type IN ('cab', 'auto', 'bike', 'toto')),
  fare DECIMAL(10,2),
  distance DECIMAL(10,2),
  duration INTEGER, -- in seconds
  request_time TIMESTAMP WITH TIME ZONE DEFAULT now(),
  pickup_time TIMESTAMP WITH TIME ZONE,
  dropoff_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Driver locations for real-time tracking
CREATE TABLE IF NOT EXISTS driver_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id) NOT NULL,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  heading INTEGER,
  speed DECIMAL(5,2),
  is_available BOOLEAN DEFAULT true,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Zones for managing service areas
CREATE TABLE IF NOT EXISTS zones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Zone boundaries using GeoJSON polygons
CREATE TABLE IF NOT EXISTS zone_boundaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  zone_id UUID REFERENCES zones(id) NOT NULL,
  boundary JSONB NOT NULL, -- GeoJSON polygon
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create RLS policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE zone_boundaries ENABLE ROW LEVEL SECURITY;

-- Create policy for admins to see all users
CREATE POLICY admin_view_all_users ON users
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Realtime subscriptions for driver locations
-- Need to be added to the Supabase dashboard publication

-- Initial seed data for testing (you can uncomment and run this)
/*
-- Create a test admin user
INSERT INTO users (email, full_name, role) 
VALUES ('admin@lyftindia.com', 'Admin User', 'super_admin');

-- Create some test drivers for different service types
INSERT INTO drivers (full_name, phone, email, status, service_type) VALUES
('Rahul Singh', '+91987654321', 'rahul@example.com', 'active', 'cab'),
('Priya Patel', '+91876543210', 'priya@example.com', 'active', 'auto'),
('Amit Kumar', '+91765432109', 'amit@example.com', 'active', 'bike'),
('Sneha Sharma', '+91654321098', 'sneha@example.com', 'active', 'toto');
*/ 