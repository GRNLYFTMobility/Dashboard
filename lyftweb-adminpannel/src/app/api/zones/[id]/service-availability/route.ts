import { NextRequest, NextResponse } from 'next/server';
import { checkServiceAvailabilityInZone } from '../../../../../services/zoneService';
import { ServiceType } from '../../../../../constants';

// GET /api/zones/[id]/service-availability - Check if a service is available in a zone
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const url = new URL(request.url);
    
    // Get service type from query params
    const serviceType = url.searchParams.get('service_type');
    if (!serviceType) {
      return NextResponse.json(
        { error: 'service_type query parameter is required' },
        { status: 400 }
      );
    }
    
    // Validate service type
    if (!Object.values(ServiceType).includes(serviceType as ServiceType)) {
      return NextResponse.json(
        { error: `Invalid service_type. Must be one of: ${Object.values(ServiceType).join(', ')}` },
        { status: 400 }
      );
    }
    
    // Get time parameter (optional)
    const timestamp = url.searchParams.get('timestamp');
    const checkTime = timestamp ? new Date(timestamp) : new Date();
    
    // Check if date is valid
    if (isNaN(checkTime.getTime())) {
      return NextResponse.json(
        { error: 'Invalid timestamp format. Use ISO 8601 format.' },
        { status: 400 }
      );
    }
    
    // Check service availability
    const availability = await checkServiceAvailabilityInZone(
      params.id,
      serviceType as ServiceType,
      checkTime
    );
    
    return NextResponse.json(availability);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error checking service availability for zone ${params.id}:`, error);
    }
    
    return NextResponse.json(
      { error: `Failed to check service availability: ${error.message}` },
      { status: 500 }
    );
  }
} 