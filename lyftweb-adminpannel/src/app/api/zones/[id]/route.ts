import { NextRequest, NextResponse } from 'next/server';
import { getZoneById, updateZone, deleteZone } from '@/services/zoneService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/zones/[id] - Get a zone by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view zones.' },
        { status: 403 }
      );
    }
    
    const { id } = params;
    const zone = await getZoneById(id);
    
    return NextResponse.json(zone);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching zone ${params.id}:`, error);
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json(
        { error: `Zone not found: ${params.id}` },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: `Failed to fetch zone: ${error.message}` },
      { status: 500 }
    );
  }
}

// PUT /api/zones/[id] - Update a zone
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.update');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to update zones.' },
        { status: 403 }
      );
    }
    
    const { id } = params;
    const data = await request.json();
    
    // Update the zone
    const zone = await updateZone(id, {
      name: data.name,
      description: data.description,
      region_id: data.region_id,
      vehicle_type_id: data.vehicle_type_id,
      fixed_fare: data.fixed_fare,
      multiplier: data.multiplier,
      is_active: data.is_active,
      polygon_coordinates: data.polygon_coordinates,
      service_availability: data.service_availability,
      dispatch_restrictions: data.dispatch_restrictions
    });
    
    return NextResponse.json(zone);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error updating zone ${params.id}:`, error);
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json(
        { error: `Zone not found: ${params.id}` },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: `Failed to update zone: ${error.message}` },
      { status: 500 }
    );
  }
}

// DELETE /api/zones/[id] - Delete a zone
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.delete');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to delete zones.' },
        { status: 403 }
      );
    }
    
    const { id } = params;
    await deleteZone(id);
    
    return NextResponse.json(
      { success: true, message: `Zone ${id} deleted successfully` },
      { status: 200 }
    );
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error deleting zone ${params.id}:`, error);
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json(
        { error: `Zone not found: ${params.id}` },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: `Failed to delete zone: ${error.message}` },
      { status: 500 }
    );
  }
} 