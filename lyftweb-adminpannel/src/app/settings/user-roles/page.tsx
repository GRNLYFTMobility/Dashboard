'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Users, Plus, X, Edit, Trash, Shield, AlertTriangle } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import DashboardLayout from '../../../layouts/DashboardLayout';

type AdminUser = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
};

type UserPermission = {
  id: string;
  resource: string;
  action: string;
  role: string;
  created_at: string;
};

export default function UserRolesPage() {
  const { role } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [permissions, setPermissions] = useState<UserPermission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showAddPermissionModal, setShowAddPermissionModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [newUser, setNewUser] = useState({
    email: '',
    full_name: '',
    role: 'operator',
    password: '',
  });
  const [newPermission, setNewPermission] = useState({
    resource: '',
    action: '',
    role: 'operator',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Resources and actions for permissions
  const resources = ['drivers', 'riders', 'rides', 'vehicles', 'zones', 'payments', 'reports'];
  const actions = ['view', 'create', 'edit', 'delete', 'approve', 'reject'];

  useEffect(() => {
    if (role !== 'super_admin') {
      setError('You do not have permission to access this page');
      setIsLoading(false);
      return;
    }
    
    fetchUsers();
    fetchPermissions();
  }, [role]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('role', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching users:', error);
        }
      setError('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPermissions = async () => {
    try {
      setIsLoading(true);
      
      // Check if permissions table exists
      const { data: tableExists } = await supabase
        .from('role_permissions')
        .select('count', { count: 'exact', head: true });
      
      // If the table doesn't exist yet, create it
      if (!tableExists) {
        await createPermissionsTable();
        return;
      }
      
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .order('role', { ascending: false })
        .order('resource', { ascending: true });

      if (error) throw error;
      setPermissions(data || []);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching permissions:', error);
        }
      setError('Failed to load permissions');
    } finally {
      setIsLoading(false);
    }
  };

  const createPermissionsTable = async () => {
    try {
      // Create the role_permissions table if it doesn't exist
      await supabase.rpc('create_permissions_table');
      
      // Add default permissions
      const defaultPermissions = [
        { role: 'super_admin', resource: '*', action: '*' },
        { role: 'admin', resource: '*', action: '*' },
        { role: 'operator', resource: 'rides', action: 'view' },
        { role: 'operator', resource: 'rides', action: 'create' },
        { role: 'operator', resource: 'rides', action: 'edit' },
        { role: 'operator', resource: 'drivers', action: 'view' },
        { role: 'operator', resource: 'riders', action: 'view' },
        { role: 'dispatcher', resource: 'rides', action: 'view' },
        { role: 'dispatcher', resource: 'rides', action: 'create' },
        { role: 'dispatcher', resource: 'drivers', action: 'view' },
      ];
      
      for (const perm of defaultPermissions) {
        await supabase.from('role_permissions').insert(perm);
      }
      
      await fetchPermissions();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error creating permissions table:', error);
        }
      setError('Failed to initialize permissions system');
    }
  };

  const addUser = async () => {
    try {
      setError(null);
      setSuccess(null);
      
      if (!newUser.email || !newUser.password || !newUser.role) {
        setError('Email, password and role are required');
        return;
      }
      
      // First sign up the user in auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: newUser.email,
        password: newUser.password,
      });
      
      if (authError) throw authError;
      
      if (authData.user) {
        // Then add the user to the users table with role
        const { error: userError } = await supabase.from('users').insert({
          id: authData.user.id,
          email: newUser.email,
          full_name: newUser.full_name,
          role: newUser.role,
        });
        
        if (userError) throw userError;
        
        setSuccess('User added successfully');
        setShowAddUserModal(false);
        fetchUsers();
        
        // Reset form
        setNewUser({
          email: '',
          full_name: '',
          role: 'operator',
          password: '',
        });
      }
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error adding user:', error);
        }
      setError('Failed to add user');
    }
  };

  const updateUserRole = async () => {
    try {
      setError(null);
      setSuccess(null);
      
      if (!selectedUser) return;
      
      const { error } = await supabase
        .from('users')
        .update({ role: selectedUser.role })
        .eq('id', selectedUser.id);
      
      if (error) throw error;
      
      setSuccess('User role updated successfully');
      setShowEditUserModal(false);
      fetchUsers();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error updating user role:', error);
        }
      setError('Failed to update user role');
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    
    try {
      setError(null);
      
      // First remove from users table
      const { error: userError } = await supabase
        .from('users')
        .delete()
        .eq('id', id);
      
      if (userError) throw userError;
      
      // Then delete the auth user (this might require special admin privileges)
      // Note: This may require a server-side function or admin API
      
      setSuccess('User deleted successfully');
      fetchUsers();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error deleting user:', error);
        }
      setError('Failed to delete user');
    }
  };

  const addPermission = async () => {
    try {
      setError(null);
      
      if (!newPermission.resource || !newPermission.action || !newPermission.role) {
        setError('All fields are required');
        return;
      }
      
      const { error } = await supabase.from('role_permissions').insert({
        resource: newPermission.resource,
        action: newPermission.action,
        role: newPermission.role,
      });
      
      if (error) throw error;
      
      setSuccess('Permission added successfully');
      setShowAddPermissionModal(false);
      fetchPermissions();
      
      // Reset form
      setNewPermission({
        resource: '',
        action: '',
        role: 'operator',
      });
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error adding permission:', error);
        }
      setError('Failed to add permission');
    }
  };

  const deletePermission = async (id: string) => {
    if (!confirm('Are you sure you want to delete this permission?')) {
      return;
    }
    
    try {
      setError(null);
      
      const { error } = await supabase
        .from('role_permissions')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setSuccess('Permission deleted successfully');
      fetchPermissions();
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error deleting permission:', error);
        }
      setError('Failed to delete permission');
    }
  };

  const filteredUsers = users.filter(user => 
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.full_name && user.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (role !== 'super_admin') {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <PageHeader
          title="Access Denied"
          description="You do not have permission to access this page."
          icon={<AlertTriangle size={28} className="text-red-500" />}
        />
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <p className="text-red-500">This page is only accessible to Super Administrators.</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gray-50 p-6">
        <PageHeader
          title="User Roles & Permissions"
          description="Manage admin users and their access levels"
          icon={<Users size={28} />}
        />
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-md">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-100 text-green-600 rounded-md">
            {success}
          </div>
        )}
        
        {role !== 'super_admin' ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Shield className="mx-auto text-yellow-500 mb-4" size={48} />
              <h2 className="text-xl font-semibold text-gray-700">Access Restricted</h2>
              <p className="text-gray-500 mt-2">You need super admin privileges to manage user roles</p>
            </div>
          </div>
        ) : (
          <>
            {/* Users Management */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
              <div className="p-6">
                <div className="flex justify-between items-center border-b pb-3 mb-6">
                  <h2 className="text-lg font-medium text-gray-900 flex items-center">
                    <Users className="mr-2" size={20} />
                    Admin Users
                  </h2>
                  <Button onClick={() => setShowAddUserModal(true)}>
                    <Plus size={16} className="mr-1" />
                    Add User
                  </Button>
                </div>

                <div className="mb-4">
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    type="search"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Created At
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
                      ) : filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-4 text-center">
                            No users found
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => (
                          <tr key={user.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">
                                {user.full_name || 'N/A'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                user.role === 'super_admin' ? 'bg-purple-100 text-purple-800' :
                                user.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                                user.role === 'operator' ? 'bg-green-100 text-green-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {user.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(user.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button
                                onClick={() => {
                                  setSelectedUser(user);
                                  setShowEditUserModal(true);
                                }}
                                className="text-indigo-600 hover:text-indigo-900 mr-3"
                              >
                                <Edit size={16} />
                              </button>
                              <button
                                onClick={() => deleteUser(user.id)}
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

            {/* Role Permissions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
              <div className="p-6">
                <div className="flex justify-between items-center border-b pb-3 mb-6">
                  <h2 className="text-lg font-medium text-gray-900 flex items-center">
                    <Shield className="mr-2" size={20} />
                    Role Permissions
                  </h2>
                  <Button onClick={() => setShowAddPermissionModal(true)}>
                    <Plus size={16} className="mr-1" />
                    Add Permission
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Resource
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Action
                        </th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {isLoading ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-4 text-center">
                            Loading...
                          </td>
                        </tr>
                      ) : permissions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-4 text-center">
                            No permissions defined yet
                          </td>
                        </tr>
                      ) : (
                        permissions.map((permission) => (
                          <tr key={permission.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                permission.role === 'super_admin' ? 'bg-purple-100 text-purple-800' :
                                permission.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                                permission.role === 'operator' ? 'bg-green-100 text-green-800' :
                                permission.role === 'dispatcher' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {permission.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {permission.resource === '*' ? 'All Resources' : permission.resource}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {permission.action === '*' ? 'All Actions' : permission.action}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button
                                onClick={() => deletePermission(permission.id)}
                                className="text-red-600 hover:text-red-900"
                                disabled={permission.role === 'super_admin' && permission.resource === '*'}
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
          </>
        )}
      </div>

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Add New Admin User</h3>
              <button onClick={() => setShowAddUserModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <Input 
                  value={newUser.email} 
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  placeholder="Enter email address"
                  type="email"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <Input 
                  value={newUser.full_name} 
                  onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                  placeholder="Enter full name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <Input 
                  value={newUser.password} 
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  placeholder="Enter password"
                  type="password"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <Select
                  value={newUser.role}
                  onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                >
                  <option value="operator">Operator</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </Select>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </Button>
                <Button onClick={addUser}>
                  Add User
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Edit User Role</h3>
              <button onClick={() => setShowEditUserModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <Input 
                  value={selectedUser.email} 
                  disabled
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <Input 
                  value={selectedUser.full_name || ''} 
                  disabled
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <Select
                  value={selectedUser.role}
                  onChange={(e) => setSelectedUser({...selectedUser, role: e.target.value})}
                >
                  <option value="operator">Operator</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </Select>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowEditUserModal(false)}>
                  Cancel
                </Button>
                <Button onClick={updateUserRole}>
                  Update Role
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Permission Modal */}
      {showAddPermissionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Add New Permission</h3>
              <button onClick={() => setShowAddPermissionModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <Select
                  value={newPermission.role}
                  onChange={(e) => setNewPermission({...newPermission, role: e.target.value})}
                >
                  <option value="operator">Operator</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="admin">Admin</option>
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Resource</label>
                <Select
                  value={newPermission.resource}
                  onChange={(e) => setNewPermission({...newPermission, resource: e.target.value})}
                >
                  <option value="">Select a resource...</option>
                  <option value="*">All Resources</option>
                  {resources.map(resource => (
                    <option key={resource} value={resource}>{resource}</option>
                  ))}
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action</label>
                <Select
                  value={newPermission.action}
                  onChange={(e) => setNewPermission({...newPermission, action: e.target.value})}
                >
                  <option value="">Select an action...</option>
                  <option value="*">All Actions</option>
                  {actions.map(action => (
                    <option key={action} value={action}>{action}</option>
                  ))}
                </Select>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowAddPermissionModal(false)}>
                  Cancel
                </Button>
                <Button onClick={addPermission}>
                  Add Permission
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
