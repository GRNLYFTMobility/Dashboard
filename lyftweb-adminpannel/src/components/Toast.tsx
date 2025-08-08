'use client';

import React, { createContext, useContext, useState } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '../lib/utils';

// Toast types
export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  type?: ToastType;
  duration?: number;
}

// Toast context
interface ToastContextProps {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2, 9);
    
    setToasts((prevToasts) => [
      ...prevToasts,
      { id, duration: 5000, type: 'info', ...toast },
    ]);

    if (toast.duration !== Infinity) {
      const duration = toast.duration || 5000;
      
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  };

  const removeToast = (id: string) => {
    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  
  return context;
}

// Toast UI components
function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-full max-w-md">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'p-4 rounded-lg shadow-md flex items-start gap-3 border animate-in slide-in-from-right-full',
            {
              'bg-green-50 text-green-900 border-green-200': toast.type === 'success',
              'bg-red-50 text-red-900 border-red-200': toast.type === 'error',
              'bg-blue-50 text-blue-900 border-blue-200': toast.type === 'info',
            }
          )}
          role="alert"
        >
          {toast.type === 'success' && <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />}
          {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />}
          {toast.type === 'info' && <Info className="h-5 w-5 text-blue-500 mt-0.5" />}
          
          <div className="flex-1">
            <h3 className="font-medium">{toast.title}</h3>
            {toast.description && <p className="text-sm mt-1">{toast.description}</p>}
          </div>
          
          <button
            onClick={() => removeToast(toast.id)}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close toast"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
} 
