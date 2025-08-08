'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Unhandled error in root layout:', error);
  }, [error]);

  return (
    <html lang="en">
      <body>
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
              <h1 className="text-2xl font-bold text-red-600 mt-4">Critical Error</h1>
              
              <div className="mt-4 p-4 bg-red-50 rounded-lg">
                <div className="flex justify-center mb-4">
                  <AlertTriangle size={40} className="text-red-500" />
                </div>
                <p className="text-gray-600 mb-2">
                  We encountered a critical error in the application.
                </p>
                <p className="text-gray-500 text-sm mb-4">
                  Please try refreshing the page or contact support if the issue persists.
                </p>
                {process.env.NODE_ENV !== "production" && (
                  <div className="mt-4 p-3 bg-gray-100 rounded text-left">
                    <p className="text-xs font-mono text-gray-700 break-all">
                      {error.message}
                    </p>
                    <p className="text-xs font-mono text-gray-500 mt-2">
                      {error.stack}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={reset}
              className="flex items-center justify-center mx-auto px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </button>
          </div>
          
          <p className="text-gray-500 text-sm mt-6">
            &copy; {new Date().getFullYear()} LYFT India Admin Panel
          </p>
        </div>
      </body>
    </html>
  );
} 
