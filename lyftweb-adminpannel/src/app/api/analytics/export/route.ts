import { NextRequest, NextResponse } from 'next/server';
import { exportData, AnalyticsFilters } from '../../../../services/analyticsService';

export async function GET(request: NextRequest) {
  try {
    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const format = (searchParams.get('format') || 'csv') as 'csv' | 'pdf';
    const dataType = searchParams.get('dataType') || 'dashboard';
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    const serviceType = searchParams.get('serviceType') || '';
    const status = searchParams.get('status') || '';
    
    // Apply filters
    const filters: AnalyticsFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year' | 'custom',
      city,
      serviceType,
      status,
    };
    
    const result = await exportData(dataType, format, filters);
    
    // In a real implementation, we would convert the data to CSV or PDF here
    // For now, just return the data in JSON format
    
    // Set appropriate content type and headers for file download
    if (format === 'csv') {
      return new NextResponse(JSON.stringify(result.data, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename=lyft-analytics-${dataType}-${new Date().toISOString().split('T')[0]}.json`
        }
      });
    } else {
      return NextResponse.json(result);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error exporting data:', error);
    }
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
} 
