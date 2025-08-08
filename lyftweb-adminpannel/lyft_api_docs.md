# LYFT India Admin Panel API Documentation

This document provides comprehensive information about the REST API endpoints used in the LYFT India Admin Panel, including authentication requirements, sample requests/responses, and the Supabase database schema for key tables.

## Authentication

All API endpoints require authentication using JWT tokens provided by Supabase Auth. Requests should include the token in the `Authorization` header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## API Endpoints

### Drivers Management

#### `GET /api/drivers`

Retrieves a list of drivers with optional filtering parameters.

**Auth Required**: Yes (admin, super_admin, operations_manager)

**Query Parameters**:
- `page`: Page number (default: 1)
- `limit`: Results per page (default: 20)
- `status`: Filter by driver status ('active', 'inactive', 'pending', 'suspended')
- `availability`: Filter by driver availability ('online', 'offline')
- `vehicleType`: Filter by vehicle type
- `verificationStatus`: Filter by verification status ('verified', 'unverified', 'pending')
- `sortBy`: Sort field (default: 'created_at')
- `sortOrder`: Sort direction ('asc', 'desc', default: 'desc')

**Sample Request**:
```
GET /api/drivers?status=active&availability=online&limit=10
```

**Sample Response**:
```json
{
  "drivers": [
    {
      "id": "uuid-driver-1",
      "full_name": "Rahul Singh",
      "phone": "+91987654321",
      "email": "rahul@example.com",
      "status": "active",
      "service_type": "cab",
      "is_online": true,
      "rating": 4.85,
      "vehicle": {
        "id": "uuid-vehicle-1",
        "make": "Maruti Suzuki",
        "model": "Swift Dzire",
        "year": 2021,
        "color": "white",
        "license_plate": "DL01AB1234"
      }
    },
    // More drivers...
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "limit": 10,
    "pages": 5
  }
}
```

#### `POST /api/drivers`

Search drivers by name, email, phone, or license number.

**Auth Required**: Yes (admin, super_admin, operations_manager)

**Request Body**:
```json
{
  "searchTerm": "Singh",
  "page": 1,
  "limit": 20,
  "status": "active",
  "sortBy": "created_at",
  "sortOrder": "desc"
}
```

**Sample Response**:
```json
{
  "drivers": [
    {
      "id": "uuid-driver-1",
      "full_name": "Rahul Singh",
      "phone": "+91987654321",
      "email": "rahul@example.com",
      "status": "active",
      "service_type": "cab"
      // Other driver properties...
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 20,
    "pages": 1
  }
}
```

#### `GET /api/drivers/[id]`

Get details for a specific driver.

**Auth Required**: Yes (admin, super_admin, operations_manager)

**Sample Request**:
```
GET /api/drivers/uuid-driver-1
```

**Sample Response**:
```json
{
  "id": "uuid-driver-1",
  "full_name": "Rahul Singh",
  "phone": "+91987654321",
  "email": "rahul@example.com",
  "status": "active",
  "service_type": "cab",
  "rating": 4.85,
  "total_rides": 128,
  "joined_on": "2023-03-15T10:30:00Z",
  "current_location": {
    "latitude": 28.6139,
    "longitude": 77.2090,
    "last_updated": "2023-06-01T12:45:30Z"
  },
  "vehicle": {
    "id": "uuid-vehicle-1",
    "make": "Maruti Suzuki",
    "model": "Swift Dzire",
    "year": 2021,
    "color": "white",
    "license_plate": "DL01AB1234"
  },
  "documents": {
    "license": "verified",
    "insurance": "pending",
    "registration": "verified"
  }
}
```

### Bookings Management

#### `GET /api/bookings`

Retrieves a list of bookings with optional filtering.

**Auth Required**: Yes (admin, super_admin, dispatcher, operator)

**Query Parameters**:
- `status`: Filter by booking status
- `rider_id`: Filter by rider ID
- `driver_id`: Filter by driver ID
- `service_type`: Filter by service type
- `start_date`: Filter by booking date range start
- `end_date`: Filter by booking date range end
- `dispatch_mode`: Filter by dispatch mode

**Sample Request**:
```
GET /api/bookings?status=scheduled&service_type=cab
```

**Sample Response**:
```json
{
  "bookings": [
    {
      "id": "uuid-booking-1",
      "rider_id": "uuid-rider-1",
      "driver_id": "uuid-driver-1",
      "status": "scheduled",
      "service_type": "cab",
      "scheduled_time": "2023-06-15T08:30:00Z",
      "fare_estimate": 350,
      "distance_estimate": 8.5,
      "duration_estimate": 1800,
      "dispatch_mode": "auto",
      "pickup_location": {
        "latitude": 28.6129,
        "longitude": 77.2295,
        "address": "Connaught Place, New Delhi"
      },
      "dropoff_location": {
        "latitude": 28.5355,
        "longitude": 77.2401,
        "address": "Nehru Place, New Delhi"
      },
      "created_at": "2023-06-14T15:45:30Z"
    },
    // More bookings...
  ]
}
```

#### `POST /api/bookings`

Creates a new booking.

**Auth Required**: Yes (admin, super_admin, dispatcher)

**Request Body**:
```json
{
  "rider_id": "uuid-rider-1",
  "service_type": "cab",
  "status": "scheduled",
  "scheduled_time": "2023-06-20T09:30:00Z",
  "pickup_location": {
    "latitude": 28.6129,
    "longitude": 77.2295,
    "address": "Connaught Place, New Delhi"
  },
  "dropoff_location": {
    "latitude": 28.5355,
    "longitude": 77.2401,
    "address": "Nehru Place, New Delhi"
  },
  "fare_estimate": 350,
  "distance_estimate": 8.5,
  "duration_estimate": 1800,
  "dispatch_mode": "auto"
}
```

**Sample Response**:
```json
{
  "success": true,
  "booking": {
    "id": "uuid-booking-2",
    "rider_id": "uuid-rider-1",
    "service_type": "cab",
    "status": "scheduled",
    "scheduled_time": "2023-06-20T09:30:00Z",
    "created_at": "2023-06-15T12:30:45Z",
    // Other booking properties...
  }
}
```

### Zones Management

#### `GET /api/zones`

Retrieves a list of service zones with optional filtering.

**Auth Required**: Yes (admin with zones.read permission)

**Query Parameters**:
- `name`: Filter by zone name
- `region_id`: Filter by region ID
- `vehicle_type_id`: Filter by vehicle type
- `is_active`: Filter by active status (true/false)

**Sample Request**:
```
GET /api/zones?is_active=true
```

**Sample Response**:
```json
[
  {
    "id": "uuid-zone-1",
    "name": "South Delhi",
    "description": "South Delhi service area",
    "region_id": "uuid-region-1",
    "vehicle_type_id": "uuid-vehicle-type-1",
    "fixed_fare": 150,
    "multiplier": null,
    "is_active": true,
    "service_availability": true,
    "polygon_coordinates": [
      [77.2090, 28.5355],
      [77.2701, 28.5455],
      [77.2601, 28.5255],
      [77.2090, 28.5355]
    ],
    "created_at": "2023-01-15T10:30:00Z",
    "updated_at": "2023-06-01T12:45:30Z"
  },
  // More zones...
]
```

#### `POST /api/zones`

Creates a new service zone.

**Auth Required**: Yes (admin with zones.create permission)

**Request Body**:
```json
{
  "name": "East Delhi",
  "description": "East Delhi service area",
  "region_id": "uuid-region-1",
  "vehicle_type_id": "uuid-vehicle-type-1",
  "fixed_fare": 180,
  "is_active": true,
  "service_availability": true,
  "polygon_coordinates": [
    [77.2790, 28.6355],
    [77.3101, 28.6455],
    [77.3201, 28.6255],
    [77.2790, 28.6355]
  ]
}
```

**Sample Response**:
```json
{
  "id": "uuid-zone-3",
  "name": "East Delhi",
  "description": "East Delhi service area",
  "region_id": "uuid-region-1",
  "vehicle_type_id": "uuid-vehicle-type-1",
  "fixed_fare": 180,
  "multiplier": null,
  "is_active": true,
  "service_availability": true,
  "polygon_coordinates": [
    [77.2790, 28.6355],
    [77.3101, 28.6455],
    [77.3201, 28.6255],
    [77.2790, 28.6355]
  ],
  "created_at": "2023-06-15T14:30:00Z",
  "updated_at": "2023-06-15T14:30:00Z"
}
```

### Driver Payouts

#### `GET /api/driver-payouts`

Retrieves a list of driver payouts with optional filtering.

**Auth Required**: Yes (super_admin, admin, finance, dispatcher, operator)

**Query Parameters**:
- `driver_id`: Filter by driver ID
- `status`: Filter by payout status
- `payout_method`: Filter by payout method
- `start_date`: Filter by date range start
- `end_date`: Filter by date range end
- `city_id`: Filter by city ID
- `approval_status`: Filter by approval status
- `payout_period`: Filter by payout period
- `page`: Page number (default: 1)
- `limit`: Results per page (default: 50)

**Sample Request**:
```
GET /api/driver-payouts?status=pending&start_date=2023-06-01&end_date=2023-06-15
```

**Sample Response**:
```json
{
  "data": [
    {
      "id": "uuid-payout-1",
      "driver_id": "uuid-driver-1",
      "amount": 12500.50,
      "status": "pending",
      "payout_method": "bank_transfer",
      "reference_period_start": "2023-06-01T00:00:00Z",
      "reference_period_end": "2023-06-15T23:59:59Z",
      "created_at": "2023-06-16T10:30:00Z",
      "payment_details": {
        "account_number": "XXXX1234",
        "bank_name": "HDFC Bank",
        "account_holder": "Rahul Singh"
      }
    },
    // More payouts...
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "limit": 50,
    "pages": 1
  }
}
```

#### `POST /api/driver-payouts`

Process bulk driver payouts.

**Auth Required**: Yes (super_admin, admin, finance)

**Request Body**:
```json
{
  "payout_method": "bank_transfer",
  "city_id": "uuid-city-1",
  "start_date": "2023-06-01",
  "end_date": "2023-06-15",
  "requires_approval": true
}
```

**Sample Response**:
```json
{
  "success": true,
  "message": "Bulk payouts processed successfully. 15 payouts created.",
  "data": {
    "total_payouts": 15,
    "total_amount": 189500.75,
    "payout_ids": ["uuid-payout-1", "uuid-payout-2", "uuid-payout-3"]
  }
}
```

## Supabase Database Schema

### Drivers Table

```sql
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

-- Vehicles table (related to drivers)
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
```

### Bookings Table

```sql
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
```

### Zones Tables

```sql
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
```

### Payout Tables

```sql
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
``` 