'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Bell, Plus, X, Edit, Trash, MessageSquare, Mail, AlertTriangle } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { NotificationChannel, NotificationTemplate } from '@/services/notificationService';
import { Textarea } from '@/components/Textarea';

export default function NotificationTemplatesPage() {
  const { isAdmin } = useAuth();
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(null);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    subject: '',
    body: '',
    type: 'push' as NotificationChannel
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Template examples for different notification types
  const templateExamples = {
    push: {
      subject: 'New Ride Request',
      body: 'New ride request from {{pickup_address}} to {{dropoff_address}}. Distance: {{distance_km}} km.'
    },
    sms: {
      body: 'Lyft India: Your driver {{driver_name}} is on the way to pick you up in a {{vehicle_details}}. Call: {{driver_phone}}'
    },
    email: {
      subject: 'Your Ride Receipt',
      body: `<h1>Your Ride Receipt</h1>
<p>Thank you for riding with Lyft India!</p>
<p><strong>Pickup:</strong> {{pickup_address}}</p>
<p><strong>Dropoff:</strong> {{dropoff_address}}</p>
<p><strong>Amount:</strong> ₹{{amount}}</p>
<p><strong>Driver:</strong> {{driver_name}}</p>
<p>We hope you enjoyed your ride. Please rate your experience on the app.</p>`
    }
  };

  useEffect(() => {
    if (!isAdmin()) {
      setError('You do not have permission to access this page');
      setIsLoading(false);
      return;
    }
    
    fetchTemplates();
  }, [isAdmin]);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      
      // Check if templates table exists
      const { count, error: countError } = await supabase
        .from('notification_templates')
        .select('*', { count: 'exact', head: true });
        
      // If the table doesn't exist yet, create it and add default templates
      if (!count || count === 0) {
        await createDefaultTemplates();
        return;
      }
      
      const { data, error } = await supabase
        .from('notification_templates')
        .select('*')
        .order('type', { ascending: true })
        .order('name', { ascending: true });

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching notification templates:', error);
        }
      setError('Failed to load notification templates');
    } finally {
      setIsLoading(false);
    }
  };

  const createDefaultTemplates = async () => {
    try {
      // Create the default notification templates
      const defaultTemplates = [
        // Push notification templates
        {
          name: 'new_ride_request',
          subject: 'New Ride Request',
          body: 'New ride request from {{pickup_address}} to {{dropoff_address}}. Distance: {{distance_km}} km.',
          type: 'push'
        },
        {
          name: 'ride_assigned',
          subject: 'Ride Assigned',
          body: 'You have been assigned a ride. Pickup: {{pickup_address}}. Rider: {{rider_name}}.',
          type: 'push'
        },
        {
          name: 'driver_assigned',
          subject: 'Driver Assigned',
          body: '{{driver_name}} has been assigned to your ride. Vehicle: {{vehicle_details}}.',
          type: 'push'
        },
        {
          name: 'ride_started',
          subject: 'Ride Started',
          body: 'Your ride has started. Enjoy your journey!',
          type: 'push'
        },
        {
          name: 'ride_completed',
          subject: 'Ride Completed',
          body: 'Your ride has been completed. Thank you for using Lyft India.',
          type: 'push'
        },
        {
          name: 'ride_cancelled',
          subject: 'Ride Cancelled',
          body: 'Your ride has been cancelled.',
          type: 'push'
        },
        
        // SMS templates
        {
          name: 'new_ride_request',
          body: 'Lyft India: New ride request from {{pickup_address}} to {{dropoff_address}}. Open your app to accept.',
          type: 'sms'
        },
        {
          name: 'ride_assigned',
          body: 'Lyft India: You have been assigned a ride. Pickup: {{pickup_address}}. Rider: {{rider_name}} ({{rider_phone}}).',
          type: 'sms'
        },
        {
          name: 'driver_assigned',
          body: 'Lyft India: Your driver {{driver_name}} is on the way in a {{vehicle_details}}. Call: {{driver_phone}}',
          type: 'sms'
        },
        {
          name: 'ride_cancelled',
          body: 'Lyft India: Your ride has been cancelled.',
          type: 'sms'
        },
        
        // Email templates
        {
          name: 'driver_assigned',
          subject: 'Your Lyft India Ride - Driver Assigned',
          body: `<h1>Your Driver is on the Way</h1>
<p>Your driver {{driver_name}} is on the way to pick you up.</p>
<p><strong>Vehicle:</strong> {{vehicle_details}}</p>
<p><strong>Driver Phone:</strong> {{driver_phone}}</p>
<p><strong>Pickup Address:</strong> {{pickup_address}}</p>
<p><strong>Dropoff Address:</strong> {{dropoff_address}}</p>
<p>You can track your ride in real-time on the Lyft India app.</p>`,
          type: 'email'
        },
        {
          name: 'ride_completed',
          subject: 'Your Lyft India Ride Receipt',
          body: `<h1>Your Ride Receipt</h1>
<p>Thank you for riding with Lyft India!</p>
<p><strong>Pickup:</strong> {{pickup_address}}</p>
<p><strong>Dropoff:</strong> {{dropoff_address}}</p>
<p><strong>Amount:</strong> ₹{{amount}}</p>
<p><strong>Driver:</strong> {{driver_name}}</p>
<p>We hope you enjoyed your ride. Please rate your experience on the app.</p>`,
          type: 'email'
        }
      ];
      
      for (const template of defaultTemplates) {
        const { error } = await supabase.from('notification_templates').insert(template);
        if (process.env.NODE_ENV !== "production") {
          console.error('Error creating template:', error);
        }
      }
      
      await fetchTemplates();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error creating default templates:', error);
        }
      setError('Failed to create default notification templates');
    }
  };

  const addTemplate = async () => {
    try {
      setError(null);
      
      if (!newTemplate.name || !newTemplate.body || !newTemplate.type) {
        setError('Name, type, and body are required');
        return;
      }
      
      if (newTemplate.type === 'email' || newTemplate.type === 'push') {
        if (!newTemplate.subject) {
          setError(`Subject is required for ${newTemplate.type} templates`);
          return;
        }
      }
      
      const { error } = await supabase.from('notification_templates').insert({
        name: newTemplate.name,
        subject: newTemplate.subject,
        body: newTemplate.body,
        type: newTemplate.type
      });
      
      if (error) throw error;
      
      setSuccess('Template added successfully');
      setShowAddModal(false);
      fetchTemplates();
      
      // Reset form
      setNewTemplate({
        name: '',
        subject: '',
        body: '',
        type: 'push'
      });
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error adding template:', error);
        }
      setError('Failed to add template');
    }
  };

  const updateTemplate = async () => {
    try {
      setError(null);
      
      if (!selectedTemplate) return;
      
      if (!selectedTemplate.name || !selectedTemplate.body || !selectedTemplate.type) {
        setError('Name, type, and body are required');
        return;
      }
      
      if (selectedTemplate.type === 'email' || selectedTemplate.type === 'push') {
        if (!selectedTemplate.subject) {
          setError(`Subject is required for ${selectedTemplate.type} templates`);
          return;
        }
      }
      
      const updateData = {
        name: selectedTemplate.name,
        body: selectedTemplate.body,
        type: selectedTemplate.type,
        subject: selectedTemplate.subject
      };
      
      const { error } = await supabase
        .from('notification_templates')
        .update(updateData)
        .eq('id', selectedTemplate.id);
      
      if (error) throw error;
      
      setSuccess('Template updated successfully');
      setShowEditModal(false);
      fetchTemplates();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error updating template:', error);
        }
      setError('Failed to update template');
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) {
      return;
    }
    
    try {
      setError(null);
      
      const { error } = await supabase
        .from('notification_templates')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setSuccess('Template deleted successfully');
      fetchTemplates();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error deleting template:', error);
        }
      setError('Failed to delete template');
    }
  };

  const filteredTemplates = templates.filter(template => {
    let matchesSearch = true;
    let matchesType = true;
    
    if (searchTerm) {
      matchesSearch = 
        template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (template.subject && template.subject.toLowerCase().includes(searchTerm.toLowerCase())) ||
        template.body.toLowerCase().includes(searchTerm.toLowerCase());
    }
    
    if (typeFilter !== 'all') {
      matchesType = template.type === typeFilter;
    }
    
    return matchesSearch && matchesType;
  });

  const getTypeIcon = (type: NotificationChannel) => {
    switch (type) {
      case 'push':
        return <Bell size={16} className="text-blue-500" />;
      case 'sms':
        return <MessageSquare size={16} className="text-green-500" />;
      case 'email':
        return <Mail size={16} className="text-purple-500" />;
      default:
        return null;
    }
  };

  const loadTemplateExample = () => {
    const type = newTemplate.type as keyof typeof templateExamples;
    const example = templateExamples[type];
    
    setNewTemplate({
      ...newTemplate,
      subject: 'subject' in example ? example.subject : '',
      body: example.body
    });
  };

  if (!isAdmin()) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <PageHeader
          title="Access Denied"
          description="You do not have permission to access this page."
          icon={<AlertTriangle size={28} className="text-red-500" />}
        />
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <p className="text-red-500">This page is only accessible to Administrators.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <PageHeader
        title="Notification Templates"
        description="Manage push, SMS, and email notification templates"
        icon={<Bell size={28} />}
      />
      
      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-md">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-4 p-4 bg-green-50 text-green-600 rounded-md">
          {success}
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-medium">Notification Templates</h2>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Template
            </Button>
          </div>

          <div className="flex flex-wrap gap-4 mb-4">
            <div className="w-full md:w-1/2">
              <Input
                placeholder="Search templates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="search"
              />
            </div>
            <div className="w-full md:w-auto">
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="push">Push Notifications</option>
                <option value="sms">SMS</option>
                <option value="email">Email</option>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Subject
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Preview
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center">
                      Loading...
                    </td>
                  </tr>
                ) : filteredTemplates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center">
                      No templates found
                    </td>
                  </tr>
                ) : (
                  filteredTemplates.map((template) => (
                    <tr key={template.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getTypeIcon(template.type)}
                          <span className="ml-2 text-sm text-gray-900 capitalize">
                            {template.type}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {template.name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500">
                          {template.subject || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-500 line-clamp-1">
                          {template.body.length > 50 
                            ? template.body.substring(0, 50) + '...' 
                            : template.body}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => {
                            setSelectedTemplate(template);
                            setShowEditModal(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => deleteTemplate(template.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Template Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Add New Template</h3>
              <button onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
                  <Input 
                    value={newTemplate.name} 
                    onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                    placeholder="e.g., ride_assigned"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Use snake_case for template names (e.g., ride_assigned)
                  </p>
                </div>
                
                <div className="w-1/2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <Select
                    value={newTemplate.type}
                    onChange={(e) => setNewTemplate({...newTemplate, type: e.target.value as NotificationChannel})}
                  >
                    <option value="push">Push Notification</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                  </Select>
                </div>
              </div>
              
              {(newTemplate.type === 'push' || newTemplate.type === 'email') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <Input 
                    value={newTemplate.subject} 
                    onChange={(e) => setNewTemplate({...newTemplate, subject: e.target.value})}
                    placeholder="e.g., Your ride has been assigned"
                  />
                </div>
              )}
              
              <div>
                <div className="flex justify-between">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Template Body</label>
                  <button 
                    type="button" 
                    onClick={loadTemplateExample}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    Load Example
                  </button>
                </div>
                <Textarea 
                  value={newTemplate.body} 
                  onChange={(e) => setNewTemplate({...newTemplate, body: e.target.value})}
                  rows={6}
                  placeholder={`e.g., Your driver {{driver_name}} is on the way in a {{vehicle_details}}`}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Use double curly braces for dynamic content (e.g., {"{{variable_name}}"})
                </p>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button onClick={addTemplate}>
                  Add Template
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {showEditModal && selectedTemplate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Edit Template</h3>
              <button onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-1/2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
                  <Input 
                    value={selectedTemplate.name} 
                    onChange={(e) => setSelectedTemplate({...selectedTemplate, name: e.target.value})}
                    disabled
                  />
                </div>
                
                <div className="w-1/2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <Select
                    value={selectedTemplate.type}
                    onChange={(e) => setSelectedTemplate({...selectedTemplate, type: e.target.value as NotificationChannel})}
                    disabled
                  >
                    <option value="push">Push Notification</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                  </Select>
                </div>
              </div>
              
              {(selectedTemplate.type === 'push' || selectedTemplate.type === 'email') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <Input 
                    value={selectedTemplate.subject || ''} 
                    onChange={(e) => setSelectedTemplate({...selectedTemplate, subject: e.target.value})}
                    placeholder="e.g., Your ride has been assigned"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Template Body</label>
                <Textarea 
                  value={selectedTemplate.body} 
                  onChange={(e) => setSelectedTemplate({...selectedTemplate, body: e.target.value})}
                  rows={6}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Use double curly braces for dynamic content (e.g., {"{{variable_name}}"})
                </p>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button onClick={updateTemplate}>
                  Update Template
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 
