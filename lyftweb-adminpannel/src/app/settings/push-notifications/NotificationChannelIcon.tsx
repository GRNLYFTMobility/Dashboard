import React from 'react';
import { Bell, MessageSquare, Mail } from 'lucide-react';
import { NotificationChannel } from '@/services/notificationService';

interface NotificationChannelIconProps {
  channel: NotificationChannel;
  className?: string;
}

export function NotificationChannelIcon({ channel, className = 'h-4 w-4' }: NotificationChannelIconProps) {
  switch (channel) {
    case 'push':
      return <Bell className={className} />;
    case 'sms':
      return <MessageSquare className={className} />;
    case 'email':
      return <Mail className={className} />;
    default:
      return <Bell className={className} />;
  }
} 
