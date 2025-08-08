import { NextResponse } from 'next/server';
import { supabaseServer } from '../../../lib/supabaseServerClient';
import { RideStatus, ServiceType } from '../../../constants';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const searchParams = new URLSearchParams(url.search);
    const searchTerm = searchParams.get('search') || '';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');

    let query = supabaseServer
      .from('rides')
      .select(`
        id,
        created_at,
        completed_at,
        pickup_location,
        dropoff_location,
        status,
        service_type,
        fare,
        distance,
        duration,
        riders:rider_id(id, name, phone),
        drivers:driver_id(id, name, phone)
      `)
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    // Apply filters if provided
    if (searchTerm) {
      query = query.or(`
        id.ilike.%${searchTerm}%,
        pickup_location.ilike.%${searchTerm}%,
        dropoff_location.ilike.%${searchTerm}%
      `);
    }

    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error, count } = await query;

    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error fetching rides:', error);
      }
      return NextResponse.json(
        { error: 'Failed to fetch rides' },
        { status: 500 }
      );
    }

    // Transform data to match the expected format
    const formattedRides = data.map((ride: any) => ({
      id: ride.id,
      rider: ride.riders,
      driver: ride.drivers,
      pickup: ride.pickup_location,
      dropoff: ride.dropoff_location,
      status: ride.status,
      serviceType: ride.service_type,
      fare: ride.fare,
      distance: ride.distance,
      duration: ride.duration,
      created_at: ride.created_at,
      completed_at: ride.completed_at,
    }));

    return NextResponse.json({ 
      rides: formattedRides,
      total: count || 0,
      page,
      pageSize
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Unexpected error in rides API:', error);
    }
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
} 
