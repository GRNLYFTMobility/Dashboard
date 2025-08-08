# Supabase Database Schema (Inferred)

**Disclaimer:** This schema is inferred from the TypeScript interfaces used within the application's Zustand stores (`authStore.ts`, `driverStore.ts`, `rideStore.ts`, `earningsStore.ts`). It may not be an exact or complete representation of the actual Supabase database schema. For an authoritative schema, please refer to the Supabase dashboard or schema export files/commands used by your team (e.g., `supabase db dump` or TypeScript types generated via `supabase gen types typescript`).

## Potential Tables and Columns

### 1. `drivers`

Corresponds to the `Driver` interface in `authStore.ts` and elements from `driverStore.ts`.

```sql
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Assuming Supabase uses UUIDs for auth.users which might be linked here
  auth_user_id UUID UNIQUE, -- Foreign key to Supabase auth.users.id
  name TEXT NOT NULL,
  phone_number TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  profile_image_url TEXT,
  account_status TEXT NOT NULL, -- e.g., 'INACTIVE', 'PENDING_DOCUMENTS', 'PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'BLOCKED' (from AccountStatus enum)
  registration_date TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  activation_date TIMESTAMPTZ,
  is_information_editable BOOLEAN DEFAULT TRUE,
  
  -- From driverStore.ts (could be here or in a related table like driver_profiles or driver_settings)
  current_latitude DOUBLE PRECISION,
  current_longitude DOUBLE PRECISION,
  rating NUMERIC(2,1) DEFAULT 4.5, -- e.g., 4.5
  total_trips INTEGER DEFAULT 0,
  
  -- Vehicle details (could be a separate table if a driver can have multiple vehicles, though current interface suggests one)
  vehicle_type TEXT, -- e.g., 'BIKE', 'AUTO', 'CAR' (from VehicleType enum)
  vehicle_model TEXT,
  vehicle_year TEXT,
  vehicle_registration_number TEXT,
  vehicle_insurance_valid BOOLEAN,
  
  -- Bank details (could be a separate table for security/normalization)
  bank_account_name TEXT,
  bank_account_number TEXT,
  bank_name TEXT,
  bank_ifsc_code TEXT,
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

-- Policies: Drivers can read/update their own data. Service role for admin operations.
```

### 2. `driver_documents`

Corresponds to the `Document` interface in `authStore.ts`.

```sql
CREATE TABLE driver_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL, -- e.g., 'Driving License', 'Vehicle Registration', 'Insurance'
  status TEXT NOT NULL, -- e.g., 'PENDING', 'REVIEWING', 'APPROVED', 'REJECTED' (from VerificationStatus enum)
  uploaded_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  reject_reason TEXT,
  file_url TEXT NOT NULL, -- Link to storage (e.g., Supabase Storage)
  verified_at TIMESTAMPTZ,
  verifier_id UUID, -- Could link to an admin users table
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

-- Policies: Drivers can read/create their own documents. Service role for updates (status, verification).
```

### 3. `rides`

Corresponds to the `Ride` interface in `rideStore.ts`.

```sql
CREATE TABLE rides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id),
  rider_id UUID, -- Assuming a riders table or user ID from a passenger app
  ride_type TEXT, -- e.g., 'Sedan', 'Hatchback', 'SUV'
  status TEXT NOT NULL, -- e.g., 'PENDING', 'ACCEPTED', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED' (from RideStatus enum)
  
  pickup_latitude DOUBLE PRECISION NOT NULL,
  pickup_longitude DOUBLE PRECISION NOT NULL,
  pickup_address TEXT,
  
  dropoff_latitude DOUBLE PRECISION NOT NULL,
  dropoff_longitude DOUBLE PRECISION NOT NULL,
  dropoff_address TEXT,
  
  estimated_distance_km NUMERIC,
  estimated_duration_minutes INTEGER,
  estimated_fare NUMERIC,
  
  actual_start_time TIMESTAMPTZ,
  actual_end_time TIMESTAMPTZ,
  actual_distance_km NUMERIC,
  actual_duration_minutes INTEGER,
  actual_fare NUMERIC,
  
  waiting_start_time TIMESTAMPTZ,
  waiting_end_time TIMESTAMPTZ,
  waiting_duration_seconds INTEGER,
  
  route_details JSONB, -- To store polyline or waypoints
  is_peak_time BOOLEAN DEFAULT FALSE,
  earnings_boost TEXT, -- e.g., '+10%' or a multiplier factor
  estimated_total_earnings NUMERIC,
  payment_method TEXT, -- e.g., 'CASH', 'ONLINE' (from PaymentMethod enum)
  payment_collected BOOLEAN DEFAULT FALSE,
  
  cancellation_reason TEXT, -- (from CancellationReason enum)
  cancellation_note TEXT,
  cancelled_by TEXT, -- 'DRIVER' or 'RIDER' or 'SYSTEM'
  
  rider_rating_for_driver INTEGER, -- Rating given by rider to driver
  rider_feedback_for_driver TEXT,
  driver_rating_for_rider INTEGER, -- Rating given by driver to rider (from rideStore.ts `completeRide` action)
  driver_feedback_for_rider TEXT, -- (from rideStore.ts `completeRide` action)
  
  trip_notes TEXT,
  route_efficiency_percentage NUMERIC,
  eco_savings_info TEXT,
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL, -- Represents ride request time
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

-- Policies: Drivers can read/update rides they are assigned to. Riders (if applicable) their own. Service role for admin.
```

### 4. `ride_requests` (Potentially)

While `rideStore.ts` has a `RideRequest` interface, this data might be transient or managed differently. If requests are stored before acceptance:

```sql
CREATE TABLE ride_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rider_id UUID NOT NULL, -- Assuming a riders table
  pickup_latitude DOUBLE PRECISION NOT NULL,
  pickup_longitude DOUBLE PRECISION NOT NULL,
  pickup_address TEXT,
  dropoff_latitude DOUBLE PRECISION NOT NULL,
  dropoff_longitude DOUBLE PRECISION NOT NULL,
  dropoff_address TEXT,
  ride_type TEXT,
  estimated_fare NUMERIC,
  rider_details JSONB, -- Snapshot of rider info at time of request
  expires_at TIMESTAMPTZ NOT NULL,
  is_peak_time BOOLEAN DEFAULT FALSE,
  earnings_boost TEXT,
  estimated_total_earnings NUMERIC,
  estimated_distance_str TEXT, -- e.g., "5 km"
  estimated_time_str TEXT, -- e.g., "10 mins"
  payment_method TEXT,
  status TEXT DEFAULT 'PENDING', -- e.g., 'PENDING', 'EXPIRED', 'ACCEPTED'
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

-- This table would be used to broadcast requests to drivers.
-- Once accepted, a record in the `rides` table is created or this request is linked.
```

### 5. `ride_issues`

Based on `issuesReported` in the `Ride` interface.

```sql
CREATE TABLE ride_issues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  reported_by_user_id UUID NOT NULL, -- Could be driver or rider
  issue_type TEXT NOT NULL, -- e.g., 'NAVIGATION_PROBLEM', 'RIDER_BEHAVIOR' (from IssueType enum)
  description TEXT,
  reported_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  status TEXT DEFAULT 'OPEN', -- e.g., 'OPEN', 'RESOLVED', 'CLOSED'
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);
```

### 6. `driver_destination_filters`

Based on `destinationFilter` in `driverStore.ts`.

```sql
CREATE TABLE driver_destination_filters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT TRUE,
  custom_address TEXT,
  preferred_area_name TEXT, -- e.g., 'Bandra', 'Airport Zone'
  -- preferred_area_geofence GEOMETRY, -- If using PostGIS for area matching
  latitude DOUBLE PRECISION, -- Center of preferred area if not using geofence
  longitude DOUBLE PRECISION,
  radius_km NUMERIC,
  duration_minutes INTEGER,
  expires_at TIMESTAMPTZ NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);

-- Unique constraint on (driver_id, is_active) if only one active filter allowed.
```

### 7. `earnings` (and related summaries)

Based on `earningsStore.ts`. This suggests a more complex structure, possibly involving daily, weekly, and monthly aggregated data, or a single table of earning entries that are then processed for summaries.

**`earning_entries` (transactional)**
```sql
CREATE TABLE earning_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES drivers(id),
  ride_id UUID UNIQUE NOT NULL REFERENCES rides(id), -- Each ride results in one primary earning entry
  amount NUMERIC NOT NULL, -- Base fare + tips or just base fare
  tip_amount NUMERIC DEFAULT 0,
  bonus_amount NUMERIC DEFAULT 0, -- Incentives, peak time bonus etc.
  timestamp TIMESTAMPTZ NOT NULL, -- Typically ride completion time
  trip_distance_km NUMERIC,
  trip_duration_minutes INTEGER,
  payment_method TEXT, -- e.g., 'CASH', 'ONLINE'
  payout_status TEXT DEFAULT 'PENDING', -- e.g., 'PENDING', 'PAID_OUT'
  payout_id UUID, -- Link to a payouts table if managing payouts
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);
```

Summary tables (`daily_earnings_summary`, `weekly_earnings_summary`, `monthly_earnings_summary`) could be generated by scheduled functions or database triggers based on `earning_entries`.

## Enums (as SQL Enum Types or Check Constraints)

Many of the TypeScript enums would translate to SQL ENUM types or CHECK constraints in PostgreSQL:

*   `VerificationStatus` (for `driver_documents.status`)
*   `AccountStatus` (for `drivers.account_status`)
*   `DriverStatus` (for a potential `drivers.current_app_status` column if needed beyond `isOnline`)
*   `VehicleType` (for `drivers.vehicle_type`)
*   `RideStatus` (for `rides.status`)
*   `CancellationReason` (for `rides.cancellation_reason`)
*   `IssueType` (for `ride_issues.issue_type`)
*   `PaymentMethod` (for `rides.payment_method` and `earning_entries.payment_method`)
*   `EarningsPeriod` (if used to determine summary views, not directly a column type here)

This inferred schema provides a starting point for understanding the potential database structure. The actual implementation might involve more normalization, different relationships, or specific Supabase features like Realtime, Storage, and Functions. 