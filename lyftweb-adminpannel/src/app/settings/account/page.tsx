'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { UserCircle, Key, Eye, EyeOff } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function AccountSettingsPage() {
  const { user, role } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    email: '',
  });
  
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.user_metadata?.full_name || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Update the user's profile in the database
      const { error } = await supabase
        .from('users')
        .update({ full_name: profileForm.full_name })
        .eq('email', user.email);
      
      if (error) throw error;
      
      setSuccess('Profile updated successfully');
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error updating profile:', error);
        }
      setError('Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    
    // Validation
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setError('New passwords do not match');
      setIsLoading(false);
      return;
    }
    
    if (passwordForm.new_password.length < 6) {
      setError('Password must be at least 6 characters long');
      setIsLoading(false);
      return;
    }
    
    try {
      // First verify the current password
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email || '',
        password: passwordForm.current_password,
      });
      
      if (signInError) {
        throw new Error('Current password is incorrect');
      }
      
      // Update the password
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.new_password,
      });
      
      if (error) throw error;
      
      setSuccess('Password updated successfully');
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (error: any) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error updating password:', error);
        }
      setError(error.message || 'Failed to update password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <PageHeader
        title="Account Settings"
        description="Update your profile and security settings"
        icon={<UserCircle size={28} />}
      />
      
      {error && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-md">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-6 p-4 bg-green-50 text-green-600 rounded-md">
          {success}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Information */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-medium border-b pb-3 mb-4 flex items-center">
              <UserCircle className="mr-2" size={20} />
              Profile Information
            </h2>
            
            <form onSubmit={updateProfile} className="space-y-4">
              <Input
                label="Full Name"
                id="full_name"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({...profileForm, full_name: e.target.value})}
                placeholder="Enter your full name"
              />
              
              <Input
                label="Email Address"
                id="email"
                type="email"
                value={profileForm.email}
                disabled
                className="bg-gray-50"
              />
              
              <Input
                label="Role"
                id="role"
                value={role || ''}
                disabled
                className="bg-gray-50"
              />
              
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  isLoading={isLoading}
                >
                  Update Profile
                </Button>
              </div>
            </form>
          </div>
        </div>
        
        {/* Change Password */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-medium border-b pb-3 mb-4 flex items-center">
              <Key className="mr-2" size={20} />
              Change Password
            </h2>
            
            <form onSubmit={updatePassword} className="space-y-4">
              <div className="relative">
                <Input
                  label="Current Password"
                  id="current_password"
                  type={showPassword ? "text" : "password"}
                  value={passwordForm.current_password}
                  onChange={(e) => setPasswordForm({...passwordForm, current_password: e.target.value})}
                  placeholder="Enter your current password"
                  required
                />
                <button 
                  type="button"
                  className="absolute right-3 top-9 text-gray-500"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              
              <Input
                label="New Password"
                id="new_password"
                type="password"
                value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                placeholder="Enter new password"
                required
              />
              
              <Input
                label="Confirm New Password"
                id="confirm_password"
                type="password"
                value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                placeholder="Confirm new password"
                required
              />
              
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  isLoading={isLoading}
                >
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
} 
