import { NextResponse } from 'next/server';
import { getCities } from '../../../../services/analyticsService';

export async function GET() {
  try {
    const cities = await getCities();
    
    // Ensure we always return an array
    return NextResponse.json(Array.isArray(cities) ? cities : []);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting cities:', error);
    }
    return NextResponse.json(
      [], 
      { status: 200 }
    );
  }
} 
