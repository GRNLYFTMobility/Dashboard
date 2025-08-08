'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { 
  Bell, Calendar, Clock, Target, RefreshCw, 
  CheckCircle, AlertTriangle, X, Send, Plus 
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/Card';
import { useToast } from '../../../components/ui/use-toast';
import { Badge } from '../../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/Tabs';
import { format } from 'date-fns';
import { ScheduledNotification } from '@/services/pushNotificationService';
import { NotificationChannelIcon } from './NotificationChannelIcon';
import ScheduleNotificationModal from './ScheduleNotificationModal';

export default function ScheduledNotifications() {
  const [notifications, setNotifications] = useState<ScheduledNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('upcoming');
  const [error, setError] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const { addToast: toast } = useToast();

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/notifications?status=scheduled');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch scheduled notifications');
      }

      const response2 = await fetch('/api/notifications?status=completed');
      const data2 = await response2.json();

      if (!response2.ok) {
        throw new Error(data2.error || 'Failed to fetch completed notifications');
      }

      setNotifications([...data.notifications, ...data2.notifications]);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setError((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const cancelNotification = async (id: string) => {
    try {
      if (!confirm('Are you sure you want to cancel this notification?')) {
        return;
      }

      const response = await fetch(`/api/notifications/scheduled/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel notification');
      }

      toast({
        title: 'Notification Cancelled',
        description: 'The scheduled notification has been cancelled',
        type: 'success',
      });

      fetchNotifications();
    } catch (error) {
      console.error('Error cancelling notification:', error);
      toast({
        title: 'Error',
        description: (error as Error).message,
        type: 'error',
      });
    }
  };

  const sendNow = async (id: string) => {
    try {
      if (!confirm('Are you sure you want to send this notification now?')) {
        return;
      }

      const response = await fetch(`/api/notifications/scheduled/${id}/send`, {
        method: 'POST',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send notification');
      }

      toast({
        title: 'Notification Sent',
        description: `Successfully sent to ${data.notified_count} recipients`,
        type: 'success',
      });

      fetchNotifications();
    } catch (error) {
      console.error('Error sending notification:', error);
      toast({
        title: 'Error',
        description: (error as Error).message,
        type: 'error',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Badge variant="outline" className="bg-blue-50 text-blue-600">Scheduled</Badge>;
      case 'sending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-600">Sending</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-50 text-green-600">Completed</Badge>;
      case 'failed':
        return <Badge variant="outline" className="bg-red-50 text-red-600">Failed</Badge>;
      case 'cancelled':
        return <Badge variant="outline" className="bg-gray-50 text-gray-600">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTargetString = (notification: ScheduledNotification) => {
    if (notification.target_type === 'all') {
      return 'All users';
    } else if (notification.target_type === 'segment' && notification.target_segment) {
      return `Segment: ${notification.target_segment.user_type} (${Object.keys(notification.target_segment.filter_criteria).length} filters)`;
    } else if (notification.target_type === 'specific' && notification.recipient_ids) {
      return `${notification.recipient_ids.length} specific ${notification.recipient_ids.length === 1 ? 'user' : 'users'}`;
    }
    return 'Unknown';
  };

  // Filter notifications based on active tab
  const filteredNotifications = notifications.filter(notification => {
    if (activeTab === 'upcoming') {
      return notification.status === 'scheduled';
    } else if (activeTab === 'sent') {
      return ['completed', 'sending'].includes(notification.status);
    } else if (activeTab === 'cancelled') {
      return ['cancelled', 'failed'].includes(notification.status);
    }
    return true;
  });

  const handleScheduleSuccess = () => {
    fetchNotifications();
    setShowScheduleModal(false);
    toast({
      title: 'Notification Scheduled',
      description: 'The notification has been scheduled successfully',
      type: 'success',
    });
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Scheduled Notifications</CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchNotifications}
              disabled={isLoading}
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => setShowScheduleModal(true)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Schedule
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-md">
              {error}
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="mb-4"
          >
            <TabsList className="grid grid-cols-3 w-full max-w-md">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="sent">Sent</TabsTrigger>
              <TabsTrigger value="cancelled">Cancelled/Failed</TabsTrigger>
            </TabsList>
          </Tabs>

          {isLoading ? (
            <div className="text-center py-8">
              <span className="animate-spin inline-block h-8 w-8 border-4 border-t-blue-600 border-r-transparent border-b-blue-600 border-l-transparent rounded-full"></span>
              <p className="mt-2 text-gray-500">Loading notifications...</p>
            </div>
          ) : (
            <>
              {filteredNotifications.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No notifications found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className="border rounded-lg p-4 hover:bg-gray-50 transition"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <NotificationChannelIcon channel={notification.channel} />
                            <h3 className="font-medium">{notification.title}</h3>
                            {getStatusBadge(notification.status)}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{notification.body}</p>
                          <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                            <div className="flex items-center">
                              <Calendar className="h-3 w-3 mr-1" />
                              {format(new Date(notification.scheduled_at), 'MMM d, yyyy')}
                            </div>
                            <div className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {format(new Date(notification.scheduled_at), 'h:mm a')}
                            </div>
                            <div className="flex items-center">
                              <Target className="h-3 w-3 mr-1" />
                              {getTargetString(notification)}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {notification.status === 'scheduled' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => sendNow(notification.id)}
                              >
                                <Send className="h-3 w-3 mr-1" />
                                Send Now
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => cancelNotification(notification.id)}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {showScheduleModal && (
        <ScheduleNotificationModal
          onClose={() => setShowScheduleModal(false)}
          onSuccess={handleScheduleSuccess}
        />
      )}
    </>
  );
} 
