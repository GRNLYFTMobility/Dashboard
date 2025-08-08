'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { useRouter } from 'next/navigation';

type UserRole = 'admin' | 'super_admin' | 'operator' | 'dispatcher' | 'user';

type AuthContextType = {
  user: User | null;
  session: Session | null;
  role: UserRole | null;
  fullName: string | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{
    error: Error | null;
    data: Session | null;
  }>;
  signOut: () => Promise<void>;
  isAdmin: () => boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchUserSession = async () => {
      setIsLoading(true);
      
      // First check with our API route
      try {
        const response = await fetch('/api/auth');
        const data = await response.json();
        
        if (data.authenticated) {
          setUser(data.user);
          setRole(data.role as UserRole);
          setFullName(data.full_name);
          
          // Get session from Supabase directly as our API doesn't return the full session object
          const { data: { session } } = await supabase.auth.getSession();
          setSession(session);
        } else {
          setUser(null);
          setSession(null);
          setRole(null);
          setFullName(null);
        }
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching session:', error);
        }
        
        // Fallback to direct Supabase auth if API fails
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          if (process.env.NODE_ENV !== "production") {
            console.error(sessionError);
          }
          setIsLoading(false);
          return;
        }
        
        setSession(session);
        setUser(session?.user || null);
        
        if (session?.user) {
          // Try to fetch user role from database
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('role, full_name')
            .eq('email', session.user.email)
            .single();
          
          if (!userError && userData) {
            setRole(userData.role as UserRole);
            setFullName(userData.full_name);
          }
        }
      }
      
      setIsLoading(false);
    };

    fetchUserSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, session: Session | null) => {
        setSession(session);
        setUser(session?.user || null);
        
        if (session?.user) {
          // Fetch user role when auth state changes
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('role, full_name')
            .eq('email', session.user.email)
            .single();
          
          if (!userError && userData) {
            setRole(userData.role as UserRole);
            setFullName(userData.full_name);
          }
        } else {
          setRole(null);
          setFullName(null);
        }
      }
    );

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      // Use our API route for authentication
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setUser(data.user);
        setSession(data.session);
        setRole(data.role as UserRole);
        setFullName(data.full_name);
        setIsLoading(false);
        return { data: data.session, error: null };
      } else {
        setIsLoading(false);
        return { data: null, error: new Error(data.error) };
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Sign-in error:', error);
      }
      setIsLoading(false);
      
      // Fallback to direct Supabase auth
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (!authError && data?.session) {
        setSession(data.session);
        setUser(data.session.user);
        
        // Fetch user role
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('role, full_name')
          .eq('email', email)
          .single();
        
        if (!userError && userData) {
          setRole(userData.role as UserRole);
          setFullName(userData.full_name);
        }
        
        return { data: data.session, error: null };
      }
      
      return { data: null, error: authError || new Error('Failed to sign in') };
    }
  };

  const signOut = async () => {
    try {
      // Use our API route for sign out
      await fetch('/api/auth', {
        method: 'DELETE',
      });
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Sign-out API error:', error);
      }
      // Fallback to direct Supabase auth
      await supabase.auth.signOut();
    }
    
    setUser(null);
    setSession(null);
    setRole(null);
    setFullName(null);
    router.push('/login');
  };
  
  const isAdmin = () => {
    return role === 'admin' || role === 'super_admin';
  };

  const value = {
    user,
    session,
    role,
    fullName,
    isLoading,
    signIn,
    signOut,
    isAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useRequireAuth = (redirectTo = '/login') => {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!auth.isLoading && !auth.user) {
      router.push(redirectTo);
    }
  }, [auth.isLoading, auth.user, router, redirectTo]);

  return auth;
}; 
