# Driver App API Endpoints

This document outlines the potential API endpoints used by the driver application. These are inferred from the client-side Zustand store actions.

## Authentication

*   **POST /api/driver/login**
    *   Description: Authenticates the driver using phone number and OTP.
    *   Related Action: `login` in `authStore.ts`

*   **POST /api/driver/logout**
    *   Description: Logs out the driver.
    *   Related Action: `logout` in `authStore.ts`

*   **PUT /api/driver/profile**
    *   Description: Updates the driver's profile information.
    *   Related Action: `updateDriverProfile` in `authStore.ts`

*   **POST /api/driver/documents**
    *   Description: Submits driver documents for verification.
    *   Related Action: `submitDocuments` in `authStore.ts`

*   **PUT /api/driver/documents/{documentId}**
    *   Description: Updates the status of a specific document.
    *   Related Action: `updateDocumentStatus` in `authStore.ts`

*   **POST /api/driver/activate**
    *   Description: Activates the driver's account (likely after document verification).
    *   Related Action: `activateAccount` in `authStore.ts`

*   **GET /api/driver/documents/status**
    *   Description: Checks the verification status of driver documents.
    *   Related Action: `checkDocumentVerificationStatus` in `authStore.ts`

## Driver Management

*   **PUT /api/driver/status**
    *   Description: Sets the driver's current status (e.g., OFFLINE, ONLINE, BUSY).
    *   Related Action: `setDriverStatus`, `goOnline`, `goOffline` in `driverStore.ts`

*   **POST /api/driver/location**
    *   Description: Updates the driver's current GPS location.
    *   Related Action: `updateLocation` in `driverStore.ts`

*   **PUT /api/driver/vehicle**
    *   Description: Updates vehicle details for the driver.
    *   Related Action: `updateVehicleDetails` in `driverStore.ts`

*   **PUT /api/driver/bank-details**
    *   Description: Updates bank account details for the driver.
    *   Related Action: `updateBankDetails` in `driverStore.ts`

*   **POST /api/driver/destination-filter**
    *   Description: Sets or clears a destination filter for the driver.
    *   Related Action: `setDestinationFilter`, `clearDestinationFilter` in `driverStore.ts`

## Ride Management

*   **POST /api/rides/request/{rideRequestId}/accept**
    *   Description: Driver accepts a ride request.
    *   Related Action: `acceptRideRequest` in `rideStore.ts`

*   **POST /api/rides/request/{rideRequestId}/reject**
    *   Description: Driver rejects a ride request.
    *   Related Action: `rejectRideRequest` in `rideStore.ts`

*   **PUT /api/rides/{rideId}/status**
    *   Description: Updates the status of an ongoing ride (e.g., ARRIVED, IN_PROGRESS).
    *   Related Action: `updateRideStatus`, `arriveAtPickup`, `startTrip` in `rideStore.ts`

*   **POST /api/rides/{rideId}/complete**
    *   Description: Marks a ride as completed and provides trip details.
    *   Related Action: `completeRide`, `endTrip` in `rideStore.ts`

*   **POST /api/rides/{rideId}/cancel**
    *   Description: Driver cancels an accepted ride.
    *   Related Action: `cancelRide` in `rideStore.ts`

*   **POST /api/rides/{rideId}/issue**
    *   Description: Driver reports an issue with a ride.
    *   Related Action: `reportIssue` in `rideStore.ts`

*   **POST /api/rides/{rideId}/payment/confirm**
    *   Description: Driver confirms payment collection for a ride.
    *   Related Action: `confirmPaymentCollection` in `rideStore.ts`

*   **GET /api/rides/history**
    *   Description: Fetches the driver's ride history. (Implied by `rideHistory` state in `rideStore.ts`)

*   **GET /api/rides/active**
    *   Description: Fetches the driver's current active ride details. (Implied by `currentRide` state in `rideStore.ts`)

*Note: The exact API paths and request/response payloads need to be confirmed by checking the backend API documentation or codebase.* 