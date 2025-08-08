import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';
import { 
  createNotificationSegment, 
  getNotificationSegments 
} from '../../../../services/pushNotificationService';
import { NotificationSegmentType } from '../../../../services/pushNotificationService';

// GET /api/notifications/segments - Get all segments
export async function GET(request: NextRequest) {
  try {
    // Authentication would be checked here
    
    const segments = await getNotificationSegments();
    
    return NextResponse.json({
      count: segments.length,
      segments
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in GET /api/notifications/segments:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
}

// POST /api/notifications/segments - Create a new segment
export async function POST(request: NextRequest) {
  try {
    // Authentication would be checked here
    
    // Get request body
    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.user_type || !body.filter_criteria) {
      return NextResponse.json({ 
        error: 'Missing required fields',
        required: ['name', 'user_type', 'filter_criteria'] 
      }, { status: 400 });
    }

    // Create new segment
    const result = await createNotificationSegment(
      body.name,
      body.user_type as NotificationSegmentType,
      body.filter_criteria,
      body.description,
      body.created_by || 'api'
    );

    if (!result.success) {
      return NextResponse.json({ 
        error: 'Failed to create segment',
        details: result.error
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      segment_id: result.segment_id,
      message: 'Segment created successfully'
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in POST /api/notifications/segments:', error);
    }
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, { status: 500 });
  }
} 
