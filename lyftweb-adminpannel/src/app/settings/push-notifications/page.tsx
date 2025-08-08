'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Bell, Plus, X, Trash, AlertTriangle, Send, Smartphone, CheckCircle, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { useToast } from '../../../components/ui/use-toast';
import { usePermissions } from '@/hooks/usePermissions';
import { Textarea } from '@/components/Textarea';
import { PushToken, sendPushNotification } from '@/services/notificationService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/Tabs';
import ScheduledNotifications from './ScheduledNotifications';

export default function PushNotificationsPage() {
  const { role, isAdmin } = useAuth();
  const { hasPermission } = usePermissions();
  const [tokens, setTokens] = useState<PushToken[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);
  const [filteredUserType, setFilteredUserType] = useState<string>('all');
  const [filteredDeviceType, setFilteredDeviceType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [testNotification, setTestNotification] = useState({
    title: 'Test Notification',
    body: 'This is a test notification from Lyft India admin panel.',
    userType: 'all' as 'all' | 'driver' | 'rider',
    deviceType: 'all' as 'all' | 'ios' | 'android' | 'web',
    recipients: [] as string[]
  });
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('tokens');
  const { addToast: toast } = useToast();

  useEffect(() => {
    if (!hasPermission('notifications', 'view')) {
      setError('You do not have permission to access this page');
      setIsLoading(false);
      return;
    }
    
    fetchTokens();
  }, [hasPermission]);

  const fetchTokens = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('push_tokens')
        .select(`
          id, 
          user_id, 
          user_type, 
          token, 
          device_type, 
          created_at, 
          updated_at
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTokens(data || []);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching push tokens:', error);
        }
      setError('Failed to load push tokens');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteToken = async (id: string) => {
    if (!hasPermission('notifications', 'delete')) {
      toast({
        title: 'Permission Denied',
        description: 'You do not have permission to delete push tokens',
        type: 'error'
      });
      return;
    }

    if (!confirm('Are you sure you want to delete this push token?')) {
      return;
    }
    
    try {
      const { error } = await supabase
        .from('push_tokens')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Push token deleted successfully',
        type: 'success'
      });
      fetchTokens();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error deleting push token:', error);
        }
      toast({
        title: 'Error',
        description: 'Failed to delete push token',
        type: 'error'
      });
    }
  };

  const sendTestNotification = async () => {
    if (!hasPermission('notifications', 'create')) {
      toast({
        title: 'Permission Denied',
        description: 'You do not have permission to send notifications',
        type: 'error'
      });
      return;
    }

    if (selectedTokens.length === 0) {
      toast({
        title: 'No Recipients',
        description: 'Please select at least one recipient',
        type: 'error'
      });
      return;
    }
    
    try {
      setIsSending(true);
      
      const success = await sendPushNotification(selectedTokens, {
        title: testNotification.title,
        body: testNotification.body,
        data: {
          type: 'test',
          sent_at: new Date().toISOString()
        }
      });
      
      if (success) {
        toast({
          title: 'Success',
          description: `Notification sent successfully to ${selectedTokens.length} recipient(s)`,
          type: 'success'
        });
        setShowSendModal(false);
      } else {
        throw new Error('Failed to send notification');
      }
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error sending test notification:', error);
        }
      toast({
        title: 'Error',
        description: 'Failed to send notification',
        type: 'error'
      });
    } finally {
      setIsSending(false);
    }
  };

  const filteredTokens = tokens.filter(token => {
    let matchesSearch = true;
    let matchesUserType = true;
    let matchesDeviceType = true;
    
    if (searchTerm) {
      matchesSearch = 
        token.user_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        token.token.toLowerCase().includes(searchTerm.toLowerCase());
    }
    
    if (filteredUserType !== 'all') {
      matchesUserType = token.user_type === filteredUserType;
    }
    
    if (filteredDeviceType !== 'all') {
      matchesDeviceType = token.device_type === filteredDeviceType;
    }
    
    return matchesSearch && matchesUserType && matchesDeviceType;
  });

  const updateSelectedTokens = () => {
    let selectedTokens: string[] = [];
    
    const filtered = tokens.filter(token => {
      if (testNotification.userType !== 'all' && token.user_type !== testNotification.userType) {
        return false;
      }
      
      if (testNotification.deviceType !== 'all' && token.device_type !== testNotification.deviceType) {
        return false;
      }
      
      return true;
    });
    
    selectedTokens = filtered.map(t => t.token);
    setSelectedTokens(selectedTokens);
    
    toast({
      title: 'Recipients Updated',
      description: `${selectedTokens.length} recipient(s) selected`,
      type: 'info'
    });
  };

  if (!hasPermission('notifications', 'view')) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <PageHeader
          title="Access Denied"
          description="You do not have permission to access this page."
          icon={<AlertTriangle size={28} className="text-red-500" />}
        />
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <p className="text-red-500">This page requires notification management permissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <PageHeader
        title="Push Notifications"
        description="Manage device tokens and send push notifications"
        icon={<Bell size={28} />}
      />
      
      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-md">
          {error}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="tokens">Device Tokens</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Notifications</TabsTrigger>
        </TabsList>
        
        <TabsContent value="tokens" className="space-y-4">
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium">Device Tokens</h2>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={fetchTokens}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                  <Button onClick={() => setShowSendModal(true)}>
                    <Send className="h-4 w-4 mr-2" />
                    Send Test Notification
                  </Button>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <Input
                    placeholder="Search by user ID or token"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="w-full sm:w-40">
                  <Select
                    value={filteredUserType}
                    onChange={(e) => setFilteredUserType(e.target.value)}
                  >
                    <option value="all">All Users</option>
                    <option value="driver">Drivers</option>
                    <option value="rider">Riders</option>
                  </Select>
                </div>
                <div className="w-full sm:w-40">
                  <Select
                    value={filteredDeviceType}
                    onChange={(e) => setFilteredDeviceType(e.target.value)}
                  >
                    <option value="all">All Devices</option>
                    <option value="ios">iOS</option>
                    <option value="android">Android</option>
                    <option value="web">Web</option>
                  </Select>
                </div>
              </div>
              
              {isLoading ? (
                <div className="text-center py-8">
                  <span className="animate-spin inline-block h-8 w-8 border-4 border-t-blue-600 border-r-transparent border-b-blue-600 border-l-transparent rounded-full"></span>
                  <p className="mt-2 text-gray-500">Loading tokens...</p>
                </div>
              ) : (
                <>
                  {filteredTokens.length === 0 ? (
                    <div className="text-center py-8">
                      <Smartphone className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No tokens found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Device</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Token</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {filteredTokens.map((token) => (
                            <tr key={token.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{token.user_id}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs ${token.user_type === 'driver' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                                  {token.user_type}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs ${
                                  token.device_type === 'ios' ? 'bg-gray-100 text-gray-800' : 
                                  token.device_type === 'android' ? 'bg-green-100 text-green-800' : 
                                  'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {token.device_type}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate max-w-xs" title={token.token}>
                                {token.token.slice(0, 20)}...
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {new Date(token.created_at).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => deleteToken(token.id)}
                                  disabled={!hasPermission('notifications', 'delete')}
                                >
                                  <Trash className="h-4 w-4 text-red-500" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="scheduled">
          <ScheduledNotifications />
        </TabsContent>
      </Tabs>
      
      {showSendModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Send Test Notification</h3>
              <button onClick={() => setShowSendModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <Input 
                  value={testNotification.title} 
                  onChange={(e) => setTestNotification({...testNotification, title: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <Textarea 
                  value={testNotification.body} 
                  onChange={(e) => setTestNotification({...testNotification, body: e.target.value})}
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">User Type</label>
                  <Select
                    value={testNotification.userType}
                    onChange={(e) => setTestNotification({...testNotification, userType: e.target.value as 'all' | 'driver' | 'rider'})}
                  >
                    <option value="all">All Users</option>
                    <option value="driver">Drivers Only</option>
                    <option value="rider">Riders Only</option>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Device Type</label>
                  <Select
                    value={testNotification.deviceType}
                    onChange={(e) => setTestNotification({...testNotification, deviceType: e.target.value as 'all' | 'ios' | 'android' | 'web'})}
                  >
                    <option value="all">All Devices</option>
                    <option value="ios">iOS Only</option>
                    <option value="android">Android Only</option>
                    <option value="web">Web Only</option>
                  </Select>
                </div>
              </div>
              
              <div>
                <Button 
                  variant="outline" 
                  onClick={updateSelectedTokens}
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Preview Recipients ({selectedTokens.length})
                </Button>
              </div>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowSendModal(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={sendTestNotification}
                isLoading={isSending}
              >
                <Send className="h-4 w-4 mr-2" />
                Send Notification
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 
