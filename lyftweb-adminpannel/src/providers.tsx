'use client';

import { AuthProvider } from './hooks/useAuth';
import { PermissionsProvider } from './hooks/usePermissions';
import { ToastProvider } from './components/Toast';
import { CityProvider } from './contexts/CityContext';
import { ReactNode } from 'react';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <PermissionsProvider>
        <CityProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </CityProvider>
      </PermissionsProvider>
    </AuthProvider>
  );
} 
