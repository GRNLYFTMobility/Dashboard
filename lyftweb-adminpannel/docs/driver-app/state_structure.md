# Zustand State Structure

This document outlines the Zustand state structure for the driver application, which includes authentication, driver status, and ride management.

## `useAuthStore`

Manages driver authentication, profile, and document verification.

**State (`AuthState`):**

```typescript
interface Driver {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string;
  profileImage?: string;
  accountStatus: AccountStatus; // INACTIVE, PENDING_DOCUMENTS, PENDING_VERIFICATION, ACTIVE, SUSPENDED, BLOCKED
  documents: Document[];
  registrationDate: Date;
  activationDate?: Date;
  isInformationEditable: boolean;
}

interface Document {
  id: string;
  type: string; // e.g., "License", "RC"
  status: VerificationStatus; // PENDING, REVIEWING, APPROVED, REJECTED
  uploadDate: Date;
  rejectReason?: string;
  url: string;
}

interface AuthState {
  driver: Driver | null;
  isAuthenticated: boolean;
  authToken: string | null;
  isLoading: boolean;
  error: string | null;
}
```

**Enums:**

```typescript
export enum VerificationStatus {
  PENDING = 'PENDING',
  REVIEWING = 'REVIEWING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AccountStatus {
  INACTIVE = 'INACTIVE',
  PENDING_DOCUMENTS = 'PENDING_DOCUMENTS',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  BLOCKED = 'BLOCKED',
}
```

**Actions:**

*   `login(phoneNumber: string, otp: string): Promise<void>`: Authenticates the driver.
*   `logout(): void`: Clears authentication state.
*   `updateDriverProfile(driverData: Partial<Driver>): void`: Updates driver's profile information.
*   `submitDocuments(documents: Document[]): Promise<void>`: Submits driver documents.
*   `updateDocumentStatus(documentId: string, status: VerificationStatus, reason?: string): void`: Updates the status of a specific document (simulated, likely admin action).
*   `activateAccount(): Promise<void>`: Activates the driver's account (simulated, likely after document approval).
*   `checkDocumentVerificationStatus(): Promise<boolean>`: Checks if all documents are approved and activates account if so.

---

## `useDriverStore`

Manages driver-specific status, location, and preferences.

**State (`DriverState`):**

```typescript
interface VehicleDetails {
  type: VehicleType; // BIKE, AUTO, CAR
  model: string;
  year: string;
  registrationNumber: string;
  insuranceValid: boolean;
}

interface DestinationFilter {
  isActive: boolean;
  customAddress?: string;
  preferredArea?: string;
  expiresAt?: Date;
  durationMinutes?: number;
  radiusKm?: number;
}

interface DriverState {
  status: DriverStatus; // OFFLINE, ONLINE, BUSY, BREAK
  isOnline: boolean;
  currentLocation: {
    latitude: number;
    longitude: number;
  } | null;
  rating: number;
  totalTrips: number;
  vehicleDetails: VehicleDetails | null;
  bankDetails: {
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
  } | null;
  destinationFilter: DestinationFilter;
  showHeatmap: boolean;
}
```

**Enums:**

```typescript
export enum DriverStatus {
  OFFLINE = 'OFFLINE',
  ONLINE = 'ONLINE',
  BUSY = 'BUSY', // e.g., on a ride
  BREAK = 'BREAK',
}

export enum VehicleType {
  BIKE = 'BIKE',
  AUTO = 'AUTO',
  CAR = 'CAR',
}
```

**Actions:**

*   `setDriverStatus(status: DriverStatus): void`: Sets the driver's operational status.
*   `goOnline(): void`: Sets driver status to ONLINE.
*   `goOffline(): void`: Sets driver status to OFFLINE.
*   `updateLocation(latitude: number, longitude: number): void`: Updates the driver's current GPS location.
*   `updateVehicleDetails(details: Partial<VehicleDetails>): void`: Updates driver's vehicle information.
*   `updateBankDetails(details: Partial<DriverState['bankDetails']>)`: Updates driver's bank details.
*   `setDestinationFilter(filter: Partial<DestinationFilter>): void`: Sets a destination filter for preferred ride requests.
*   `clearDestinationFilter(): void`: Clears the active destination filter.
*   `toggleHeatmap(): void`: Toggles visibility of the demand heatmap on the map.

---

## `useRideStore`

Manages the lifecycle of a ride, from request to completion.

**State (`RideState`):**

```typescript
interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

interface Rider {
  id: string;
  name: string;
  phoneNumber: string;
  rating: number;
  completedTrips: number;
  memberSince?: string;
  history?: { /* ... */ }[];
}

interface Ride {
  id: string;
  rideType: string;
  status: RideStatus; // PENDING, ACCEPTED, ARRIVED, IN_PROGRESS, COMPLETED, CANCELLED
  pickupLocation: Location;
  dropoffLocation: Location;
  estimatedDistance: number; // km
  estimatedDuration: number; // minutes
  estimatedFare: number;
  rider: Rider;
  startTime?: Date;
  endTime?: Date;
  waitingStartTime?: Date;
  waitingEndTime?: Date;
  waitingDuration?: number; // seconds
  actualDistance?: number; // km
  actualDuration?: number; // minutes
  actualFare?: number;
  route?: any; // Route details
  isPeakTime?: boolean;
  earningsBoost?: string;
  estimatedTotalEarnings?: string;
  paymentMethod: PaymentMethod; // CASH, ONLINE
  suggestedAccept?: boolean;
  issuesReported?: { type: IssueType; description: string; reportedAt: Date; }[];
  cancellationReason?: CancellationReason;
  cancellationNote?: string;
  riderRating?: number;
  riderFeedback?: string;
  paymentCollected?: boolean;
  tripNotes?: string;
  routeEfficiency?: number; // percentage
  ecoSavings?: string;
}

interface RideRequest {
  id: string;
  pickupLocation: Location;
  dropoffLocation: Location;
  rideType: string;
  estimatedFare: number;
  rider: Rider;
  expiresAt: Date;
  isPeakTime?: boolean;
  earningsBoost?: string;
  estimatedTotalEarnings?: string;
  estimatedDistance?: string;
  estimatedTime?: string;
  paymentMethod: PaymentMethod;
  suggestedAccept?: boolean;
}

interface RideConfirmation {
  rideId: string;
  riderName: string;
  riderRating: number;
  pickupAddress: string;
  pickupEta: string; // e.g., "4 mins"
  vehicleInfo: string;
  licensePlate: string;
}

interface RideState {
  currentRide: Ride | null;
  rideRequest: RideRequest | null;
  rideConfirmation: RideConfirmation | null;
  rideHistory: Ride[];
  isLoading: boolean;
  error: string | null;
  hasActiveRideRequest: boolean;
  isAccepting: boolean; // UI state for accepting animation/button lock
  isRejecting: boolean; // UI state for rejecting animation/button lock
  waitingForRider: boolean;
  waitingTime: number; // seconds, ticker
}
```

**Enums:**

```typescript
export enum RideStatus {
  PENDING = 'PENDING',       // Driver has received request, deciding
  ACCEPTED = 'ACCEPTED',     // Driver accepted, en route to pickup
  ARRIVED = 'ARRIVED',       // Driver arrived at pickup
  IN_PROGRESS = 'IN_PROGRESS', // Ride started
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum CancellationReason {
  RIDER_NO_SHOW = 'RIDER_NO_SHOW',
  INCORRECT_LOCATION = 'INCORRECT_LOCATION',
  RIDER_REQUEST = 'RIDER_REQUEST',
  UNSAFE_SITUATION = 'UNSAFE_SITUATION',
  VEHICLE_ISSUE = 'VEHICLE_ISSUE',
  OTHER = 'OTHER',
}

export enum IssueType {
  NAVIGATION_PROBLEM = 'NAVIGATION_PROBLEM',
  RIDER_BEHAVIOR = 'RIDER_BEHAVIOR',
  VEHICLE_PROBLEM = 'VEHICLE_PROBLEM',
  ROAD_CLOSURE = 'ROAD_CLOSURE',
  OTHER = 'OTHER',
}

export enum PaymentMethod {
  CASH = 'CASH',
  ONLINE = 'ONLINE',
}
```

**Actions:**

*   `receiveRideRequest(request: RideRequest): void`: Handles an incoming ride request.
*   `startAcceptingRide(): void`: UI helper to indicate acceptance process started.
*   `acceptRideRequest(): void`: Accepts the current ride request. Sets up `currentRide` and `rideConfirmation`.
*   `startRejectingRide(): void`: UI helper to indicate rejection process started.
*   `rejectRideRequest(): void`: Rejects the current ride request.
*   `updateRideStatus(status: RideStatus): void`: Updates the status of the `currentRide`.
*   `completeRide(fare: number, riderRating?: number, feedback?: string): void`: (Potentially deprecated by `endTrip`) Marks ride as completed.
*   `cancelRide(reason: CancellationReason, note?: string): void`: Cancels the `currentRide`.
*   `clearRideRequest(): void`: Clears an active `rideRequest` (e.g., if it expires).
*   `navigateToPickup(): void`: (Placeholder/UI action) Likely triggers navigation UI.
*   `arriveAtPickup(): void`: Updates `currentRide` status to ARRIVED.
*   `startWaitingTimer(): void`: Initiates waiting timer when driver is at pickup.
*   `stopWaitingTimer(): void`: Stops the waiting timer.
*   `startTrip(): void`: Updates `currentRide` status to IN_PROGRESS.
*   `endTrip(tripData: { actualDistance, actualDuration, actualFare, ... }): void`: Marks `currentRide` as COMPLETED with final details.
*   `reportIssue(issueType: IssueType, description: string): void`: Reports an issue for the `currentRide`.
*   `confirmPaymentCollection(collected: boolean): void`: Confirms if cash payment was collected.
*   `simulateRideRequest(seconds?: number): void`: Developer utility to simulate an incoming ride request.


</rewritten_file> 