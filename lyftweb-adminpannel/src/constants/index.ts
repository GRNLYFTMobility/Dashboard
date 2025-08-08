export enum ServiceType {
  CAB = 'cab',
  BIKE = 'bike',
  AUTO = 'auto',
  TOTO = 'toto',
}

export enum RideStatus {
  REQUESTED = 'requested',
  ACCEPTED = 'accepted',
  ARRIVED = 'arrived',
  STARTED = 'started',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum UserRole {
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export enum DriverStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',
  SUSPENDED = 'suspended',
}

export const SERVICES = [
  { id: ServiceType.CAB, label: 'Cab', icon: 'car' },
  { id: ServiceType.BIKE, label: 'Bike', icon: 'bike' },
  { id: ServiceType.AUTO, label: 'Auto', icon: 'auto-rickshaw' },
  { id: ServiceType.TOTO, label: 'Toto', icon: 'toto' },
];

export const RIDE_STATUS_MAP = {
  [RideStatus.REQUESTED]: { label: 'Requested', color: 'bg-yellow-500' },
  [RideStatus.ACCEPTED]: { label: 'Accepted', color: 'bg-blue-500' },
  [RideStatus.ARRIVED]: { label: 'Arrived', color: 'bg-sky-500' },
  [RideStatus.STARTED]: { label: 'Started', color: 'bg-purple-500' },
  [RideStatus.COMPLETED]: { label: 'Completed', color: 'bg-green-500' },
  [RideStatus.CANCELLED]: { label: 'Cancelled', color: 'bg-red-500' },
}; 
