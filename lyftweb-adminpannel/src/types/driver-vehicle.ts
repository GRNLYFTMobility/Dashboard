import { ServiceType } from '../constants';

export type DriverStatus = 'active' | 'inactive' | 'pending' | 'suspended';
export type VehicleStatus = 'active' | 'inactive' | 'maintenance';
export type FleetStatus = 'active' | 'inactive';
export type DocumentStatus = 'pending' | 'verified' | 'rejected';
export type MaintenanceType = 'regular' | 'repair' | 'inspection';
export type BackgroundCheckStatus = 'pending' | 'passed' | 'failed';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Driver {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  profile_image_url?: string;
  license_number?: string;
  license_expiry?: string;
  address?: string;
  city?: string;
  service_type: ServiceType;
  status: DriverStatus;
  current_location?: Location;
  is_online: boolean;
  rating?: number;
  total_rides: number;
  completed_rides: number;
  cancelled_rides: number;
  joined_at: string;
  last_active?: string;
  background_check_status: BackgroundCheckStatus;
  created_at: string;
  updated_at: string;
}

export interface DriverMapData {
  id: string;
  full_name: string;
  status: DriverStatus;
  is_online: boolean;
  current_location: Location;
  service_type: ServiceType;
  rating?: number;
  vehicle?: {
    make: string;
    model: string;
    license_plate: string;
  };
  current_ride?: {
    id: string;
    status: string;
    pickup_address?: string;
    dropoff_address?: string;
  };
}

export interface Vehicle {
  id: string;
  driver_id: string;
  make: string;
  model: string;
  year?: number;
  color?: string;
  license_plate: string;
  registration_number?: string;
  registration_expiry?: string;
  insurance_number?: string;
  insurance_expiry?: string;
  service_type: ServiceType;
  status: VehicleStatus;
  capacity?: number;
  features?: {
    ac?: boolean;
    music?: boolean;
    wifi?: boolean;
    child_seat?: boolean;
    wheelchair_accessible?: boolean;
    [key: string]: any;
  };
  last_maintenance_date?: string;
  next_maintenance_date?: string;
  total_distance: number;
  created_at: string;
  updated_at: string;
  driver?: Driver;
  fleet?: Fleet;
}

export interface Fleet {
  id: string;
  name: string;
  description?: string;
  manager_name?: string;
  manager_contact?: string;
  zone_id?: string;
  status: FleetStatus;
  vehicle_count: number;
  created_at: string;
  updated_at: string;
  vehicles?: Vehicle[];
}

export interface FleetVehicle {
  id: string;
  fleet_id: string;
  vehicle_id: string;
  assigned_at: string;
}

export interface DriverDocument {
  id: string;
  driver_id: string;
  document_type: 'license' | 'identity' | 'address_proof' | 'background_check';
  document_url: string;
  verification_status: DocumentStatus;
  expiry_date?: string;
  verified_by?: string;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleMaintenance {
  id: string;
  vehicle_id: string;
  maintenance_type: MaintenanceType;
  description?: string;
  cost?: number;
  service_center?: string;
  odometer_reading?: number;
  performed_at: string;
  next_due_date?: string;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
}

export interface DriverStats {
  total: number;
  active: number;
  inactive: number;
  pending: number;
  suspended: number;
  totalByCab: number;
  totalByBike: number;
  totalByAuto: number;
  totalByToto: number;
  topRated: Driver[];
  recentlyJoined: Driver[];
}

export interface VehicleStats {
  total: number;
  active: number;
  inactive: number;
  maintenance: number;
  totalByCab: number;
  totalByBike: number;
  totalByAuto: number;
  totalByToto: number;
  needsMaintenance: Vehicle[];
  expiringDocuments: Vehicle[];
}

export interface FleetStats {
  total: number;
  active: number;
  inactive: number;
  totalVehicles: number;
  averageVehiclesPerFleet: number;
} 
