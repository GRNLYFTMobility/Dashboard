# LYFT India Admin Panel

A comprehensive web-based administration platform for LYFT India's ride-hailing service, built with modern web technologies.

## Architecture Overview

The LYFT India Admin Panel is built as a Next.js application with a serverless architecture, using Supabase for database, authentication, and real-time capabilities. The application follows a modular design with clear separation of concerns:

- **Frontend**: Next.js with App Router, React components, and Tailwind CSS
- **Backend**: Next.js API routes and Supabase functions
- **Database**: PostgreSQL via Supabase
- **Authentication**: Supabase Auth with role-based access control
- **Deployment**: Vercel

## Key Modules

### Authentication & Authorization
- Secure login system with role-based access (Super Admin, Admin, Operator, Dispatcher)
- Protected routes and API endpoints with middleware validation
- Permission-based feature access

### Dashboard
- Real-time KPIs showing active drivers, riders, and rides
- Revenue metrics, ride statistics, and driver performance
- Geospatial visualization of active rides and drivers

### Booking Management
- View, track, and manage ride bookings
- Ride history and status tracking
- Token-based booking system for scheduled rides

### Driver Management
- Driver onboarding, verification, and approval workflows
- Driver status management (active, inactive, suspended)
- Vehicle registration and management
- Performance metrics and ratings

### Rider Management
- Customer accounts and profile management
- Ride history and preferences
- Support case management

### Dispatch System
- Manual and automated driver assignment
- Real-time ride monitoring and tracking
- SOS and emergency handling

### Zone & Pricing Management
- Geographic zone creation and management with map-based interface
- Dynamic pricing rules based on demand, time, and location
- Service type availability by zone

### Payment & Payout
- Transaction records and payment history
- Driver earnings calculation and payout processing
- Commission management and fee structure configuration
- Promotion and discount management

### Analytics & Reporting
- Business intelligence dashboards
- Performance analytics for drivers and service types
- Revenue and usage reports
- Export capabilities for data analysis

### Marketing & Promotions
- Campaign management for rider and driver promotions
- Promo code generation and tracking
- Push notification system for marketing communications

## Database Structure

The application uses Supabase (PostgreSQL) with the following key tables:

### Core Tables
- `users`: Admin and operator accounts
- `drivers`: Driver profiles and status
- `vehicles`: Vehicle information linked to drivers
- `riders`: Customer accounts
- `rides`: Ride booking and trip details
- `locations`: Geographical data for pickups, dropoffs, and saved locations
- `driver_locations`: Real-time driver position tracking
- `zones`: Service area definitions
- `zone_boundaries`: GeoJSON polygons defining zone areas

### Supporting Tables
- `payments`: Transaction records
- `driver_payouts`: Earnings and payment records
- `promo_codes`: Discount codes and offers
- `marketing_campaigns`: Promotional campaign details
- `notifications`: System and user notifications
- `system_settings`: Application configuration
- `commission_settings`: Fee structure configuration
- `tokenized_bookings`: Scheduled and advanced booking information

## API Routes

The application exposes various API endpoints for frontend interaction and external service integration:

### Authentication
- `/api/auth/login`: User authentication
- `/api/auth/logout`: Session termination
- `/api/auth/refresh`: Token renewal

### Driver Management
- `/api/drivers`: CRUD operations for driver accounts
- `/api/drivers/[id]/status`: Update driver status
- `/api/drivers/[id]/documents`: Manage driver documentation
- `/api/drivers/[id]/earnings`: Driver earnings data
- `/api/driver-payouts`: Process driver payments

### Ride Management
- `/api/rides`: Ride listing and filtering
- `/api/rides/[id]`: Single ride details
- `/api/rides/[id]/status`: Update ride status
- `/api/tracking`: Real-time ride and driver tracking

### Booking System
- `/api/bookings`: Manage ride requests
- `/api/bookings/token`: Scheduled ride booking
- `/api/bookings/cancel`: Booking cancellation

### Zone & Pricing
- `/api/zones`: Zone management
- `/api/pricing`: Fare calculation and pricing rules
- `/api/pricing/surge`: Dynamic pricing configuration

### Notifications
- `/api/notifications`: System notifications
- `/api/notifications/broadcast`: Bulk notification sending
- `/api/push-notifications`: Mobile push notification services

### Analytics & Reports
- `/api/analytics/dashboard`: Summary statistics
- `/api/analytics/drivers`: Driver performance metrics
- `/api/analytics/revenue`: Financial reporting
- `/api/analytics/rides`: Ride statistics

### Integration with Mobile Apps
The admin panel communicates with rider and driver mobile applications through:
- RESTful API endpoints for data exchange
- Supabase Realtime for live updates
- Push notification services for alerts

## Environment Variables

The application requires the following environment variables:

```
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_JWT_SECRET=your-supabase-jwt-secret

# Application URLs
NEXT_PUBLIC_ADMIN_URL=https://admin.lyftindia.in
NEXT_PUBLIC_RIDER_APP_URL=https://rider.lyftindia.in
NEXT_PUBLIC_DRIVER_APP_URL=https://driver.lyftindia.in

# API Keys for External Services
NEXT_PUBLIC_MAPS_API_KEY=your-maps-api-key
NEXT_PUBLIC_PUSH_NOTIFICATION_KEY=your-push-notification-key

# Other Configuration
NEXT_PUBLIC_APPLICATION_MODE=production
DATABASE_URL=your-database-connection-string
```

## Technologies Used

### Frontend
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS framework
- **React-Hook-Form**: Form validation
- **Leaflet**: Interactive maps
- **Chart.js**: Data visualization
- **SWR**: Data fetching and caching

### Backend
- **Next.js API Routes**: Serverless API endpoints
- **Supabase**: Backend-as-a-Service platform
- **PostgreSQL**: Relational database
- **Row-Level Security**: Data access control

### Development & Deployment
- **Vercel**: Hosting and deployment
- **TypeScript**: Static type checking
- **ESLint**: Code quality
- **Node.js 18+**: JavaScript runtime

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Supabase account and project

### Installation
1. Clone the repository:
   ```
   git clone https://github.com/yourusername/lyftweb-adminpannel.git
   cd lyftweb-adminpannel
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env.local` file in the root directory with your environment variables (see template in `env.production.template`).

4. Set up the database:
   - Run the initialization script from `src/sql/init_db.sql` in your Supabase SQL Editor
   - Run additional migration scripts as needed from the `src/sql/` directory

5. Start the development server:
   ```
   npm run dev
   ```

6. Initialize a super admin account:
   ```
   npm run init-super-admin
   ```

## Deployment

The application is configured for deployment on Vercel:

1. Set up required environment variables in Vercel project settings
2. Deploy using the Vercel CLI or GitHub integration:
   ```
   npm run deploy
   ```

For production deployment:
   ```
   npm run deploy:prod
   ```

## Contributing

Please follow the existing code style and patterns when making contributions. Refer to the extensive documentation available in the `docs/` directory for specific guidelines on different aspects of the admin panel.
