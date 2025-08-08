import { ServiceType, RideStatus, DriverStatus } from '../constants';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface User {
  id: string;
  email: string;
  phone_number?: string;
  created_at: string;
  updated_at: string;
  full_name?: string;
  avatar_url?: string;
}

export interface Driver extends User {
  vehicle_id?: string;
  service_type: ServiceType;
  status: DriverStatus;
  current_location?: Location;
  rating?: number;
  total_rides?: number;
  is_online?: boolean;
  documents?: {
    license?: string;
    insurance?: string;
    registration?: string;
  };
}

export interface Rider extends User {
  home_address?: string;
  work_address?: string;
  preferred_payment_method?: string;
  rating?: number;
  total_rides?: number;
}

export interface Vehicle {
  id: string;
  driver_id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  license_plate: string;
  service_type: ServiceType;
}

export interface Ride {
  id: string;
  rider_id: string;
  driver_id?: string;
  vehicle_id?: string;
  pickup_location: Location;
  dropoff_location: Location;
  status: RideStatus;
  service_type: ServiceType;
  fare_amount?: number;
  distance?: number;
  duration?: number;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  rider?: Rider;
  driver?: Driver;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Polygon {
  type: 'Polygon';
  coordinates: Array<Array<[number, number]>>;
}

export interface Zone {
  id: string;
  name: string;
  boundaries: Polygon;
  service_types: ServiceType[];
  is_active: boolean;
  base_fare: Record<ServiceType, number>;
  per_km_rate: Record<ServiceType, number>;
  per_minute_rate: Record<ServiceType, number>;
  created_at: string;
  updated_at: string;
} 
