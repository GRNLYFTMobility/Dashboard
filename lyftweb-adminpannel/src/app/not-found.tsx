'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/Button';

export default function NotFound() {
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
          <h1 className="text-6xl font-bold text-primary-500">404</h1>
          <h2 className="text-2xl font-bold text-gray-800 mt-4">Page Not Found</h2>
          
          <div className="mt-4 p-4 bg-primary-50 rounded-lg">
            <div className="flex justify-center mb-4">
              <MapPin size={40} className="text-primary-500" />
            </div>
            <p className="text-gray-600 mb-2">
              Oops! The destination you&apos;re looking for doesn&apos;t exist.
            </p>
            <p className="text-gray-500 text-sm">
              The page may have been moved, deleted, or never existed.
            </p>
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
          
          <Link href="/dashboard">
            <Button 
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
