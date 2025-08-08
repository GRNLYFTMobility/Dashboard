import { NextResponse } from 'next/server';
import { getServiceTypes } from '../../../../services/analyticsService';

export async function GET() {
  try {
    const serviceTypes = await getServiceTypes();
    
    // Ensure we always return an array
    return NextResponse.json(Array.isArray(serviceTypes) ? serviceTypes : []);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting service types:', error);
    }
    return NextResponse.json(
      [],
      { status: 200 }
    );
  }
} 
