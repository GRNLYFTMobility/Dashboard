# Ride Lifecycle Data Flow

This document describes the data flow and state changes during the lifecycle of a ride, primarily managed by `useRideStore`.

## Key States (from `RideStatus` enum)

*   `PENDING`: Ride request received by driver, awaiting driver action.
*   `ACCEPTED`: Driver accepted the ride, en route to pickup.
*   `ARRIVED`: Driver has arrived at the pickup location.
*   `IN_PROGRESS`: Ride has started, driver is en route to destination.
*   `COMPLETED`: Ride has finished, payment processed (or pending).
*   `CANCELLED`: Ride was cancelled by driver or rider.

## Flow Diagram (Textual Representation)

1.  **Ride Offer (Driver Perspective)**
    *   Event: Backend pushes a new ride request to the driver app.
    *   Action: `useRideStore.receiveRideRequest(request: RideRequest)` is called.
    *   State Update:
        *   `rideRequest` is populated with `RideRequest` data.
        *   `hasActiveRideRequest` becomes `true`.
        *   `isLoading` might be `true` briefly if fetching supplemental data.
    *   UI: Driver sees the ride request screen with details and options to accept/reject.

2.  **Driver Accepts Ride**
    *   Event: Driver taps "Accept".
    *   Action: `useRideStore.startAcceptingRide()` (sets `isAccepting = true`), then `useRideStore.acceptRideRequest()`.
    *   State Update:
        *   `currentRide` is created from `rideRequest` data, status set to `RideStatus.ACCEPTED`.
        *   `rideConfirmation` is populated.
        *   `rideRequest` is set to `null`.
        *   `hasActiveRideRequest` becomes `false`.
        *   `isAccepting` becomes `false`.
    *   Backend: API call to notify backend of acceptance (e.g., `POST /api/rides/request/{rideRequestId}/accept`).
    *   UI: Shows ride confirmation, navigation to pickup location begins.

3.  **Driver Rejects Ride**
    *   Event: Driver taps "Reject".
    *   Action: `useRideStore.startRejectingRide()` (sets `isRejecting = true`), then `useRideStore.rejectRideRequest()`.
    *   State Update:
        *   `rideRequest` is set to `null`.
        *   `hasActiveRideRequest` becomes `false`.
        *   `isRejecting` becomes `false`.
    *   Backend: API call to notify backend of rejection (e.g., `POST /api/rides/request/{rideRequestId}/reject`).
    *   UI: Ride request screen closes, driver is available for other requests.

4.  **Driver Arrives at Pickup**
    *   Event: Driver reaches rider's pickup location (manual tap or geofence).
    *   Action: `useRideStore.arriveAtPickup()`.
    *   State Update:
        *   `currentRide.status` changes to `RideStatus.ARRIVED`.
        *   `waitingForRider` becomes `true`.
    *   Action (Conditional): `useRideStore.startWaitingTimer()` can be called.
        *   `currentRide.waitingStartTime` is set.
        *   `waitingTime` ticker starts.
    *   Backend: API call to update ride status (e.g., `PUT /api/rides/{rideId}/status` with `ARRIVED`).
    *   UI: Shows "Arrived" status, waiting timer may be visible.

5.  **Ride Starts**
    *   Event: Rider is in the car, driver starts the trip.
    *   Action: `useRideStore.startTrip()`.
    *   State Update:
        *   If `waitingForRider` was `true`, `useRideStore.stopWaitingTimer()` is called implicitly or explicitly.
            *   `currentRide.waitingEndTime` and `currentRide.waitingDuration` are set.
            *   `waitingForRider` becomes `false`.
        *   `currentRide.status` changes to `RideStatus.IN_PROGRESS`.
        *   `currentRide.startTime` is set (actual trip start time).
    *   Backend: API call to update ride status (e.g., `PUT /api/rides/{rideId}/status` with `IN_PROGRESS`).
    *   UI: Shows "Trip in Progress", navigation to destination is active.

6.  **Ride Ends/Completion**
    *   Event: Driver reaches destination, ends the trip.
    *   Action: `useRideStore.endTrip(tripData: { actualDistance, actualDuration, actualFare, ... })`.
    *   State Update:
        *   `currentRide.status` changes to `RideStatus.COMPLETED`.
        *   `currentRide.endTime`, `currentRide.actualDistance`, `currentRide.actualDuration`, `currentRide.actualFare`, etc., are populated.
    *   Backend: API call to update ride status and submit final trip details (e.g., `POST /api/rides/{rideId}/complete`).
    *   UI: Shows trip summary, payment details, option to rate rider.

7.  **Ride Cancellation (Driver Initiated)**
    *   Event: Driver needs to cancel an accepted/ongoing ride.
    *   Action: `useRideStore.cancelRide(reason: CancellationReason, note?: string)`.
    *   State Update:
        *   `currentRide.status` changes to `RideStatus.CANCELLED`.
        *   `currentRide.cancellationReason` and `currentRide.cancellationNote` are set.
        *   `currentRide` might be moved to `rideHistory` and cleared from active state.
    *   Backend: API call to notify backend of cancellation (e.g., `POST /api/rides/{rideId}/cancel`).
    *   UI: Shows cancellation confirmation, driver becomes available.

8.  **Payment Confirmation (if applicable, e.g., for cash rides)**
    *   Event: Driver confirms cash payment collected.
    *   Action: `useRideStore.confirmPaymentCollection(collected: boolean)`.
    *   State Update:
        *   `currentRide.paymentCollected` is set to `true`.
    *   Backend: API call to confirm payment (e.g., `POST /api/rides/{rideId}/payment/confirm`).

## Other Scenarios

*   **Ride Request Expires:** If the driver doesn't act on a `rideRequest` within a certain timeframe, `useRideStore.clearRideRequest()` might be called (either by a timer in-app or a push from backend).
*   **Reporting Issues:** During an active ride, `useRideStore.reportIssue(issueType, description)` can be called.
    *   `currentRide.issuesReported` is updated.
    *   Backend: API call `POST /api/rides/{rideId}/issue`.

## Data Persistence

*   `useAuthStore`, `useDriverStore`, and `useRideStore` are persisted using `AsyncStorage` via `zustand/middleware/persist`. This means:
    *   `driver` auth info, `authToken`.
    *   `status`, `currentLocation`, `vehicleDetails`, `bankDetails`, `destinationFilter` of the driver.
    *   `currentRide`, `rideHistory` (potentially limited), `rideRequest` (if app is closed mid-request).

This flow ensures that the app can recover its state even if closed and reopened, providing a seamless experience for the driver. 