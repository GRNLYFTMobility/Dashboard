'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Settings, Users, Shield, Mail, Bell, Key, ToggleLeft, Activity, Tag } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import DashboardLayout from '../../layouts/DashboardLayout';

const SettingCard = ({ 
  title, 
  description, 
  icon: Icon, 
  href, 
  adminOnly = false 
}: { 
  title: string; 
  description: string; 
  icon: React.ElementType; 
  href: string; 
  adminOnly?: boolean;
}) => {
  const { isAdmin } = useAuth();
  if (adminOnly && !isAdmin()) return null;
  
  return (
    <Link 
      href={href}
      className="block p-6 bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 p-2 bg-gray-100 rounded-lg">
          <Icon size={20} />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
      </div>
    </Link>
  );
};

export default function SettingsPage() {
  const { role } = useAuth();
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Configure your Lyft India admin panel"
          icon={<Settings size={28} />}
        />
        
        <div className="mt-8 space-y-6">
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">User Management</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <SettingCard
                title="User Roles & Permissions"
                description="Manage admin users and their access levels"
                icon={Shield}
                href="/settings/user-roles"
                adminOnly={true}
              />
              <SettingCard
                title="Account Settings"
                description="Update your profile and password"
                icon={Users}
                href="/settings/account"
              />
              <SettingCard
                title="Two-Factor Authentication"
                description="Secure your account with 2FA"
                icon={Key}
                href="/settings/2fa"
              />
            </div>
          </div>
          
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">Notifications</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <SettingCard
                title="Email Templates"
                description="Configure email notifications and templates"
                icon={Mail}
                href="/settings/email-templates"
                adminOnly={true}
              />
              <SettingCard
                title="Push Notifications"
                description="Manage device tokens and send push notifications"
                icon={Bell}
                href="/settings/push-notifications"
                adminOnly={true}
              />
              <SettingCard
                title="SMS Templates"
                description="Configure SMS notification settings and templates"
                icon={Activity}
                href="/settings/sms-templates"
                adminOnly={true}
              />
              <SettingCard
                title="Notification Templates"
                description="Configure all notification templates"
                icon={Bell}
                href="/settings/notifications"
                adminOnly={true}
              />
            </div>
          </div>
          
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">System</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <SettingCard
                title="System Preferences"
                description="Configure general system settings"
                icon={ToggleLeft}
                href="/settings/preferences"
                adminOnly={true}
              />
              <SettingCard
                title="Promo Codes"
                description="Manage ride discount promo codes"
                icon={Tag}
                href="/settings/promo-codes"
                adminOnly={true}
              />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 
