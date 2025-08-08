# Production Deployment Checklist

This document outlines the steps to ensure the Lyft India Admin Panel is properly configured for production deployment.

## Environment Variables

Ensure the following environment variables are properly set in your production environment:

### Supabase Configuration
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key with admin access
- `SUPABASE_JWT_SECRET`: Your Supabase JWT secret for authentication

### Application URLs
- `NEXT_PUBLIC_ADMIN_URL`: The URL of the admin panel (e.g., https://admin.lyftindia.in)
- `NEXT_PUBLIC_RIDER_APP_URL`: The URL of the rider app (e.g., https://rider.lyftindia.in)
- `NEXT_PUBLIC_DRIVER_APP_URL`: The URL of the driver app (e.g., https://driver.lyftindia.in)

### Other Configuration
- `NEXT_PUBLIC_APPLICATION_MODE`: Set to "production"
- Set any other required API keys for external services

## CORS Configuration

The application has been configured to allow cross-origin requests from:
- Admin Panel domain (e.g., admin.lyftindia.in)
- Rider App domain
- Driver App domain

These settings are implemented at multiple levels:
1. Next.js configuration in `next.config.js`
2. CORS middleware for API routes in `src/app/api/cors-middleware.ts`
3. OPTIONS handlers in individual API route files

## Security Headers

Ensure the following security headers are properly configured:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

These are set in `next.config.js` and applied to all routes.

## Before Deployment Checklist

1. **Remove Development Code**:
   - Ensure all `console.log` statements are removed or conditionally excluded in production
   - Remove any mock data that should not be used in production
   - Remove any hardcoded localhost URLs

2. **Environment Variables**:
   - Verify all environment variables are set correctly for production
   - Ensure no sensitive keys or secrets are exposed in client-side code

3. **Database Configuration**:
   - Verify database connection strings are correct
   - Ensure proper indexes are created for performance
   - Verify all required tables and schemas are set up

4. **Authentication & Authorization**:
   - Ensure authentication flows work correctly
   - Verify role-based access control is properly enforced
   - Test user management functionality

5. **Performance Optimization**:
   - Run Next.js build and check for any warnings
   - Verify code splitting is working correctly
   - Test the application with production build (next build && next start)

## Deployment Steps

1. Update environment variables on your hosting platform (Vercel, AWS, etc.)
2. Build the application:
   ```bash
   npm run build
   ```
3. Verify the build completes successfully without warnings
4. Deploy the built application to your hosting environment
5. Verify the application is accessible at the production URL
6. Test critical functionalities in the production environment

## Post-Deployment Verification

After deployment, verify the following:
- Application loads correctly at the production URL
- Authentication and authorization are working properly
- APIs return expected responses with correct CORS headers
- Dashboard displays real-time data correctly
- No unexpected console errors appear in browser devtools

## Security Considerations

- Regularly rotate API keys and secrets
- Set up monitoring and alerting for unusual activity
- Implement rate limiting for sensitive endpoints
- Consider implementing additional security measures like:
  - Content Security Policy (CSP)
  - HTTP Strict Transport Security (HSTS)
  - Cookie security settings 