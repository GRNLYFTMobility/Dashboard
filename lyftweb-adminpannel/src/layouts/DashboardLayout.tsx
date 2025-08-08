'use client';

import React, { useState, ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '../hooks/useAuth';
import { useCity } from '../contexts/CityContext';
import CitySelector from '../components/CitySelector';
import { 
  Home, 
  Car, 
  Users, 
  MapPin, 
  ChevronDown, 
  Menu, 
  LogOut,
  TrendingUp,
  Map,
  MessageSquare,
  Settings,
  Bike,
  Calendar,
  CreditCard,
  User,
  Truck,
  Tag,
  DollarSign,
  Bell,
  Search,
  X,
  Megaphone,
  Target,
  BarChart2,
  ThumbsUp
} from 'lucide-react';

interface NavItemProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  expanded: boolean;
}

const NavItem = ({ href, icon, label, active, expanded }: NavItemProps) => {
  return (
    <Link 
      href={href} 
      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${active 
        ? 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-md' 
        : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
    >
      <span className="flex-shrink-0">{icon}</span>
      {expanded && <span className="transition-opacity duration-200">{label}</span>}
    </Link>
  );
};

interface NavGroupProps {
  title: string;
  children: ReactNode;
  expanded: boolean;
}

const NavGroup = ({ title, children, expanded }: NavGroupProps) => {
  return (
    <div className="py-2">
      {expanded && (
        <div className="flex items-center px-4 mb-2">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{title}</span>
        </div>
      )}
      <div className="space-y-1">
        {children}
      </div>
    </div>
  );
};

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, signOut, isAdmin, isLoading } = useAuth();
  const { selectedCityId, setSelectedCityId } = useCity();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [notificationCount, setNotificationCount] = useState(3);
  
  // Get user's display name
  const fullName = user?.email?.split('@')[0] || '';
  
  // Handle responsive sidebar
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
        setIsMobile(true);
      } else {
        setSidebarOpen(true);
        setIsMobile(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Close sidebar on mobile when path changes
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [pathname, isMobile]);
  
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };
  
  // Header content
  const headerContent = (
    <header className="bg-white shadow-sm border-b z-10">
      <div className="flex justify-between items-center px-4 py-2">
        <div className="flex items-center space-x-2 w-full md:w-auto">
          {isMobile && (
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-md text-gray-500 hover:text-gray-600 hover:bg-gray-100"
            >
              <Menu size={20} />
            </button>
          )}
          
          <div className="relative w-full md:w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <Search size={16} className="text-gray-400" />
            </span>
            <input
              type="text"
              placeholder="Search..."
              className="pl-10 pr-4 py-2 w-full rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* City Selector */}
          <div className="hidden md:block">
            <CitySelector 
              value={selectedCityId}
              onChange={setSelectedCityId}
              className="w-40"
            />
          </div>
          
          {/* Notifications */}
          <button className="p-2 rounded-md text-gray-500 hover:text-gray-600 hover:bg-gray-100 relative">
            <Bell size={20} />
            {notificationCount > 0 && (
              <span className="absolute top-0 right-0 -mt-1 -mr-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {notificationCount}
              </span>
            )}
          </button>
          
          {/* User Menu */}
          <div className="relative group">
            <button className="flex items-center space-x-2 p-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100">
              <div className="rounded-full bg-gray-200 h-8 w-8 flex items-center justify-center overflow-hidden">
                <User size={16} className="text-gray-600" />
              </div>
              <span className="hidden md:inline font-medium">{fullName || 'User'}</span>
              <ChevronDown size={16} className="text-gray-500" />
            </button>
            
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 hidden group-hover:block">
              <Link href="/settings/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                Profile
              </Link>
              <Link href="/settings" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                Settings
              </Link>
              <button
                onClick={signOut}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
  
  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      {/* Overlay for mobile */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={toggleSidebar}
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } transition-all duration-300 bg-gray-800 text-white h-screen ${
          isMobile ? 'fixed left-0 top-0 z-30' : 'relative'
        } flex flex-col shadow-xl`}
      >
        <div className="px-4 py-5 flex items-center justify-between border-b border-gray-700">
          <div className="flex items-center">
            <div className="relative h-10 w-10 flex-shrink-0">
              <Image
                src="/logo.png"
                alt="LYFT India"
                fill
                className="object-contain"
              />
            </div>
            {sidebarOpen && (
              <span className="ml-3 text-xl font-bold text-white tracking-wide">LYFT<span className="text-primary-400">India</span></span>
            )}
          </div>
          <button 
            onClick={toggleSidebar}
            className="text-gray-400 hover:text-white transition-colors"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        
        <div className="flex-1 px-3 py-4 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600">
          <NavItem 
            href="/dashboard" 
            icon={<Home size={20} />} 
            label="Dashboard" 
            active={pathname === '/dashboard'} 
            expanded={sidebarOpen}
          />
          
          <NavGroup title="Transportation" expanded={sidebarOpen}>
            <NavItem 
              href="/rides" 
              icon={<Map size={20} />} 
              label="Rides" 
              active={pathname.startsWith('/rides')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/bookings" 
              icon={<Calendar size={20} />} 
              label="Bookings" 
              active={pathname.startsWith('/bookings')} 
              expanded={sidebarOpen}
            />
          </NavGroup>
          
          <NavGroup title="Finance" expanded={sidebarOpen}>
            <NavItem 
              href="/payments" 
              icon={<CreditCard size={20} />} 
              label="Payments" 
              active={pathname.startsWith('/payments')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/pricing" 
              icon={<DollarSign size={20} />} 
              label="Pricing" 
              active={pathname.startsWith('/pricing')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/settings/promo-codes" 
              icon={<Tag size={20} />} 
              label="Promo Codes" 
              active={pathname === '/settings/promo-codes'} 
              expanded={sidebarOpen}
            />
          </NavGroup>
          
          <NavGroup title="Users" expanded={sidebarOpen}>
            <NavItem 
              href="/customers" 
              icon={<User size={20} />} 
              label="Customers" 
              active={pathname.startsWith('/customers')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/drivers" 
              icon={<Car size={20} />} 
              label="Drivers" 
              active={pathname.startsWith('/drivers')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/riders" 
              icon={<Users size={20} />} 
              label="Riders" 
              active={pathname.startsWith('/riders')} 
              expanded={sidebarOpen}
            />
          </NavGroup>
          
          <NavGroup title="Fleet" expanded={sidebarOpen}>
            <NavItem 
              href="/vehicles" 
              icon={<Truck size={20} />} 
              label="Vehicles" 
              active={pathname.startsWith('/vehicles')} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/fleets" 
              icon={<Users size={20} />} 
              label="Fleets" 
              active={pathname.startsWith('/fleets')} 
              expanded={sidebarOpen}
            />
          </NavGroup>
          
          <NavGroup title="Geography" expanded={sidebarOpen}>
            <NavItem 
              href="/zones" 
              icon={<MapPin size={20} />} 
              label="Zones" 
              active={pathname.startsWith('/zones') && pathname !== '/zones/operational' && pathname !== '/zones/queues'} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/zones/operational" 
              icon={<Map size={20} />} 
              label="Operational Zones" 
              active={pathname === '/zones/operational'} 
              expanded={sidebarOpen}
            />
            <NavItem 
              href="/zones/queues" 
              icon={<Users size={20} />} 
              label="Queue Monitoring" 
              active={pathname === '/zones/queues'} 
              expanded={sidebarOpen}
            />
          </NavGroup>
          
          {isAdmin() && (
            <NavGroup title="Administration" expanded={sidebarOpen}>
              <NavItem 
                href="/analytics" 
                icon={<TrendingUp size={20} />} 
                label="Analytics" 
                active={pathname.startsWith('/analytics')} 
                expanded={sidebarOpen}
              />
              <NavItem 
                href="/dispatch" 
                icon={<Bike size={20} />} 
                label="Dispatch" 
                active={pathname.startsWith('/dispatch')} 
                expanded={sidebarOpen}
              />
              <NavItem 
                href="/settings" 
                icon={<Settings size={20} />} 
                label="Settings" 
                active={pathname.startsWith('/settings') && pathname !== '/settings/promo-codes'} 
                expanded={sidebarOpen}
              />
            </NavGroup>
          )}
          
          {isAdmin() && (
            <NavGroup title="Marketing" expanded={sidebarOpen}>
              <NavItem 
                href="/marketing/campaigns" 
                icon={<Megaphone size={20} />} 
                label="Campaigns" 
                active={pathname.startsWith('/marketing/campaigns')} 
                expanded={sidebarOpen}
              />
              <NavItem 
                href="/marketing/segments" 
                icon={<Target size={20} />} 
                label="Segments" 
                active={pathname.startsWith('/marketing/segments')} 
                expanded={sidebarOpen}
              />
              <NavItem 
                href="/marketing/performance" 
                icon={<BarChart2 size={20} />} 
                label="Performance" 
                active={pathname.startsWith('/marketing/performance')} 
                expanded={sidebarOpen}
              />
              <NavItem 
                href="/marketing/referrals" 
                icon={<ThumbsUp size={20} />} 
                label="Referrals" 
                active={pathname.startsWith('/marketing/referrals')} 
                expanded={sidebarOpen}
              />
            </NavGroup>
          )}
        </div>
        
        <div className="border-t border-gray-700 pt-4 pb-2 px-3">
          <div className="flex flex-col gap-2">
            <NavItem 
              href="/support" 
              icon={<MessageSquare size={20} />} 
              label="Support" 
              active={pathname.startsWith('/support')} 
              expanded={sidebarOpen}
            />
            <button 
              onClick={() => signOut()}
              className={`flex items-center px-4 py-3 rounded-lg text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all duration-200 ${sidebarOpen ? 'space-x-3' : ''}`}
            >
              <LogOut size={20} />
              {sidebarOpen && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {headerContent}
        
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
} 
