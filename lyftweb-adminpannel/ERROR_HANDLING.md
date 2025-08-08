# Error Handling in Lyft India Admin Panel

This document explains the error handling implementation in the Lyft India Admin Panel.

## Error Pages

### 404 - Not Found Page (`src/app/not-found.tsx`)

- Shown when a user attempts to access a page that does not exist
- Provides a clean interface with the ability to navigate back or to the dashboard
- Used by Next.js automatically when a non-existent route is accessed

### Component Error Boundary (`src/app/error.tsx`)

- Catches and displays runtime errors that occur within page components
- Prevents the entire application from crashing
- Provides error details in development mode
- Offers options to retry the action, go back, or navigate to dashboard
- Used automatically by Next.js when an error occurs within a route segment

### Global Error Boundary (`src/app/global-error.tsx`)

- Catches critical errors that happen at the root layout level
- Provides a fallback UI when the entire application encounters a critical error
- Shows technical details in development mode
- Offers a simple retry option

## Error Handling in API Routes

API routes handle errors by:

1. Using try/catch blocks to capture exceptions
2. Returning appropriate HTTP status codes (e.g., 400, 401, 403, 404, 500)
3. Providing detailed error messages in development mode
4. Logging errors to the console for debugging

Example pattern used in API routes:

```typescript
try {
  // API logic here
} catch (error) {
  process.env.NODE_ENV !== "production" && console.error('Error description:', error);
  return NextResponse.json(
    { error: 'User-friendly error message' },
    { status: 500 }
  );
}
```

## Vercel Configuration

The `vercel.json` file includes a route configuration to handle 404 errors in production:

```json
"routes": [
  { "src": "/((?!api/).*)/(.*)", "status": 404, "dest": "/404" }
]
```

This ensures that any undefined routes that would normally result in a generic Vercel 404 page will instead show our custom 404 page.

## Best Practices

1. **Always use try/catch blocks** in API routes and data fetching functions
2. **Provide user-friendly error messages** to the UI
3. **Log detailed error information** but only show it in development environment
4. **Use appropriate HTTP status codes** for different error types
5. **Handle errors close to their source** when possible
6. **Implement proper validation** to prevent errors before they occur

## Debugging Production Errors

When errors occur in production:

1. Check the Vercel deployment logs
2. Look for errors in the application monitoring system
3. Try to reproduce the error in the development environment
4. Review recent code changes that might have introduced the error 