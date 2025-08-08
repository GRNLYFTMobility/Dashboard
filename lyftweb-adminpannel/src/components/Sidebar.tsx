'use client';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Home, 
  Car, 
  Users, 
  MapPin, 
  Map, 
  Settings, 
  LogOut, 
  User, 
  ShieldCheck, 
  Bell,
  Tag,
  BarChart,
  FileText
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  resource: string;
  action: string;
  role?: string[];
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut, role } = useAuth();
  const { hasPermission } = usePermissions();
  
  // Define navigation items with required permissions
  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <Home className="w-5 h-5" />,
      resource: 'dashboard',
      action: 'view'
    },
    {
      label: 'Drivers',
      href: '/drivers',
      icon: <Car className="w-5 h-5" />,
      resource: 'drivers',
      action: 'view'
    },
    {
      label: 'Riders',
      href: '/riders',
      icon: <User className="w-5 h-5" />,
      resource: 'riders',
      action: 'view'
    },
    {
      label: 'Rides',
      href: '/rides',
      icon: <MapPin className="w-5 h-5" />,
      resource: 'rides',
      action: 'view'
    },
    {
      label: 'Zones',
      href: '/zones',
      icon: <Map className="w-5 h-5" />,
      resource: 'zones',
      action: 'view'
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: <Bell className="w-5 h-5" />,
      resource: 'notifications',
      action: 'view'
    },
    {
      label: 'Promotions',
      href: '/promotions',
      icon: <Tag className="w-5 h-5" />,
      resource: 'promos',
      action: 'view'
    },
    {
      label: 'Reports',
      href: '/reports',
      icon: <BarChart className="w-5 h-5" />,
      resource: 'reports',
      action: 'view'
    },
    {
      label: 'Documents',
      href: '/documents',
      icon: <FileText className="w-5 h-5" />,
      resource: 'documents',
      action: 'view'
    },
    {
      label: 'Settings',
      href: '/settings',
      icon: <Settings className="w-5 h-5" />,
      resource: 'settings',
      action: 'view',
      role: ['super_admin', 'admin']
    },
    {
      label: 'User Roles',
      href: '/settings/user-roles',
      icon: <Users className="w-5 h-5" />,
      resource: 'users',
      action: 'assign',
      role: ['super_admin']
    },
    {
      label: 'Permissions',
      href: '/settings/permissions',
      icon: <ShieldCheck className="w-5 h-5" />,
      resource: 'permissions',
      action: 'manage',
      role: ['super_admin']
    }
  ];
  
  // Filter nav items based on permissions
  const filteredNavItems = navItems.filter(item => {
    // Check role-specific access first
    if (item.role && !item.role.includes(role || '')) {
      return false;
    }
    
    // Check permission-based access
    return hasPermission(item.resource, item.action);
  });
  
  // Handle logout
  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };
  
  if (!user) {
    return null;
  }
  
  return (
    <div className="flex flex-col h-full bg-gray-800 text-white w-64 py-8 px-4">
      <div className="mb-10 px-4">
        <h1 className="text-xl font-bold">LYFT Admin Panel</h1>
      </div>
      
      <nav className="flex-1">
        <ul className="space-y-1">
          {filteredNavItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <li key={item.href}>
                <Link href={item.href}>
                  <div
                    className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    {item.icon}
                    <span className="ml-3">{item.label}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="mt-auto pt-8">
        <div className="px-4 py-2 text-sm text-gray-400 border-t border-gray-700">
          <div>Logged in as:</div>
          <div className="font-medium text-white">{user.email}</div>
          <div className="text-xs mt-1 bg-gray-700 inline-block px-2 py-1 rounded">
            {role || 'User'}
          </div>
        </div>
        
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-3 mt-2 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="ml-3">Log Out</span>
        </button>
      </div>
    </div>
  );
} 
