'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertTriangle, ArrowLeft, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/Button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Unhandled error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50 p-4">
      <div className="w-full max-w-md p-8 space-y-8 bg-white border border-gray-200 rounded-lg shadow-lg text-center">
        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="relative h-16 w-16">
            <Image
              src="/logo.png"
              alt="LYFT India Logo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-red-600 mt-4">Something went wrong!</h1>
          
          <div className="mt-4 p-4 bg-red-50 rounded-lg">
            <div className="flex justify-center mb-4">
              <AlertTriangle size={40} className="text-red-500" />
            </div>
            <p className="text-gray-600 mb-2">
              We encountered an unexpected error.
            </p>
            <p className="text-gray-500 text-sm">
              Our team has been notified and is working to fix the issue.
            </p>
            {process.env.NODE_ENV !== "production" && (
              <div className="mt-4 p-3 bg-gray-100 rounded text-left">
                <p className="text-xs font-mono text-gray-700 break-all">
                  {error.message}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-center mt-8">
          <Button 
            variant="outline" 
            className="flex items-center justify-center"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
          
          <Button 
            className="flex items-center justify-center"
            onClick={reset}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
          
          <Link href="/dashboard">
            <Button 
              variant="secondary"
              className="flex items-center justify-center"
            >
              <Home className="mr-2 h-4 w-4" />
              Dashboard
            </Button>
          </Link>
        </div>
      </div>
      
      <p className="text-gray-500 text-sm mt-6">
        &copy; {new Date().getFullYear()} LYFT India Admin Panel
      </p>
    </div>
  );
} 
