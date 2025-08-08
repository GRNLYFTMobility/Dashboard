'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/Card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/Tabs';
import { getBroadcastDeliveryStats } from '../../../services/broadcastNotificationService';
import { Bell, MessageSquare, Smartphone, Mail, Check, X, Clock, BarChart } from 'lucide-react';
import { NotificationChannel } from '../../../services/notificationService';

interface BroadcastStatsProps {
  broadcastId: string;
}

interface ChannelIconProps {
  channel: NotificationChannel;
  className?: string;
}

const ChannelIcon: React.FC<ChannelIconProps> = ({ channel, className = '' }) => {
  switch (channel) {
    case 'push':
      return <Bell className={className} />;
    case 'sms':
      return <MessageSquare className={className} />;
    case 'email':
      return <Mail className={className} />;
    default:
      return <Smartphone className={className} />;
  }
};

export default function BroadcastStats({ broadcastId }: BroadcastStatsProps) {
  const [stats, setStats] = useState<{
    totalDrivers: number;
    deliveredCount: number;
    readCount: number;
    failedCount: number;
    channelStats: Record<NotificationChannel, { delivered: number; read: number; failed: number }>;
  } | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NotificationChannel>('push');
  
  useEffect(() => {
    async function fetchStats() {
      try {
        setLoading(true);
        setError(null);
        
        const data = await getBroadcastDeliveryStats(broadcastId);
        setStats(data);
      } catch (err) {
        process.env.NODE_ENV !== "production" && console.error('Error fetching broadcast stats:', err);
        setError('Failed to load notification statistics');
      } finally {
        setLoading(false);
      }
    }
    
    if (broadcastId) {
      fetchStats();
      
      // Refresh every 30 seconds to see delivery updates
      const interval = setInterval(fetchStats, 30000);
      return () => clearInterval(interval);
    }
  }, [broadcastId]);
  
  if (!broadcastId) {
    return null;
  }
  
  if (loading && !stats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Notification Statistics</CardTitle>
          <CardDescription>Loading delivery statistics...</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Notification Statistics</CardTitle>
          <CardDescription className="text-red-500">{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  if (!stats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Notification Statistics</CardTitle>
          <CardDescription>No delivery statistics available</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  // Calculate percentages for each status
  const totalAttempts = stats.deliveredCount + stats.readCount + stats.failedCount;
  const deliveredPercent = totalAttempts > 0 ? Math.round((stats.deliveredCount / totalAttempts) * 100) : 0;
  const readPercent = totalAttempts > 0 ? Math.round((stats.readCount / totalAttempts) * 100) : 0;
  const failedPercent = totalAttempts > 0 ? Math.round((stats.failedCount / totalAttempts) * 100) : 0;
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart className="mr-2 h-5 w-5" />
          Notification Statistics
        </CardTitle>
        <CardDescription>
          Delivery statistics for {stats.totalDrivers} driver{stats.totalDrivers !== 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="flex flex-col items-center p-2 bg-green-50 rounded-md">
            <div className="flex items-center">
              <Check className="h-4 w-4 text-green-500 mr-1" />
              <span className="font-semibold">Delivered</span>
            </div>
            <div className="text-2xl font-bold">{stats.deliveredCount}</div>
            <div className="text-sm text-gray-500">{deliveredPercent}%</div>
          </div>
          <div className="flex flex-col items-center p-2 bg-blue-50 rounded-md">
            <div className="flex items-center">
              <Clock className="h-4 w-4 text-blue-500 mr-1" />
              <span className="font-semibold">Read</span>
            </div>
            <div className="text-2xl font-bold">{stats.readCount}</div>
            <div className="text-sm text-gray-500">{readPercent}%</div>
          </div>
          <div className="flex flex-col items-center p-2 bg-red-50 rounded-md">
            <div className="flex items-center">
              <X className="h-4 w-4 text-red-500 mr-1" />
              <span className="font-semibold">Failed</span>
            </div>
            <div className="text-2xl font-bold">{stats.failedCount}</div>
            <div className="text-sm text-gray-500">{failedPercent}%</div>
          </div>
        </div>
        
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as NotificationChannel)}>
          <TabsList className="grid grid-cols-3 mb-4">
            <TabsTrigger value="push" className="flex items-center">
              <Bell className="h-4 w-4 mr-2" />
              Push
            </TabsTrigger>
            <TabsTrigger value="sms" className="flex items-center">
              <MessageSquare className="h-4 w-4 mr-2" />
              SMS
            </TabsTrigger>
            <TabsTrigger value="email" className="flex items-center">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </TabsTrigger>
          </TabsList>
          
          {(Object.keys(stats.channelStats) as NotificationChannel[]).map((channel) => (
            <TabsContent key={channel} value={channel}>
              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col items-center p-2 border rounded-md">
                  <div className="text-sm font-semibold">Delivered</div>
                  <div className="text-xl font-bold">{stats.channelStats[channel].delivered}</div>
                </div>
                <div className="flex flex-col items-center p-2 border rounded-md">
                  <div className="text-sm font-semibold">Read</div>
                  <div className="text-xl font-bold">{stats.channelStats[channel].read}</div>
                </div>
                <div className="flex flex-col items-center p-2 border rounded-md">
                  <div className="text-sm font-semibold">Failed</div>
                  <div className="text-xl font-bold">{stats.channelStats[channel].failed}</div>
                </div>
              </div>
              
              <div className="mt-4 p-2 bg-gray-50 rounded-md">
                <div className="text-sm font-semibold mb-2">Channel Performance</div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  {/* Delivered segment */}
                  <div 
                    className="bg-green-500 h-2.5 rounded-l-full" 
                    style={{ 
                      width: `${stats.channelStats[channel].delivered / (stats.channelStats[channel].delivered + stats.channelStats[channel].read + stats.channelStats[channel].failed) * 100}%`,
                      display: 'inline-block'
                    }}
                  />
                  {/* Read segment */}
                  <div 
                    className="bg-blue-500 h-2.5" 
                    style={{ 
                      width: `${stats.channelStats[channel].read / (stats.channelStats[channel].delivered + stats.channelStats[channel].read + stats.channelStats[channel].failed) * 100}%`,
                      display: 'inline-block'
                    }}
                  />
                  {/* Failed segment */}
                  <div 
                    className="bg-red-500 h-2.5 rounded-r-full" 
                    style={{ 
                      width: `${stats.channelStats[channel].failed / (stats.channelStats[channel].delivered + stats.channelStats[channel].read + stats.channelStats[channel].failed) * 100}%`,
                      display: 'inline-block'
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-green-500">Delivered</span>
                  <span className="text-blue-500">Read</span>
                  <span className="text-red-500">Failed</span>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
} 