# Database Schema (Inferred from App State & Flow)

This document outlines a simplified database schema inferred from the application's state management and data flow documentation. It focuses on entities relevant to the rider app's observed functionality.

## Core Entities

### `users` (or `riders`)
Corresponds to the application users (riders).

*   `id`: UUID (Primary Key)
*   `phone_number`: String (Unique, used for login)
*   `first_name`: String
*   `last_name`: String
*   `email`: String (Optional, unique if provided)
*   `created_at`: Timestamp
*   `updated_at`: Timestamp
*   `profile_image_url`: String (Optional)
*   `emergency_contact_phone`: String (Optional)
    *   *Note: Supabase auth might handle some user fields separately, this represents app-level user profile data.*

### `rides`
Represents a single ride instance from request to completion.

*   `id`: UUID (Primary Key) - This is the `tripId` used throughout the app.
*   `rider_id`: UUID (Foreign Key to `users.id`)
*   `driver_id`: UUID (Foreign Key to a `drivers` table - not detailed here but implied)
*   `vehicle_type_id`: String or UUID (Foreign Key to `vehicle_types`)
*   `status`: String (e.g., 'requested', 'driver_assigned', 'en_route_pickup', 'arrived_pickup', 'ongoing', 'completed', 'cancelled_by_rider', 'cancelled_by_driver')
*   `source_latitude`: Decimal
*   `source_longitude`: Decimal
*   `source_address`: Text
*   `destination_latitude`: Decimal
*   `destination_longitude`: Decimal
*   `destination_address`: Text
*   `estimated_fare`: Decimal (Could be stored if quoted, or linked to a `quotes` table)
*   `actual_fare`: Decimal (Final fare after completion)
*   `distance_km`: Decimal (Actual distance traveled)
*   `duration_minutes`: Integer (Actual duration)
*   `pickup_timestamp`: Timestamp (Actual time driver picked up rider)
*   `dropoff_timestamp`: Timestamp (Actual time rider was dropped off)
*   `requested_timestamp`: Timestamp (When ride was initially requested)
*   `driver_assigned_timestamp`: Timestamp
*   `driver_arrived_pickup_timestamp`: Timestamp
*   `created_at`: Timestamp
*   `updated_at`: Timestamp

### `locations` (or `user_saved_locations`)
Could be used for user's saved addresses (Home, Work etc.) and also for storing pickup/dropoff points for rides if normalized further.

*   `id`: UUID (Primary Key)
*   `user_id`: UUID (Foreign Key to `users.id`, if a user-saved location)
*   `name`: String (e.g., "Home", "Work", or the address itself if not a saved favorite)
*   `address_line1`: Text
*   `latitude`: Decimal
*   `longitude`: Decimal
*   `type`: String (e.g., 'home', 'work', 'other', 'ride_pickup', 'ride_dropoff')
*   `created_at`: Timestamp
*   `updated_at`: Timestamp

### `payments`
Details of financial transactions for rides.

*   `id`: UUID (Primary Key)
*   `ride_id`: UUID (Foreign Key to `rides.id`)
*   `amount`: Decimal
*   `currency`: String (e.g., "INR")
*   `method`: String (e.g., 'cash', 'upi', 'card')
*   `status`: String (e.g., 'pending', 'successful', 'failed')
*   `transaction_id_gateway`: String (ID from payment gateway, if applicable)
*   `payment_gateway_response`: JSONB (To store raw response from gateway)
*   `created_at`: Timestamp
*   `updated_at`: Timestamp

### `ride_feedback` (or `ratings`)
Stores ratings and feedback provided by riders for drivers/rides.

*   `id`: UUID (Primary Key)
*   `ride_id`: UUID (Foreign Key to `rides.id`, Unique)
*   `rider_id`: UUID (Foreign Key to `users.id`)
*   `driver_id`: UUID (Foreign Key to `drivers.id`)
*   `rating_stars`: Integer (1-5)
*   `feedback_tags`: Array of Strings (Optional, e.g., ["Clean vehicle", "Good driver"])
*   `feedback_comment`: Text (Optional)
*   `tip_amount`: Decimal (Optional)
*   `created_at`: Timestamp

## Supporting Entities (Less detail, but implied)

### `drivers`
Basic information about drivers.

*   `id`: UUID (Primary Key)
*   `user_id`: UUID (Foreign Key to a general `users` table if drivers also have user accounts, or specific driver auth)
*   `full_name`: String
*   `phone_number`: String
*   `avg_rating`: Decimal
*   `vehicle_id`: UUID (Foreign Key to `vehicles`)
*   `current_latitude`: Decimal (For live tracking)
*   `current_longitude`: Decimal (For live tracking)
*   `last_location_update`: Timestamp
*   `status`: String (e.g., 'available', 'on_trip', 'offline')

### `vehicles`
Details of vehicles used for rides.

*   `id`: UUID (Primary Key)
*   `driver_id`: UUID (Foreign Key to `drivers.id`)
*   `vehicle_type_id`: String or UUID (Foreign Key to `vehicle_types`)
*   `license_plate`: String (Unique)
*   `make`: String (e.g., "Maruti")
*   `model`: String (e.g., "Swift")
*   `color`: String

### `vehicle_types`
Defines different types of vehicles available.

*   `id`: String or UUID (Primary Key, e.g., "car", "auto", "bike")
*   `name`: String (e.g., "Car", "Auto Rickshaw", "Motorbike")
*   `description`: Text
*   `base_fare`: Decimal
*   `per_km_rate`: Decimal
*   `per_minute_rate`: Decimal
*   `capacity`: Integer
*   `image_url`: String (Optional, for display in app)

*This schema is a starting point based on observed app functionality and may not cover all edge cases or backend administrative needs. Relationships and exact field types would be refined during detailed backend design.* 