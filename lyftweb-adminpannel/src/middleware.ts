import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';

// Define protected routes and required permissions
interface ProtectedRoute {
  path: string;
  resource: string;
  action: string;
  role?: string[];
}

// Define route protection rules
const protectedRoutes: ProtectedRoute[] = [
  // Dashboard access for all authenticated users
  { path: '/dashboard', resource: 'dashboard', action: 'view' },
  
  // Driver management
  { path: '/drivers', resource: 'drivers', action: 'view' },
  { path: '/drivers/create', resource: 'drivers', action: 'create' },
  { path: '/drivers/edit', resource: 'drivers', action: 'update' },
  
  // Rider management
  { path: '/riders', resource: 'riders', action: 'view' },
  { path: '/riders/create', resource: 'riders', action: 'create' },
  { path: '/riders/edit', resource: 'riders', action: 'update' },
  
  // Ride management
  { path: '/rides', resource: 'rides', action: 'view' },
  { path: '/rides/create', resource: 'rides', action: 'create' },
  { path: '/rides/edit', resource: 'rides', action: 'update' },
  
  // Zone management
  { path: '/zones', resource: 'zones', action: 'view' },
  { path: '/zones/create', resource: 'zones', action: 'create' },
  { path: '/zones/edit', resource: 'zones', action: 'update' },
  
  // Vehicle management
  { path: '/vehicles', resource: 'vehicles', action: 'view' },
  { path: '/vehicles/create', resource: 'vehicles', action: 'create' },
  { path: '/vehicles/edit', resource: 'vehicles', action: 'update' },
  
  // Settings pages - restricted to admin and super_admin
  { path: '/settings', resource: 'settings', action: 'view', role: ['admin', 'super_admin'] },
  { path: '/settings/user-roles', resource: 'users', action: 'assign', role: ['super_admin'] },
  { path: '/settings/permissions', resource: 'permissions', action: 'manage', role: ['super_admin'] },
];

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = createMiddlewareClient({ req: request, res: response });
  
  // Refresh the session if it exists
  const { data: { session } } = await supabase.auth.getSession();
  
  // Get the pathname from the URL
  const pathname = request.nextUrl.pathname;
  
  // Always allow access to static assets, login, and API routes
  if (
    pathname.startsWith('/_next') || 
    pathname.startsWith('/api') || 
    pathname === '/login' ||
    pathname === '/' ||
    pathname.match(/\.(ico|png|jpg|jpeg|svg|css|js)$/)
  ) {
    return response;
  }
  
  // Handle authentication for protected routes
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route.path)
  );
  
  // If trying to access a protected route without a session, redirect to login
  if (isProtectedRoute && !session) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(redirectUrl);
  }
  
  // If logged in, check route-specific permissions
  if (session) {
    // Redirect from login to dashboard if already logged in
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    
    // Get the matching protected route definition
    const matchedRoute = protectedRoutes.find(route => 
      pathname.startsWith(route.path)
    );
    
    if (matchedRoute) {
      // Get user role from session
      const { data: userData, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', session.user.id)
        .single();
      
      if (error || !userData) {
        // If can't get user data, redirect to login
        const redirectUrl = new URL('/login', request.url);
        return NextResponse.redirect(redirectUrl);
      }
      
      const userRole = userData.role;
      
      // Special case: if the route requires specific roles
      if (matchedRoute.role && !matchedRoute.role.includes(userRole)) {
        // Redirect to dashboard with access denied
        return NextResponse.redirect(new URL('/dashboard?error=access_denied', request.url));
      }
      
      // Check if the user has the required permission
      // Super admin and admin have all permissions by default
      if (userRole !== 'super_admin' && userRole !== 'admin') {
        const { data: permissions, error: permErr } = await supabase
          .from('role_permissions')
          .select('*')
          .eq('role', userRole)
          .or(`resource.eq.${matchedRoute.resource},resource.eq.*`)
          .or(`action.eq.${matchedRoute.action},action.eq.*`);
        
        // If error or no matching permissions, redirect to dashboard
        if (permErr || !permissions || permissions.length === 0) {
          return NextResponse.redirect(new URL('/dashboard?error=access_denied', request.url));
        }
        
        // Check if there's a matching permission
        const hasPermission = permissions.some(p => 
          (p.resource === '*' || p.resource === matchedRoute.resource) && 
          (p.action === '*' || p.action === matchedRoute.action)
        );
        
        if (!hasPermission) {
          return NextResponse.redirect(new URL('/dashboard?error=access_denied', request.url));
        }
      }
    }
  }
  
  return response;
}

export const config = {
  // Specify which paths this middleware should run on
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)',
  ],
}; 
