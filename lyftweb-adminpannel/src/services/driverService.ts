'use client';

import { supabase } from '../lib/supabaseClient';
import { Driver, DriverDocument, DriverStats, DriverMapData } from '../types/driver-vehicle';
import { ServiceType } from '../constants';

export async function getDrivers(): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching drivers: ${error.message}`);
  }

  return data || [];
}

export async function getDriverLocations(filters?: { status?: string; online?: boolean }): Promise<DriverMapData[]> {
  let query = supabase
    .from('drivers')
    .select(`
      id,
      full_name,
      status,
      is_online,
      current_location,
      service_type,
      rating,
      vehicle:vehicle_id (
        make,
        model,
        license_plate
      ),
      current_ride:rides!driver_id(
        id,
        status,
        pickup_address,
        dropoff_address
      )
    `);

  // Only fetch drivers with location data
  query = query.not('current_location', 'is', null);
  
  // Apply filters if provided
  if (filters?.status) {
    query = query.eq('status', filters.status);
  }
  
  if (filters?.online) {
    query = query.eq('is_online', true);
  }
  
  const { data, error } = await query;

  if (error) {
    throw new Error(`Error fetching driver locations: ${error.message}`);
  }

  return data.filter(driver => driver.current_location) || [];
}

export async function getDriverById(id: string): Promise<Driver | null> {
  const { data, error } = await supabase
    .from('drivers')
    .select(`
      *,
      vehicles:vehicles(*)
    `)
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Driver not found
    }
    throw new Error(`Error fetching driver: ${error.message}`);
  }

  return data;
}

export async function getDriversByStatus(status: string): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching drivers by status: ${error.message}`);
  }

  return data || [];
}

export async function getDriversByServiceType(serviceType: ServiceType): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('service_type', serviceType)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching drivers by service type: ${error.message}`);
  }

  return data || [];
}

export async function createDriver(driver: Omit<Driver, 'id' | 'created_at' | 'updated_at'>): Promise<Driver> {
  const { data, error } = await supabase
    .from('drivers')
    .insert([driver])
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating driver: ${error.message}`);
  }

  return data;
}

export async function updateDriver(id: string, updates: Partial<Driver>): Promise<Driver> {
  const { data, error } = await supabase
    .from('drivers')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Error updating driver: ${error.message}`);
  }

  return data;
}

export async function deleteDriver(id: string): Promise<void> {
  const { error } = await supabase
    .from('drivers')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Error deleting driver: ${error.message}`);
  }
}

export async function getDriverDocuments(driverId: string): Promise<DriverDocument[]> {
  const { data, error } = await supabase
    .from('driver_documents')
    .select('*')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Error fetching driver documents: ${error.message}`);
  }

  return data || [];
}

export async function uploadDriverDocument(
  driverId: string,
  documentType: string,
  file: File
): Promise<DriverDocument> {
  // Upload file to Supabase Storage
  const fileName = `${driverId}/${documentType}_${Date.now()}`;
  const { data: fileData, error: fileError } = await supabase
    .storage
    .from('driver-documents')
    .upload(fileName, file);

  if (fileError) {
    throw new Error(`Error uploading document: ${fileError.message}`);
  }

  // Get public URL for the uploaded file
  const { data: urlData } = supabase
    .storage
    .from('driver-documents')
    .getPublicUrl(fileName);

  // Create document record in database
  const documentData = {
    driver_id: driverId,
    document_type: documentType,
    document_url: urlData.publicUrl,
    verification_status: 'pending'
  };

  const { data, error } = await supabase
    .from('driver_documents')
    .insert([documentData])
    .select()
    .single();

  if (error) {
    throw new Error(`Error saving document information: ${error.message}`);
  }

  return data;
}

export async function verifyDriverDocument(
  documentId: string,
  status: 'verified' | 'rejected',
  verifiedBy: string
): Promise<DriverDocument> {
  const { data, error } = await supabase
    .from('driver_documents')
    .update({
      verification_status: status,
      verified_by: verifiedBy,
      verified_at: new Date().toISOString()
    })
    .eq('id', documentId)
    .select()
    .single();

  if (error) {
    throw new Error(`Error verifying document: ${error.message}`);
  }

  return data;
}

export async function getDriverStats(): Promise<DriverStats> {
  const { data: drivers, error } = await supabase
    .from('drivers')
    .select('*');

  if (error) {
    throw new Error(`Error fetching driver stats: ${error.message}`);
  }

  const driversList = drivers || [];

  // Calculate basic stats
  const total = driversList.length;
  const active = driversList.filter(d => d.status === 'active').length;
  const inactive = driversList.filter(d => d.status === 'inactive').length;
  const pending = driversList.filter(d => d.status === 'pending').length;
  const suspended = driversList.filter(d => d.status === 'suspended').length;
  
  // Count by service type
  const totalByCab = driversList.filter(d => d.service_type === 'cab').length;
  const totalByBike = driversList.filter(d => d.service_type === 'bike').length;
  const totalByAuto = driversList.filter(d => d.service_type === 'auto').length;
  const totalByToto = driversList.filter(d => d.service_type === 'toto').length;
  
  // Get top rated drivers
  const topRated = [...driversList]
    .filter(d => d.rating !== null && d.rating > 0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 5);
  
  // Get recently joined drivers
  const recentlyJoined = [...driversList]
    .sort((a, b) => new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime())
    .slice(0, 5);

  return {
    total,
    active,
    inactive,
    pending,
    suspended,
    totalByCab,
    totalByBike,
    totalByAuto,
    totalByToto,
    topRated,
    recentlyJoined
  };
} 
