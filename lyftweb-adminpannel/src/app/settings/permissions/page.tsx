'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Trash, Plus, Save, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';

// Define types
interface Role {
  id: string;
  name: string;
  description: string | null;
  is_system_role: boolean;
  created_at: string;
  updated_at: string;
}

interface Permission {
  id: string;
  role: string;
  resource: string;
  action: string;
  created_at: string;
}

const PermissionsPage = () => {
  const router = useRouter();
  const { role } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // New permission form state
  const [showAddPermissionModal, setShowAddPermissionModal] = useState(false);
  const [newPermission, setNewPermission] = useState({
    role: '',
    resource: '',
    action: '',
  });
  
  // New role form state
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
  });
  
  // Resources and actions for permissions
  const resources = [
    'drivers',
    'riders',
    'rides',
    'vehicles',
    'zones',
    'payments',
    'reports',
    'notifications',
    'promos',
    'settings',
    'users',
  ];
  
  const actions = [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'reject',
    'assign',
    'unassign',
    'export',
    'import',
  ];
  
  // Check if user has permission to access this page
  useEffect(() => {
    if (role !== 'super_admin') {
      router.push('/dashboard');
    }
  }, [role, router]);
  
  // Fetch roles and permissions
  useEffect(() => {
    const fetchData = async () => {
      if (role !== 'super_admin') return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch roles
        const rolesResponse = await fetch('/api/roles');
        if (!rolesResponse.ok) {
          throw new Error('Failed to fetch roles');
        }
        const rolesData = await rolesResponse.json();
        setRoles(rolesData.roles || []);
        
        // Fetch permissions
        const permissionsResponse = await fetch('/api/permissions');
        if (!permissionsResponse.ok) {
          throw new Error('Failed to fetch permissions');
        }
        const permissionsData = await permissionsResponse.json();
        setPermissions(permissionsData.permissions || []);
      } catch (err) {
        setError('Error loading data: ' + (err as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [role]);
  
  // Add a new permission
  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    try {
      if (!newPermission.role || !newPermission.resource || !newPermission.action) {
        setError('All fields are required');
        return;
      }
      
      const response = await fetch('/api/permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newPermission),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add permission');
      }
      
      const data = await response.json();
      
      // Update the permissions list
      setPermissions([...permissions, data.permission]);
      
      // Reset form and close modal
      setNewPermission({
        role: '',
        resource: '',
        action: '',
      });
      setShowAddPermissionModal(false);
      setSuccess('Permission added successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };
  
  // Delete a permission
  const handleDeletePermission = async (id: string) => {
    if (!confirm('Are you sure you want to delete this permission?')) {
      return;
    }
    
    setError(null);
    setSuccess(null);
    
    try {
      const response = await fetch(`/api/permissions?id=${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete permission');
      }
      
      // Remove the permission from the list
      setPermissions(permissions.filter(p => p.id !== id));
      setSuccess('Permission deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };
  
  // Add a new role
  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    try {
      if (!newRole.name) {
        setError('Role name is required');
        return;
      }
      
      const response = await fetch('/api/roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newRole),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add role');
      }
      
      const data = await response.json();
      
      // Update the roles list
      setRoles([...roles, data.role]);
      
      // Reset form and close modal
      setNewRole({
        name: '',
        description: '',
      });
      setShowAddRoleModal(false);
      setSuccess('Role added successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };
  
  // Delete a role
  const handleDeleteRole = async (id: string) => {
    if (!confirm('Are you sure you want to delete this role?')) {
      return;
    }
    
    setError(null);
    setSuccess(null);
    
    try {
      const response = await fetch(`/api/roles?id=${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete role');
      }
      
      // Remove the role from the list
      setRoles(roles.filter(r => r.id !== id));
      setSuccess('Role deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };
  
  // Format role label with appropriate style
  const getRoleBadgeClass = (roleName: string) => {
    switch (roleName) {
      case 'super_admin':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      case 'operator':
        return 'bg-green-100 text-green-800';
      case 'dispatcher':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  if (role !== 'super_admin') {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500" />
          <h2 className="mt-4 text-2xl font-bold">Access Denied</h2>
          <p className="mt-2 text-gray-600">
            You do not have permission to access this page.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-8">Permissions Management</h1>
      
      {/* Success and Error Messages */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Roles Management */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium">Roles</h2>
            <button
              onClick={() => setShowAddRoleModal(true)}
              className="px-3 py-1 bg-blue-600 text-white rounded flex items-center text-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Role
            </button>
          </div>
          
          <div className="p-6">
            {isLoading ? (
              <div className="text-center py-4">Loading roles...</div>
            ) : roles.length === 0 ? (
              <div className="text-center py-4 text-gray-500">No roles found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {roles.map((role) => (
                      <tr key={role.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeClass(role.name)}`}>
                            {role.name}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {role.description || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => handleDeleteRole(role.id)}
                            disabled={role.is_system_role}
                            className={`text-red-600 hover:text-red-900 ${role.is_system_role ? 'opacity-30 cursor-not-allowed' : ''}`}
                            title={role.is_system_role ? 'System roles cannot be deleted' : 'Delete role'}
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        
        {/* Permissions Management */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium">Permissions</h2>
            <button
              onClick={() => setShowAddPermissionModal(true)}
              className="px-3 py-1 bg-blue-600 text-white rounded flex items-center text-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Permission
            </button>
          </div>
          
          <div className="p-6">
            {isLoading ? (
              <div className="text-center py-4">Loading permissions...</div>
            ) : permissions.length === 0 ? (
              <div className="text-center py-4 text-gray-500">No permissions found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Resource
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Delete
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {permissions.map((permission) => (
                      <tr key={permission.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeClass(permission.role)}`}>
                            {permission.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {permission.resource === '*' ? 'All Resources' : permission.resource}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {permission.action === '*' ? 'All Actions' : permission.action}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => handleDeletePermission(permission.id)}
                            disabled={permission.role === 'super_admin' && permission.resource === '*' && permission.action === '*'}
                            className={`text-red-600 hover:text-red-900 ${
                              permission.role === 'super_admin' && permission.resource === '*' && permission.action === '*'
                                ? 'opacity-30 cursor-not-allowed'
                                : ''
                            }`}
                            title={(permission.role === 'super_admin' && permission.resource === '*' && permission.action === '*') 
                                  ? 'Cannot delete super admin wildcard permission' : 'Delete permission'}
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Add Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-xl font-semibold mb-4">Add New Role</h2>
            
            <form onSubmit={handleAddRole}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role Name
                </label>
                <input
                  type="text"
                  value={newRole.name}
                  onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  placeholder="Enter role name"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  placeholder="Enter role description"
                />
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddRoleModal(false)}
                  className="px-4 py-2 border text-gray-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md flex items-center"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Add Permission Modal */}
      {showAddPermissionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-xl font-semibold mb-4">Add New Permission</h2>
            
            <form onSubmit={handleAddPermission}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  value={newPermission.role}
                  onChange={(e) => setNewPermission({ ...newPermission, role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  <option value="">Select a role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.name}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Resource
                </label>
                <select
                  value={newPermission.resource}
                  onChange={(e) => setNewPermission({ ...newPermission, resource: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  <option value="">Select a resource</option>
                  <option value="*">All Resources</option>
                  {resources.map((resource) => (
                    <option key={resource} value={resource}>
                      {resource}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Action
                </label>
                <select
                  value={newPermission.action}
                  onChange={(e) => setNewPermission({ ...newPermission, action: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  <option value="">Select an action</option>
                  <option value="*">All Actions</option>
                  {actions.map((action) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddPermissionModal(false)}
                  className="px-4 py-2 border text-gray-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md flex items-center"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PermissionsPage; 
