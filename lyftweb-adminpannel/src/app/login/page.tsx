'use client';

import React, { useEffect, Suspense } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginContent() {
  const { signIn, isLoading, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = React.useState<string | null>(null);
  const from = searchParams.get('from') || '/dashboard';
  
  // If the user is already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setError(null);
    try {
      const result = await signIn(data.email, data.password);
      if (result.error) {
        setError(result.error.message || 'Invalid credentials');
      } else {
        router.push(from);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      if (process.env.NODE_ENV !== "production") {
        console.error(err);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50 p-4">
      <div className="w-full max-w-md p-8 space-y-8 bg-white border border-gray-200 rounded-lg shadow-lg">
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
          <h1 className="text-2xl font-bold text-primary-500">LYFT India Admin</h1>
          <p className="text-sm text-gray-600">Sign in to your account</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Input
            label="Email Address"
            {...register('email')}
            error={errors.email?.message}
            placeholder="admin@lyftindia.com"
            autoComplete="email"
            required
          />
          <Input
            label="Password"
            type="password"
            {...register('password')}
            error={errors.password?.message}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                Remember me
              </label>
            </div>

            <div className="text-sm">
              <a href="#" className="font-medium text-primary-500 hover:text-primary-600">
                Forgot password?
              </a>
            </div>
          </div>

          <Button type="submit" isLoading={isLoading} className="w-full">
            Sign in
          </Button>

          <div className="text-center mt-4">
            <span className="text-sm text-gray-600">
              Need help? Contact{' '}
              <a href="mailto:support@lyftindia.com" className="text-primary-500">
                support@lyftindia.com
              </a>
            </span>
          </div>
        </form>
      </div>
      <div className="mt-8 text-center">
        <p className="text-sm text-gray-600">
          &copy; {new Date().getFullYear()} LYFT India. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
} 
