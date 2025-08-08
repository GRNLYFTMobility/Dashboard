# Rider App API Endpoints

This document outlines the intended API endpoints for the LYFTIndia Rider App based on observed application flow and comments in the codebase.

## Authentication

*   **Send OTP:**
    *   `POST /api/auth/phone/send-otp`
    *   Request Body: `{ "phoneNumber": "+91XXXXXXXXXX" }`
    *   Response: Success/failure status.
*   **Verify OTP:**
    *   `POST /api/auth/phone/verify-otp`
    *   Request Body: `{ "phoneNumber": "+91XXXXXXXXXX", "otp": "XXXX" }`
    *   Response: Auth token, user profile (or indicator if new user for profile creation).
*   **Create/Update User Profile:**
    *   `POST /api/user/profile` or `PUT /api/user/profile`
    *   Request Body: `{ "firstName": "Rahul", "lastName": "Sharma", "email": "rahul.sharma@example.com" }` (Potentially other fields like emergency contact)
    *   Response: Updated user profile.

## Ride Lifecycle

*   **Request Ride / Get Quote:**
    *   `POST /api/rides/request` (or `/api/rides/quote`)
    *   Request Body: `{ "source": { "latitude": 28.6139, "longitude": 77.2090, "address": "..." }, "destination": { "latitude": 28.5355, "longitude": 77.3910, "address": "..." }, "vehicleType": "car" }`
    *   Response: Estimated fare, ETA, available vehicles, potential `tripId` or `quoteId`.
*   **Get Ride Status / Details:**
    *   `GET /api/rides/{tripId}/status` (Could be polled or data pushed via WebSocket)
    *   Response: Current status (searching, driver_assigned, en_route, arrived, ongoing, completed, cancelled), driver details, live location, ETA.
*   **Confirm Ride / Accept Quote:** (May be part of `/request` or a separate step if quoting is involved)
    *   `POST /api/rides/{tripId_or_quoteId}/confirm`
    *   Response: Confirmed ride details, `tripId`.
*   **Start Trip:**
    *   `POST /api/rides/{tripId}/start` (Likely triggered by driver, but status reflected to rider)
    *   Response: Trip started confirmation.
*   **Cancel Ride:**
    *   `POST /api/rides/{tripId}/cancel`
    *   Request Body: (Optional) `{ "reason": "..." }`
    *   Response: Cancellation confirmation, potential fee information.
*   **SOS / Emergency:**
    *   `POST /api/rides/{tripId}/sos`
    *   Response: Confirmation that emergency protocol initiated.
*   **Share Ride Details:** (May not be a direct backend endpoint if client generates a simple text message. If it generates a shareable tracking link:)
    *   `POST /api/rides/{tripId}/share`
    *   Response: `{ "shareableLink": "https://track.lyftindia.com/xxxx" }`
*   **Update Destination:**
    *   `PUT /api/rides/{tripId}/destination`
    *   Request Body: `{ "destination": { "latitude": 28.xxxx, "longitude": 77.xxxx, "address": "..." } }`
    *   Response: Updated ETA, fare estimate, confirmation.
*   **Complete Trip:** (Likely triggered by driver, status reflected to rider)
    *   `POST /api/rides/{tripId}/complete`
    *   Response: Trip completed confirmation, final fare details.
*   **Get Ride Summary (Post-Completion):**
    *   `GET /api/rides/{tripId}/summary`
    *   Response: Driver details, locations, distance, duration, detailed fare breakdown.

## Payments

*   **Process Payment:**
    *   `POST /api/payments/process`
    *   Request Body: `{ "tripId": "xxxx", "amount": 180.00, "paymentMethod": "upi", "paymentDetails": { "upiId": "user@upi" } }` (Details vary by method)
    *   Response: Payment status (success, pending, failed), transaction ID.
*   **Get Payment Status:**
    *   `GET /api/payments/{transactionId}/status` (If payment processing is asynchronous)
    *   Response: Payment status.
*   **Confirm Payment (Client to Backend):**
    *   `POST /api/rides/{tripId}/payment-confirm` (Client informs backend payment was successful, e.g. for cash or if client handled UPI app)
    *   Response: Acknowledgement.

## Feedback & Rating

*   **Submit Rating & Feedback:**
    *   `POST /api/rides/{tripId}/rate`
    *   Request Body: `{ "rating": 5, "feedback": "Excellent service!", "tipAmount": 20.00 }`
    *   Response: Confirmation.

## User Account Management (General - not fully explored in current app state)

*   **Get Ride History:**
    *   `GET /api/user/rides`
    *   Response: List of past rides with summaries.
*   **Get Saved Addresses:**
    *   `GET /api/user/addresses`
    *   Response: List of saved addresses.
*   **Add/Update/Delete Saved Address:**
    *   `POST /api/user/addresses`
    *   `PUT /api/user/addresses/{addressId}`
    *   `DELETE /api/user/addresses/{addressId}`

*This list is based on simulated flows and comments. Actual implementation may vary.* 