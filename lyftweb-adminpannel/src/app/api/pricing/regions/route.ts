import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllPricingRegions, 
  createPricingRegion 
} from '@/services/pricingService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/pricing/regions - Get all pricing regions
export async function GET(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view pricing regions.' },
        { status: 403 }
      );
    }
    
    const regions = await getAllPricingRegions();
    return NextResponse.json(regions);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching pricing regions:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch pricing regions: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/pricing/regions - Create a new pricing region
export async function POST(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to create pricing regions.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'polygon_coordinates'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Check if polygon_coordinates is a valid GeoJSON polygon
    try {
      if (typeof data.polygon_coordinates === 'string') {
        data.polygon_coordinates = JSON.parse(data.polygon_coordinates);
      }
      
      if (!data.polygon_coordinates.type || data.polygon_coordinates.type !== 'Polygon') {
        return NextResponse.json(
          { error: 'polygon_coordinates must be a valid GeoJSON Polygon object' },
          { status: 400 }
        );
      }
    } catch (e) {
      return NextResponse.json(
        { error: 'Invalid polygon_coordinates format' },
        { status: 400 }
      );
    }
    
    const region = await createPricingRegion(data);
    return NextResponse.json(region, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating pricing region:', error);
    }
    return NextResponse.json(
      { error: `Failed to create pricing region: ${error.message}` },
      { status: 500 }
    );
  }
} 
