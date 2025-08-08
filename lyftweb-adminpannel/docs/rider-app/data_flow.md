# Ride Lifecycle Data Flow

This document outlines the data flow for the ride lifecycle, from request to completion. 

## 1. Ride Request and Booking (HomeScreen - `app/(tabs)/index.tsx`)

This flow is currently simulated with timeouts and local state changes. API call implications are noted in parentheses.

1.  **User Inputs Ride Details:**
    *   Sets `sourceLocation` (defaults to current location, can be fetched using `Location.getCurrentPositionAsync`).
    *   Sets `destinationLocation` (user input).
    *   Selects `selectedVehicle` type (e.g., 'bike', 'auto', 'car').
    *   The UI updates to show ride options (vehicle details, estimated price, time) by setting `showRideOptions` to `true`.

2.  **User Confirms Booking (`handleBookRide`):**
    *   If `destinationLocation` is not set, an alert is shown.
    *   `showRideOptions` is set to `false` (hides vehicle selection panel).
    *   A booking modal is displayed by setting `showBookingModal` to `true`.
    *   The `bookingState` is set to `'searching'`.
        *   *(Potential API Call: `POST /api/rides/request` with source, destination, vehicle type)*

3.  **Driver Search and Assignment (Simulated):**
    *   After a timeout, `bookingState` changes to `'driver_found'`.
    *   Mock `driverInfo` (name, rating, vehicle, ETA) is used.
        *   *(Potential API Call: Backend matches with a driver. Frontend receives driver details via WebSocket or polling GET /api/rides/{tripId}/status)*

4.  **Driver En Route (Simulated):**
    *   After another timeout, `bookingState` changes to `'arriving'`.
        *   *(Potential API Call: Backend updates driver status. Frontend receives updates via WebSocket or polling)*

5.  **Driver Arrived (Simulated):**
    *   After a final timeout for this stage, `bookingState` changes to `'arrived'`.
        *   *(Potential API Call: Backend updates driver status. Frontend receives updates via WebSocket or polling)*

6.  **User Initiates Trip Start (`handleStartTrip`):**
    *   This function is callable when `bookingState` is `'arrived'`.
    *   `showBookingModal` is set to `false`.
    *   The application navigates to the `/live-trip` screen, passing a mock `tripId` (e.g., '1234').
        *   *(Potential API Call: `POST /api/rides/{tripId}/start`)*

7.  **User Cancels Booking (`handleCancelBooking`):**
    *   User can opt to cancel the ride at various stages before the trip starts.
    *   All simulation timeouts are cleared.
    *   `showBookingModal` is set to `false`.
        *   *(Potential API Call: `POST /api/rides/{tripId}/cancel`)* 

## 2. Live Trip Management (LiveTripPage - `app/live-trip.tsx` & LiveTripScreen - `components/ui/LiveTripScreen.tsx`)

This screen displays the ongoing trip, tracks driver location (simulated), and allows for certain interactions. Assumes navigation from HomeScreen with a `tripId`.

1.  **Initialization:**
    *   `app/live-trip.tsx` retrieves `tripId` from route parameters.
    *   It uses mock `tripData` (driver, vehicle, locations, ETA). Comment indicates this would be fetched via API using `tripId` in a real app.
        *   *(Potential API Call: `GET /api/rides/{tripId}` to fetch all trip details if not already available or to confirm current status).* 
    *   The `LiveTripScreen` component is rendered with this data.

2.  **Live Trip Simulation (`LiveTripScreen` `useEffect`):**
    *   **Driver Approaching Pickup (`internalTripStatus = 'arriving'`):
        *   An interval simulates ETA countdown (`currentEta` state) and updates `driverLocation` towards `pickupLocation`.
        *   *(Potential Data Flow: Frontend receives continuous driver location updates (e.g., via WebSocket: `driver_location_update` event). ETA could be calculated client-side or received from backend.)*
    *   **Driver Arrived at Pickup (`internalTripStatus = 'arrived'`):
        *   When simulated ETA is minimal, status changes. A notification (`showDriverArrivedNotification`) is shown briefly.
        *   *(Potential Data Flow: Backend sends an event (e.g., WebSocket: `driver_arrived_pickup` event) when driver marks arrival.)*
    *   **Trip Ongoing (`internalTripStatus = 'ongoing'`):
        *   After a simulated delay (driver starts trip), this phase begins.
        *   An interval simulates `driverLocation` moving towards `dropLocation` and updates `tripProgress`.
        *   *(Potential Data Flow: Backend confirms trip start (e.g., WebSocket: `trip_started` event). Frontend receives continuous driver location. Trip progress might be sent by backend or calculated based on route and current location.)*
    *   **Reached Destination & Trip End:**
        *   When `tripProgress` reaches 100%, `reachedDestination` becomes `true`.
        *   After a short delay, `onTripEnd()` (passed from `app/live-trip.tsx`) is called, which navigates to `/ride-end` with the `tripId`.
        *   *(Potential Data Flow: Driver marks trip completion on their app. Backend sends event (e.g., WebSocket: `trip_completed` event). Frontend navigates to ride summary/payment.)*

3.  **User Actions During Trip:**
    *   **SOS (`handleSOS`):**
        *   Presents an emergency confirmation.
        *   Currently logs to console.
        *   *(Potential API Call: `POST /api/rides/{tripId}/sos` - triggers an emergency protocol on the backend.)*
    *   **Share Ride (`handleShareRide`):**
        *   Uses React Native `Share` API to share static ride details.
        *   *(No direct backend API for this, but could potentially generate a temporary live tracking link via an API call: `POST /api/rides/{tripId}/share`)*
    *   **Cancel Ride (`handleCancelRide`):
        *   Presents confirmation. If yes, navigates back.
        *   Comment notes a real API call would be needed.
        *   *(Potential API Call: `POST /api/rides/{tripId}/cancel`. Backend logic would determine if cancellation is allowed and if fees apply.)*
    *   **Change Destination (`handleChangeDestination`, `confirmDestinationChange`):
        *   Modal allows input of `newDestination`.
        *   If confirmed and valid, an alert is shown.
        *   Comment notes a real API call would be needed.
        *   *(Potential API Call: `PUT /api/rides/{tripId}/destination` with the new address. Backend would re-calculate fare, ETA, notify driver, and send updated trip details back to client.)* 

## 3. Ride Completion and Post-Ride Actions (RideEndPage - `app/ride-end.tsx` & RideEndScreen - `components/ui/RideEndScreen.tsx`)

This screen handles payment, rating, and feedback after the trip is finished. Assumes navigation from LiveTripScreen with a `tripId`.

1.  **Initialization & Ride Summary:**
    *   `app/ride-end.tsx` retrieves `tripId`.
    *   It uses mock `tripData` (driver details, locations, distance, duration, fare breakdown). Comment indicates this would be fetched via API using `tripId`.
        *   *(Potential API Call: `GET /api/rides/{tripId}/summary` or `GET /api/rides/{tripId}` if not all data is present from previous steps. This would include final fare, distance, duration.)*
    *   The `RideEndScreen` component displays this summary, including a map view showing the completed route (`tripStatus='completed'`).

2.  **Payment Processing (`RideEndScreen`):
    *   User selects a `paymentMethod` (state: 'cash', 'upi', or implicitly card/other).
    *   **Cash:** `paymentComplete` is set to `true` immediately.
    *   **UPI:**
        *   User can select a UPI app provider (e.g., Paytm, Google Pay) or manually enter a `upiId`.
        *   `simulateUpiPayment` function is called: sets `paymentProcessing` to `true`, then simulates a delay. 
        *   With a 90% chance of success (in simulation), `paymentComplete` is set to `true`. Otherwise, a `paymentError` is shown.
        *   *(Potential Data Flow: For UPI, could involve redirecting to a UPI app, or backend polling a payment gateway after initiation. `POST /api/payments/process` with tripId, payment details. `GET /api/payments/{transactionId}/status`.)*
    *   **Card/Other:** Similar simulation to UPI, setting `paymentProcessing` then `paymentComplete`.
        *   *(Potential Data Flow: `POST /api/payments/process` with card details often tokenized on client or via a secure iframe/WebView to a payment gateway.)*
    *   Once `paymentComplete` is true, the UI typically allows proceeding to rating/feedback.
        *   *(Potential API Call: `POST /api/rides/{tripId}/payment-status` to inform backend that client considers payment settled, or backend confirms via webhook/polling payment gateway.)*

3.  **Rating, Feedback, and Tip (`RideEndScreen`):
    *   This section is usually emphasized once `paymentComplete` is `true`.
    *   User can give a star `rating` (1-5).
    *   User can select predefined `feedback` tags.
    *   User can add a `selectedTip`.
    *   **Submit Rating (`handleSubmitRating`):**
        *   Comment: "In a real app, send rating and tip data to the server".
        *   A "Thank You" message (`showThankYouMessage`) is displayed briefly.
        *   The `onPaymentComplete()` callback (from `app/ride-end.tsx`) is called, which navigates the user back to the main screen (`router.replace('/')`).
        *   *(Potential API Call: `POST /api/rides/{tripId}/rate` with rating, feedback, tipAmount.)*

This concludes the primary ride lifecycle from the user's perspective in the app. 