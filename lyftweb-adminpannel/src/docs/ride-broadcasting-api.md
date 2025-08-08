# Ride Broadcasting API Documentation

This API provides endpoints for broadcasting ride requests to nearby drivers using multiple notification channels (Push, SMS, Email) with configurable templates and delivery tracking.

## Key Features

- **Multi-Channel Notifications**: Send notifications via Push, SMS, and Email
- **Fallback Mechanism**: Automatically fall back to alternate channels if primary delivery fails
- **Delivery Tracking**: Monitor delivery status of each notification
- **Customizable Templates**: Configure message content for different channels
- **Multiple Broadcasting Strategies**: Sequential or parallel broadcasting

## Endpoints

### Broadcast a Ride

`POST /api/rides/{id}/broadcast`

Broadcasts a ride request to nearby available drivers.

#### Request

```json
{
  "radiusKm": 5,
  "maxDrivers": 20,
  "channels": ["push", "sms", "email"],
  "fallbackDelay": 30,
  "fallbackOrder": ["push", "sms", "email"],
  "strategy": "sequential",
  "messageTemplates": {
    "push": "new_ride_request",
    "sms": "new_ride_request",
    "email": "new_ride_request_detailed"
  }
}
```

#### Parameters

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `radiusKm` | number | No | 5 | Radius in kilometers to search for drivers |
| `maxDrivers` | number | No | 20 | Maximum number of drivers to notify |
| `channels` | string[] | No | ["push"] | Notification channels to use |
| `fallbackDelay` | number | No | 30 | Seconds to wait before trying fallback channel |
| `fallbackOrder` | string[] | No | ["push", "sms", "email"] | Order of fallback channels |
| `strategy` | string | No | "sequential" | Broadcasting strategy ("sequential" or "parallel") |
| `messageTemplates` | object | No | {} | Template names for each channel |

#### Response

```json
{
  "success": true,
  "broadcast_id": "550e8400-e29b-41d4-a716-446655440000",
  "notified_count": 15,
  "channel_stats": {
    "push": {
      "attempted": 15,
      "successful": 12
    },
    "sms": {
      "attempted": 3,
      "successful": 3
    }
  },
  "message": "Ride broadcast to 15 drivers"
}
```

### Get Broadcast History

`GET /api/rides/{id}/broadcast`

Retrieves the broadcast history for a specific ride.

#### Response

```json
{
  "ride_id": "123e4567-e89b-12d3-a456-426614174000",
  "broadcasts": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "strategy": "sequential",
      "config": { ... },
      "status": "completed",
      "started_at": "2023-08-01T12:00:00Z",
      "completed_at": "2023-08-01T12:01:30Z",
      "drivers_notified": 15,
      "channel_stats": { ... }
    },
    ...
  ]
}
```

### Get Broadcast Statistics

`GET /api/rides/{id}/broadcast/{broadcast_id}/stats`

Retrieves detailed statistics about a specific broadcast.

#### Response

```json
{
  "totalDrivers": 15,
  "deliveredCount": 12,
  "readCount": 3,
  "failedCount": 0,
  "channelStats": {
    "push": {
      "delivered": 9,
      "read": 3,
      "failed": 0
    },
    "sms": {
      "delivered": 3,
      "read": 0,
      "failed": 0
    },
    "email": {
      "delivered": 0,
      "read": 0,
      "failed": 0
    }
  }
}
```

## Notification Delivery Webhook

The system supports receiving delivery status updates from notification providers via a webhook:

`POST /api/webhook/notification-status`

### Request Headers

- `x-notification-signature`: HMAC-SHA256 signature of the payload

### Request Body

```json
{
  "provider": "firebase",
  "event_type": "delivery.success",
  "notification_id": "fcm-123456",
  "delivery_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "delivered",
  "timestamp": "2023-08-01T12:01:15Z",
  "metadata": {
    "device_type": "android"
  }
}
```

## Broadcasting Process

1. When a ride request is created, the system can broadcast it to nearby drivers
2. The broadcast can be triggered manually from the admin UI or automatically based on dispatch settings
3. The system finds available drivers within the specified radius with matching service type
4. Notifications are sent to drivers via the configured channels
5. If a primary channel fails to deliver, the system automatically falls back to alternate channels
6. Delivery status is tracked and can be monitored in real-time

## Broadcasting Strategies

### Sequential Broadcasting

Notifications are sent to one driver at a time in order of proximity. This gives closer drivers priority and prevents multiple drivers from accepting the same ride simultaneously.

### Parallel Broadcasting

Notifications are sent to all eligible drivers simultaneously. This maximizes the chance of quick acceptance but may result in multiple drivers trying to accept the same ride.

## Notification Templates

Templates are stored in the `notification_templates` table with the following fields:

- `name`: Template identifier (e.g., "new_ride_request")
- `type`: Channel type ("push", "sms", "email")
- `subject`: Subject line (for email and push notifications)
- `body`: Message content with variable placeholders

### Available Variables

Templates can use the following variables in their content:

- `{{pickup_address}}`: Ride pickup location
- `{{dropoff_address}}`: Ride destination
- `{{service_type}}`: Type of service (e.g., "cab", "bike")
- `{{fare}}`: Estimated fare
- `{{distance_km}}`: Distance from driver to pickup location
- `{{estimated_distance}}`: Total ride distance
- `{{estimated_duration}}`: Estimated ride duration in minutes
- `{{ride_id}}`: Unique ride identifier
- `{{rider_name}}`: Name of the rider 