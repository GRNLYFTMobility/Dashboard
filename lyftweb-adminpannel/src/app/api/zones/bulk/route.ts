import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyAdminPermission } from '@/services/permissionService';

// Create Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Type for PostgrestFilterBuilder to support group method
type PostgrestFilterBuilder = {
  group: (columns: string) => PostgrestFilterBuilder;
};

// POST /api/zones/bulk - Perform bulk operations on zones
export async function POST(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.update');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to perform bulk zone operations.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    if (!data.operation) {
      return NextResponse.json(
        { error: 'Missing required field: operation' },
        { status: 400 }
      );
    }
    
    switch (data.operation) {
      case 'activate': {
        if (!data.zone_ids || !Array.isArray(data.zone_ids) || data.zone_ids.length === 0) {
          return NextResponse.json(
            { error: 'Missing or invalid zone_ids field' },
            { status: 400 }
          );
        }
        
        const { data: result, error } = await supabase
          .from('zone_overrides')
          .update({ is_active: true, updated_at: new Date().toISOString() })
          .in('id', data.zone_ids);
        
        if (error) {
          throw new Error(`Error activating zones: ${error.message}`);
        }
        
        return NextResponse.json({ 
          success: true, 
          message: `${data.zone_ids.length} zones activated successfully` 
        });
      }
      
      case 'deactivate': {
        if (!data.zone_ids || !Array.isArray(data.zone_ids) || data.zone_ids.length === 0) {
          return NextResponse.json(
            { error: 'Missing or invalid zone_ids field' },
            { status: 400 }
          );
        }
        
        const { data: result, error } = await supabase
          .from('zone_overrides')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .in('id', data.zone_ids);
        
        if (error) {
          throw new Error(`Error deactivating zones: ${error.message}`);
        }
        
        return NextResponse.json({ 
          success: true, 
          message: `${data.zone_ids.length} zones deactivated successfully` 
        });
      }
      
      case 'delete': {
        if (!data.zone_ids || !Array.isArray(data.zone_ids) || data.zone_ids.length === 0) {
          return NextResponse.json(
            { error: 'Missing or invalid zone_ids field' },
            { status: 400 }
          );
        }
        
        const { data: result, error } = await supabase
          .from('zone_overrides')
          .delete()
          .in('id', data.zone_ids);
        
        if (error) {
          throw new Error(`Error deleting zones: ${error.message}`);
        }
        
        return NextResponse.json({ 
          success: true, 
          message: `${data.zone_ids.length} zones deleted successfully` 
        });
      }
      
      default:
        return NextResponse.json(
          { error: `Unknown operation: ${data.operation}` },
          { status: 400 }
        );
    }
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error performing bulk zone operation:', error);
    }
    return NextResponse.json(
      { error: `Failed to perform bulk operation: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/zones/bulk/stats - Get statistics about zones
export async function GET(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view zone statistics.' },
        { status: 403 }
      );
    }
    
    // Get zones count by region
    const { data: regionStats, error: regionError } = await supabase
      .from('zone_overrides')
      .select('region_id, pricing_regions(name), count(*)')
      // @ts-ignore - group is available in Supabase JS client
      .group('region_id, pricing_regions(name)');
    
    if (regionError) {
      throw new Error(`Error fetching region stats: ${regionError.message}`);
    }
    
    // Get active vs inactive zones
    const { data: statusStats, error: statusError } = await supabase
      .from('zone_overrides')
      .select('is_active, count(*)')
      // @ts-ignore - group is available in Supabase JS client
      .group('is_active');
    
    if (statusError) {
      throw new Error(`Error fetching status stats: ${statusError.message}`);
    }
    
    // Get zones by vehicle type
    const { data: vehicleStats, error: vehicleError } = await supabase
      .from('zone_overrides')
      .select('vehicle_type_id, vehicle_types(name), count(*)')
      // @ts-ignore - group is available in Supabase JS client
      .group('vehicle_type_id, vehicle_types(name)');
    
    if (vehicleError) {
      throw new Error(`Error fetching vehicle stats: ${vehicleError.message}`);
    }
    
    return NextResponse.json({
      regions: regionStats,
      status: statusStats,
      vehicleTypes: vehicleStats,
      total: regionStats ? regionStats.reduce((sum: number, item: any) => sum + (item.count || 0), 0) : 0
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching zone statistics:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch zone statistics: ${error.message}` },
      { status: 500 }
    );
  }
} 
