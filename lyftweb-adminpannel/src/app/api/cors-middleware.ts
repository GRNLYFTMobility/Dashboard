import { NextRequest, NextResponse } from 'next/server';

/**
 * Middleware to handle CORS for API routes
 * Allows access from admin panel, rider app and driver app domains
 */
export function corsMiddleware(
  handler: (req: NextRequest) => Promise<NextResponse> | NextResponse
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    // Define allowed origins
    const allowedOrigins = [
      // Admin panel domain
      process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in',
      // Rider app domain
      process.env.NEXT_PUBLIC_RIDER_APP_URL || 'https://rider.lyftindia.in',
      // Driver app domain
      process.env.NEXT_PUBLIC_DRIVER_APP_URL || 'https://driver.lyftindia.in',
      // Allow localhost for development
      ...(process.env.NODE_ENV === 'development' 
        ? ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'] 
        : [])
    ];
    
    // Get the request origin
    const origin = request.headers.get('origin') || '';
    
    // Create the base response
    const response = await handler(request);
    
    // Set CORS headers based on origin
    if (allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
    } else {
      // For non-allowed origins, default to the admin panel domain
      response.headers.set('Access-Control-Allow-Origin', process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in');
    }
    
    // Additional CORS headers
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-id');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    
    return response;
  };
}

/**
 * Handle OPTIONS requests for CORS preflight
 */
export function handleOptionsRequest(request: NextRequest): NextResponse {
  const origin = request.headers.get('origin') || '';
  
  // Define allowed origins
  const allowedOrigins = [
    // Admin panel domain
    process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in',
    // Rider app domain
    process.env.NEXT_PUBLIC_RIDER_APP_URL || 'https://rider.lyftindia.in',
    // Driver app domain
    process.env.NEXT_PUBLIC_DRIVER_APP_URL || 'https://driver.lyftindia.in',
    // Allow localhost for development
    ...(process.env.NODE_ENV === 'development' 
      ? ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'] 
      : [])
  ];
  
  // Create a new response
  const response = new NextResponse(null, { status: 204 });
  
  // Set CORS headers based on origin
  if (allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  } else {
    // For non-allowed origins, default to the admin panel domain
    response.headers.set('Access-Control-Allow-Origin', process.env.NEXT_PUBLIC_ADMIN_URL || 'https://admin.lyftindia.in');
  }
  
  // Additional CORS headers
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-id');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  
  return response;
} 
