'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './useAuth';

// Permission types
export interface Permission {
  id: string;
  role: string;
  resource: string;
  action: string;
  created_at: string;
}

interface PermissionsContextType {
  permissions: Permission[];
  loading: boolean;
  hasPermission: (resource: string, action: string) => boolean;
  checkMultiplePermissions: (checks: { resource: string, action: string }[]) => boolean;
  refreshPermissions: () => Promise<void>;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

// Provider component
export function PermissionsProvider({ children }: { children: ReactNode }) {
  const { role, user } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  // Function to fetch permissions from the server
  const fetchPermissions = async () => {
    if (!role || !user) {
      setPermissions([]);
      setLoading(false);
      return;
    }
    
    setLoading(true);
    
    try {
      // Fetch permissions for the user's role
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .eq('role', role);
      
      if (error) throw error;
      
      // Fetch wildcard permissions that apply to all roles
      const { data: wildcardData, error: wildcardError } = await supabase
        .from('role_permissions')
        .select('*')
        .eq('role', '*');
      
      if (wildcardError) throw wildcardError;
      
      // Combine permissions
      const allPermissions = [...(data || []), ...(wildcardData || [])];
      setPermissions(allPermissions);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching permissions:', error);
        }
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial load of permissions
  useEffect(() => {
    fetchPermissions();
  }, [role, user]);

  // Check if the user has permission for a specific action on a resource
  const hasPermission = (resource: string, action: string): boolean => {
    // Super admin has all permissions
    if (role === 'super_admin') {
      return true;
    }
    
    // Admin has all permissions by default, unless specifically restricted
    if (role === 'admin') {
      // Check if there's a specific restriction for admins
      const hasRestriction = permissions.some(
        p => p.role === 'admin' && 
             p.resource === resource && 
             p.action === 'restrict' && 
             ['*', action].includes(p.action)
      );
      
      if (hasRestriction) {
        return false;
      }
      
      return true;
    }
    
    // Check for wildcard permissions (resource = * or action = *)
    const hasWildcardPermission = permissions.some(
      p => (p.resource === '*' || p.resource === resource) && 
           (p.action === '*' || p.action === action)
    );
    
    // Check for specific permission
    const hasSpecificPermission = permissions.some(
      p => p.resource === resource && p.action === action
    );
    
    return hasWildcardPermission || hasSpecificPermission;
  };
  
  // Check if the user has ALL of the specified permissions
  const checkMultiplePermissions = (checks: { resource: string, action: string }[]): boolean => {
    // Super admin has all permissions
    if (role === 'super_admin') {
      return true;
    }
    
    // Check each permission
    return checks.every(check => hasPermission(check.resource, check.action));
  };
  
  // Expose a function to refresh permissions
  const refreshPermissions = async () => {
    await fetchPermissions();
  };

  // Context value
  const value = {
    permissions,
    loading,
    hasPermission,
    checkMultiplePermissions,
    refreshPermissions,
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

// Hook to use permissions
export function usePermissions() {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
} 
