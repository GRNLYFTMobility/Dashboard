# Location Services Documentation

This document outlines the implementation of location-based services for the Lyft India admin panel and associated mobile applications.

## Overview

The location services system provides comprehensive functionality to support:

1. Finding nearby drivers based on a rider's location and service type
2. Calculating ETAs between drivers and riders
3. Estimating routes with distance, duration, and fare previews
4. Checking service availability by location and service type
5. Tracking and updating real-time ride locations

## Core Components

### 1. Location Service (`locationService.ts`)

The main service providing the following capabilities:

- `findNearbyDrivers`: Discovers available drivers near a specific location for a given service type
- `calculateETA`: Provides time estimates for driver arrival at rider's location
- `estimateRoute`: Calculates distance, duration, and fare previews for a journey
- `checkServiceAvailability`: Verifies if a service is available at a specific location
- `updateDriverLocation`: Updates driver's real-time location and ride tracking information
- `getRideLocation`: Retrieves the latest location of an active ride

### 2. SQL Functions (`location_functions.sql`)

Database-level functions that support location-based operations:

- `find_nearby_drivers`: SQL function to find drivers near a location using Haversine formula
- `find_drivers_in_zone`: Finds drivers within a specific geographic zone
- `calculate_eta`: Calculates estimated time of arrival between two points
- `track_ride_location`: Records ride location updates
- `check_service_availability`: Verifies service availability based on zones and time restrictions

### 3. API Endpoints

REST endpoints for client applications to access location services:

- `/api/location/nearby-drivers`: Find nearby drivers for a location
- `/api/location/eta`: Calculate ETA between driver and rider
- `/api/location/route-estimate`: Calculate journey distance, duration, and fare
- `/api/location/tracking`: Update and retrieve real-time location data
- `/api/location/service-availability`: Check if a service is available at a location

## Implementation Details

### Geospatial Calculations

The system uses the Haversine formula to calculate distances between coordinates, accounting for the Earth's curvature.

```javascript
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  // Earth's radius in kilometers
  const R = 6371;
  
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
}
```

### Zone Management

Location services respect zone configurations defined in the administration panel:

- Service availability is checked against zone boundaries
- Time-based restrictions are applied based on current time and day of week
- Zone-specific pricing adjustments are incorporated into fare calculations

### Real-time Updates

Driver locations are tracked in real-time using:

- The `driver_locations` table for the latest driver position
- The `ride_tracking` table for historical ride location data with timestamps

### ETA Calculations

ETA is calculated based on:

- Direct distance between points
- Traffic conditions (low, medium, high)
- Service type speed profiles
- Buffer times for pickups and service preparation

## Usage Examples

### Finding Nearby Drivers

```typescript
// GET /api/location/nearby-drivers?latitude=12.9716&longitude=77.5946&service_type=cab

// Response
{
  "drivers": [
    {
      "id": "driver_uuid",
      "name": "Driver Name",
      "service_type": "cab",
      "vehicle_type": "sedan",
      "vehicle": {
        "make": "Toyota",
        "model": "Etios",
        "color": "White",
        "license_plate": "KA-01-XX-1234"
      },
      "location": {
        "latitude": 12.9726,
        "longitude": 77.5936,
        "heading": 45,
        "last_updated": "2023-05-28T12:34:56Z"
      },
      "distance_km": 0.5,
      "rating": 4.8
    }
  ],
  "total": 5
}
```

### Calculating ETA

```typescript
// POST /api/location/eta
// Request
{
  "driver_location": {
    "latitude": 12.9726,
    "longitude": 77.5936
  },
  "rider_location": {
    "latitude": 12.9716,
    "longitude": 77.5946
  },
  "traffic_level": "medium"
}

// Response
{
  "min_minutes": 3,
  "max_minutes": 6,
  "text": "3-6 min",
  "distance_km": "0.5"
}
```

### Route Estimation

```typescript
// POST /api/location/route-estimate
// Request
{
  "origin": {
    "latitude": 12.9716,
    "longitude": 77.5946,
    "address": "MG Road, Bangalore"
  },
  "destination": {
    "latitude": 12.9982,
    "longitude": 77.6252,
    "address": "Indiranagar, Bangalore"
  },
  "service_type": "cab",
  "vehicle_type_id": "sedan_uuid"
}

// Response
{
  "distance_km": 5.2,
  "duration_minutes": 18,
  "fare_estimate": {
    "total_fare": 185.50,
    "currency": "INR",
    "breakdown": {
      // Detailed fare breakdown
    }
  }
}
```

## Mobile App Integration

The location services are designed to integrate with the mobile applications:

1. **Driver App**:
   - Sends regular location updates via `/api/location/tracking`
   - Receives zone information and service availability
   - Updates ride location during active rides

2. **Rider App**:
   - Queries nearby drivers via `/api/location/nearby-drivers`
   - Gets ETAs and fare estimates before booking
   - Tracks driver location during rides

## Security Considerations

- Sensitive location data is protected through proper authentication
- Rate limiting is applied to prevent API abuse
- Location data older than 5 minutes is considered stale
- Driver information is only shared with riders during active ride matching

## Performance Optimization

- PostgreSQL geographical queries are optimized with appropriate indexes
- Bounding box pre-filtering reduces the computational load for distance calculations
- Caching is applied where appropriate for static zone data
- Batch processing is used for high-volume location updates

## Future Enhancements

1. Integration with external mapping services for more accurate route calculations
2. Machine learning-based ETA predictions that account for historical traffic patterns
3. Predictive driver positioning based on demand forecasting
4. Support for multi-stop routes and fare splitting
5. Enhanced surge pricing models based on real-time demand and supply data 