'use client';

import { supabase } from '../lib/supabaseClient';
import { Vehicle, VehicleMaintenance, VehicleStats } from '../types/driver-vehicle';
import { ServiceType } from '../constants';

export async function getVehicles(): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicles: ${error.message}`);
  }

  return data || [];
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*),
      fleet:fleet_vehicles(fleet_id(*))
    `)
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Vehicle not found
    }
    throw new Error(`Error fetching vehicle: ${error.message}`);
  }

  return data;
}

export async function getVehiclesByDriverId(driverId: string): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select('*')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicles by driver: ${error.message}`);
  }

  return data || [];
}

export async function getVehiclesByStatus(status: string): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*)
    `)
    .eq('status', status)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicles by status: ${error.message}`);
  }

  return data || [];
}

export async function getVehiclesByServiceType(serviceType: ServiceType): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*)
    `)
    .eq('service_type', serviceType)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicles by service type: ${error.message}`);
  }

  return data || [];
}

export async function createVehicle(vehicle: Omit<Vehicle, 'id' | 'created_at' | 'updated_at'>): Promise<Vehicle> {
  const { data, error } = await supabase
    .from('vehicles')
    .insert([vehicle])
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating vehicle: ${error.message}`);
  }

  return data;
}

export async function updateVehicle(id: string, updates: Partial<Vehicle>): Promise<Vehicle> {
  const { data, error } = await supabase
    .from('vehicles')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Error updating vehicle: ${error.message}`);
  }

  return data;
}

export async function deleteVehicle(id: string): Promise<void> {
  const { error } = await supabase
    .from('vehicles')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Error deleting vehicle: ${error.message}`);
  }
}

export async function getVehicleMaintenance(vehicleId: string): Promise<VehicleMaintenance[]> {
  const { data, error } = await supabase
    .from('vehicle_maintenance')
    .select('*')
    .eq('vehicle_id', vehicleId)
    .order('performed_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicle maintenance records: ${error.message}`);
  }

  return data || [];
}

export async function logMaintenance(maintenance: Omit<VehicleMaintenance, 'id' | 'created_at' | 'updated_at'>): Promise<VehicleMaintenance> {
  const { data, error } = await supabase
    .from('vehicle_maintenance')
    .insert([maintenance])
    .select()
    .single();

  if (error) {
    throw new Error(`Error logging maintenance: ${error.message}`);
  }

  // Update the vehicle's last maintenance date and next maintenance date
  await supabase
    .from('vehicles')
    .update({
      last_maintenance_date: maintenance.performed_at,
      next_maintenance_date: maintenance.next_due_date
    })
    .eq('id', maintenance.vehicle_id);

  return data;
}

export async function getVehiclesNeedingMaintenance(): Promise<Vehicle[]> {
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*)
    `)
    .or(`next_maintenance_date.lte.${today},and(next_maintenance_date.is.null,last_maintenance_date.lte.${getPastDate(90)})`)
    .order('next_maintenance_date', { ascending: true });

  if (error) {
    throw new Error(`Error fetching vehicles needing maintenance: ${error.message}`);
  }

  return data || [];
}

export async function getVehiclesWithExpiringDocuments(): Promise<Vehicle[]> {
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  const dateThreshold = thirtyDaysFromNow.toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('vehicles')
    .select(`
      *,
      driver:driver_id(*)
    `)
    .or(`registration_expiry.lte.${dateThreshold},insurance_expiry.lte.${dateThreshold}`)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching vehicles with expiring documents: ${error.message}`);
  }

  return data || [];
}

export async function getVehicleStats(): Promise<VehicleStats> {
  const { data: vehicles, error } = await supabase
    .from('vehicles')
    .select('*');

  if (error) {
    throw new Error(`Error fetching vehicle stats: ${error.message}`);
  }

  const vehiclesList = vehicles || [];

  // Calculate basic stats
  const total = vehiclesList.length;
  const active = vehiclesList.filter(v => v.status === 'active').length;
  const inactive = vehiclesList.filter(v => v.status === 'inactive').length;
  const maintenance = vehiclesList.filter(v => v.status === 'maintenance').length;
  
  // Count by service type
  const totalByCab = vehiclesList.filter(v => v.service_type === 'cab').length;
  const totalByBike = vehiclesList.filter(v => v.service_type === 'bike').length;
  const totalByAuto = vehiclesList.filter(v => v.service_type === 'auto').length;
  const totalByToto = vehiclesList.filter(v => v.service_type === 'toto').length;
  
  // Get vehicles needing maintenance
  const needsMaintenance = await getVehiclesNeedingMaintenance();
  
  // Get vehicles with expiring documents
  const expiringDocuments = await getVehiclesWithExpiringDocuments();

  return {
    total,
    active,
    inactive,
    maintenance,
    totalByCab,
    totalByBike,
    totalByAuto,
    totalByToto,
    needsMaintenance,
    expiringDocuments
  };
}

// Helper function to get date from N days ago
function getPastDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
} 
