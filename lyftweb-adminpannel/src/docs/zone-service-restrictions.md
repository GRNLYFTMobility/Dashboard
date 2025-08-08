# Zone Service Restrictions and Time-Based Rules

This document explains how to configure and use the zone-based service restrictions and time-based rules in the admin panel.

## Overview

The zone service restrictions feature allows you to:

1. Enable or disable specific services (Cab, Bike, Auto, Toto) per operational zone
2. Set time-based restrictions for services in specific zones
3. Enforce these configurations during ride matching and dispatch processes

## Configuration

### Service Type Availability

Each operational zone can have services enabled or disabled individually. When a service is disabled in a zone, ride requests for that service will not be processed in that geographical area.

To configure service availability:

1. Navigate to **Zones > Operational Zones**
2. Create a new zone or edit an existing one
3. In the modal, go to the **Service Types** tab
4. Toggle each service type on or off as needed

### Time-Based Restrictions

Time-based restrictions allow you to set periods when certain services are unavailable in a zone. This is useful for:

- Restricting services during late night hours for safety
- Managing congestion during peak hours by limiting certain services
- Creating special service periods for events or specific days

To configure time restrictions:

1. In the zone editing modal, go to the **Time Restrictions** tab
2. Set up a new restriction by specifying:
   - Days of week (e.g., Mon-Fri or weekends only)
   - Time range (start and end times in 24-hour format)
   - Services to restrict during this period
   - Custom message to display to users

You can add multiple time restrictions for a single zone with different conditions.

## API Integration

### Checking Service Availability

To check if a service is available in a zone at a specific time, use the following API endpoint:

```
GET /api/zones/{zone_id}/service-availability?service_type={service_type}&timestamp={optional_timestamp}
```

Parameters:
- `zone_id`: The ID of the zone to check
- `service_type`: The service type to check (cab, bike, auto, toto)
- `timestamp`: (Optional) ISO 8601 formatted timestamp to check availability for a specific time

Response:
```json
{
  "isAvailable": true|false,
  "reason": "Optional explanation if service is not available"
}
```

## Dispatch Integration

The zone service restrictions are automatically enforced during the dispatch process. When a ride request is made:

1. The system checks if the pickup location is within any operational zones
2. For matching zones, it verifies if the requested service type is available
3. It checks if any time-based restrictions apply for the current time
4. If the service is unavailable, the ride request will not be matched with drivers
5. The rider will receive an appropriate message explaining why service is unavailable

## Performance Considerations

- Zone service configurations are cached for fast retrieval during ride flow events
- Time-based restrictions are evaluated in real-time
- For optimal performance, limit the number of time restrictions per zone
- Complex polygon boundaries for zones may impact performance 