'use client';

import { supabase } from '../lib/supabaseClient';
import { Fleet, FleetStats, FleetVehicle, Vehicle } from '../types/driver-vehicle';

export async function getFleets(): Promise<Fleet[]> {
  const { data, error } = await supabase
    .from('fleets')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching fleets: ${error.message}`);
  }

  return data || [];
}

export async function getFleetById(id: string): Promise<Fleet | null> {
  const { data, error } = await supabase
    .from('fleets')
    .select(`
      *,
      vehicles:fleet_vehicles(vehicle_id(*))
    `)
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Fleet not found
    }
    throw new Error(`Error fetching fleet: ${error.message}`);
  }

  return data;
}

export async function createFleet(fleet: Omit<Fleet, 'id' | 'created_at' | 'updated_at'>): Promise<Fleet> {
  const { data, error } = await supabase
    .from('fleets')
    .insert([fleet])
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating fleet: ${error.message}`);
  }

  return data;
}

export async function updateFleet(id: string, updates: Partial<Fleet>): Promise<Fleet> {
  const { data, error } = await supabase
    .from('fleets')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Error updating fleet: ${error.message}`);
  }

  return data;
}

export async function deleteFleet(id: string): Promise<void> {
  const { error } = await supabase
    .from('fleets')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Error deleting fleet: ${error.message}`);
  }
}

export async function getFleetVehicles(fleetId: string): Promise<Vehicle[]> {
  // Get all vehicles assigned to this fleet
  const { data: fleetVehicles, error } = await supabase
    .from('fleet_vehicles')
    .select('vehicle_id')
    .eq('fleet_id', fleetId);

  if (error) {
    throw new Error(`Error fetching fleet vehicles: ${error.message}`);
  }

  if (!fleetVehicles || fleetVehicles.length === 0) return [];
  
  // Extract vehicle IDs
  const vehicleIds = fleetVehicles.map(fv => fv.vehicle_id);
  
  // Fetch complete vehicle data for these IDs
  const { data: vehicles, error: vehiclesError } = await supabase
    .from('vehicles')
    .select('*')
    .in('id', vehicleIds);
    
  if (vehiclesError) {
    throw new Error(`Error fetching vehicle details: ${vehiclesError.message}`);
  }
  
  return vehicles as Vehicle[];
}

export async function addVehicleToFleet(fleetId: string, vehicleId: string): Promise<FleetVehicle> {
  const fleetVehicle = {
    fleet_id: fleetId,
    vehicle_id: vehicleId
  };

  const { data, error } = await supabase
    .from('fleet_vehicles')
    .insert([fleetVehicle])
    .select()
    .single();

  if (error) {
    throw new Error(`Error adding vehicle to fleet: ${error.message}`);
  }

  // Update the vehicle count in the fleet
  await updateFleetVehicleCount(fleetId);

  return data;
}

export async function removeVehicleFromFleet(fleetId: string, vehicleId: string): Promise<void> {
  const { error } = await supabase
    .from('fleet_vehicles')
    .delete()
    .eq('fleet_id', fleetId)
    .eq('vehicle_id', vehicleId);

  if (error) {
    throw new Error(`Error removing vehicle from fleet: ${error.message}`);
  }

  // Update the vehicle count in the fleet
  await updateFleetVehicleCount(fleetId);
}

async function updateFleetVehicleCount(fleetId: string): Promise<void> {
  // Count the vehicles in this fleet
  const { count, error: countError } = await supabase
    .from('fleet_vehicles')
    .select('*', { count: 'exact' })
    .eq('fleet_id', fleetId);

  if (countError) {
    throw new Error(`Error counting fleet vehicles: ${countError.message}`);
  }

  // Update the fleet with the vehicle count
  const { error: updateError } = await supabase
    .from('fleets')
    .update({ vehicle_count: count || 0 })
    .eq('id', fleetId);

  if (updateError) {
    throw new Error(`Error updating fleet vehicle count: ${updateError.message}`);
  }
}

export async function getFleetStats(): Promise<FleetStats> {
  const { data: fleets, error } = await supabase
    .from('fleets')
    .select('*');

  if (error) {
    throw new Error(`Error fetching fleet stats: ${error.message}`);
  }

  const fleetsList = fleets || [];

  // Calculate basic stats
  const total = fleetsList.length;
  const active = fleetsList.filter(f => f.status === 'active').length;
  const inactive = fleetsList.filter(f => f.status === 'inactive').length;
  const totalVehicles = fleetsList.reduce((sum, fleet) => sum + (fleet.vehicle_count || 0), 0);
  const averageVehiclesPerFleet = total > 0 ? totalVehicles / total : 0;

  return {
    total,
    active,
    inactive,
    totalVehicles,
    averageVehiclesPerFleet
  };
} 
