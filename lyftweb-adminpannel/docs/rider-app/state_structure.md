# State Structure

This document outlines the state management approach and structures used within the application. 

## HomeScreen (app/(tabs)/index.tsx)

This screen primarily uses local component state via `useState` and `useRef` hooks.

### `useState` variables:

*   `selectedVehicle: VehicleType` - Stores the type of vehicle selected by the user (e.g., 'bike', 'auto', 'car').
*   `sourceLocation: string` - Stores the source location for the ride (defaults to 'Current Location').
*   `destinationLocation: string` - Stores the destination location for the ride.
*   `showRideOptions: boolean` - Controls the visibility of the ride options panel.
*   `showBookingModal: boolean` - Controls the visibility of the booking confirmation/status modal.
*   `bookingState: 'searching' | 'driver_found' | 'arriving' | 'arrived'` - Manages the current stage of the ride booking process.
*   `isLoading: boolean` - Indicates a loading state, for example, when fetching the user's current location.
*   `driverInfo: object` - Stores information about the assigned driver (name, rating, vehicle number, arrival time). Example: `{ name: 'Rajesh Kumar', rating: 4.8, vehicleNumber: 'DL 5C AB 1234', arrivalTime: '3 min' }`

### `useRef` variables:

*   `mapViewRef: any` - Holds a reference to the MapView component to allow imperative calls (e.g., animating to a region).
*   `driverFoundTimeoutRef: Timeout | null` - Stores the timeout ID for the simulation of finding a driver.
*   `driverArrivingTimeoutRef: Timeout | null` - Stores the timeout ID for the simulation of the driver arriving.
*   `driverArrivedTimeoutRef: Timeout | null` - Stores the timeout ID for the simulation of the driver having arrived.

### `react-native-reanimated` (`useSharedValue`):

*   `bottomSheetHeight: SharedValue<number>` - Manages the animated height of the bottom sheet displaying ride options. 

## ProfileScreen (app/(auth)/profile.tsx)

This screen uses local component state via `useState` for form data and modal visibility, and `useRef` with `Animated` for UI animations.

### `useState` variables:

*   `firstName: string` - Stores the user's first name input.
*   `lastName: string` - Stores the user's last name input.
*   `email: string` - Stores the user's email address input.
*   `isLoading: boolean` - Tracks the loading state, primarily during the profile save operation (simulated API call).
*   `showSuccessModal: boolean` - Controls the visibility of the success modal displayed after profile creation.

### `useRef` (for `Animated` values):

*   `successScaleAnim: Animated.Value` - Used for the scale animation of the success icon within the modal.
*   `fadeAnim: Animated.Value` - Used for the fade-in animation of the text content in the success modal.
*   `textSlideAnim: Animated.Value` - Used for the slide-up animation of the text content in the success modal. 

## PhoneScreen (app/(auth)/phone.tsx)

This screen uses `useState` for managing phone number input during the authentication process.

### `useState` variables:

*   `phoneNumber: string` - Stores the 10-digit mobile number entered by the user.
*   `countryCode: string` - Stores the selected country code (e.g., '+91'). 

## OTPScreen (app/(auth)/otp.tsx)

This screen manages OTP input, a resend timer, and verification state using `useState` and `useRef`.

### `useState` variables:

*   `otp: string[]` - An array of four strings, where each string is a digit of the OTP (e.g., `['1', '2', '3', '4']`).
*   `timer: number` - Stores the countdown in seconds for the OTP resend functionality.
*   `isVerifying: boolean` - Indicates if the OTP verification process is currently in progress (simulated API call).

### `useRef` variables:

*   `inputRefs: Array<TextInput | null>` - An array holding references to the four OTP TextInput components. This is used to programmatically focus the next or previous input field. 