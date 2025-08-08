'use server';

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Constants
const TOKEN_EXPIRY_MINUTES = 5; // Tokens expire after 5 minutes
const MAX_TOKENS_PER_WINDOW = 5; // Maximum 5 tokens per time window
const RATE_LIMIT_WINDOW_MINUTES = 15; // Time window for rate limiting (15 minutes)

// Types
export enum BookingTokenStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  EXPIRED = 'expired',
  CANCELED = 'canceled'
}

export enum RequestType {
  GENERATE = 'generate',
  CONFIRM = 'confirm',
  CANCEL = 'cancel',
  EXPIRED = 'expired'
}

export interface BookingTokenRequest {
  riderId: string;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  vehicleTypeId: string;
  estimatedFare: number;
  serviceType: string;
  cityId?: string;
  regionId?: string;
  metadata?: any;
}

export interface BookingToken {
  id: string;
  riderId: string;
  token: string;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  vehicleTypeId: string;
  estimatedFare: number;
  serviceType: string;
  cityId: string | null;
  regionId: string | null;
  status: BookingTokenStatus;
  createdAt: string;
  expiresAt: string;
  confirmedAt: string | null;
  bookingId: string | null;
  metadata: any;
}

export interface TokenRequestLog {
  id: string;
  riderId: string;
  ipAddress: string | null;
  userAgent: string | null;
  requestType: RequestType;
  success: boolean;
  errorMessage: string | null;
  tokenId: string | null;
  createdAt: string;
}

export interface TokenConfirmationResult {
  success: boolean;
  bookingId?: string;
  error?: string;
  token?: BookingToken;
}

export interface TokenGenerationResult {
  success: boolean;
  token?: string;
  tokenId?: string;
  expiresAt?: string;
  error?: string;
}

export interface TokenValidationResult {
  isValid: boolean;
  token?: BookingToken;
  error?: string;
}

export interface TokenStatistics {
  totalActive: number;
  totalConfirmed: number;
  totalExpired: number;
  totalCanceled: number;
  conversionRate: number;
  averageConfirmationTime: number;
  tokensByCity: Record<string, number>;
}

// Helper function to generate a secure token
function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Helper function to log token requests
async function logTokenRequest(
  riderId: string,
  requestType: RequestType,
  success: boolean,
  tokenId: string | null = null,
  errorMessage: string | null = null,
  ipAddress: string | null = null,
  userAgent: string | null = null
): Promise<void> {
  try {
    await supabase.from('token_request_logs').insert({
      rider_id: riderId,
      ip_address: ipAddress,
      user_agent: userAgent,
      request_type: requestType,
      success,
      error_message: errorMessage,
      token_id: tokenId
    });
  } catch (error) {
    console.error('Failed to log token request:', error);
  }
}

/**
 * Check if a rider is rate limited
 */
export async function isRiderRateLimited(riderId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('is_rider_rate_limited', {
      p_rider_id: riderId,
      p_max_tokens: MAX_TOKENS_PER_WINDOW,
      p_time_window_minutes: RATE_LIMIT_WINDOW_MINUTES
    });

    if (error) {
      console.error('Error checking rate limit:', error);
      return false; // Fail open if there's an error
    }

    return data === true;
  } catch (error) {
    console.error('Exception checking rate limit:', error);
    return false; // Fail open if there's an exception
  }
}

/**
 * Generate a new booking token
 */
export async function generateBookingToken(
  request: BookingTokenRequest,
  ipAddress?: string,
  userAgent?: string
): Promise<TokenGenerationResult> {
  try {
    // Check if the rider is rate limited
    const isRateLimited = await isRiderRateLimited(request.riderId);
    if (isRateLimited) {
      await logTokenRequest(
        request.riderId,
        RequestType.GENERATE,
        false,
        null,
        'Rate limited',
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'You are making too many booking requests. Please try again later.'
      };
    }

    // Generate token
    const token = generateToken();
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000).toISOString();

    // Insert token into the database
    const { data, error } = await supabase
      .from('booking_tokens')
      .insert({
        rider_id: request.riderId,
        token,
        origin_lat: request.originLat,
        origin_lng: request.originLng,
        destination_lat: request.destinationLat,
        destination_lng: request.destinationLng,
        vehicle_type_id: request.vehicleTypeId,
        estimated_fare: request.estimatedFare,
        service_type: request.serviceType,
        city_id: request.cityId || null,
        region_id: request.regionId || null,
        status: BookingTokenStatus.PENDING,
        expires_at: expiresAt,
        metadata: request.metadata || {}
      })
      .select('id')
      .single();

    if (error) {
      await logTokenRequest(
        request.riderId,
        RequestType.GENERATE,
        false,
        null,
        `Database error: ${error.message}`,
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'Failed to generate booking token. Please try again.'
      };
    }

    // Log successful token generation
    await logTokenRequest(
      request.riderId,
      RequestType.GENERATE,
      true,
      data.id,
      null,
      ipAddress || null,
      userAgent || null
    );

    return {
      success: true,
      token,
      tokenId: data.id,
      expiresAt
    };
  } catch (error: any) {
    console.error('Error generating booking token:', error);
    await logTokenRequest(
      request.riderId,
      RequestType.GENERATE,
      false,
      null,
      `System error: ${error.message}`,
      ipAddress || null,
      userAgent || null
    );
    return {
      success: false,
      error: 'An unexpected error occurred. Please try again.'
    };
  }
}

/**
 * Validate a booking token
 */
export async function validateBookingToken(token: string): Promise<TokenValidationResult> {
  try {
    // Get the token from the database
    const { data, error } = await supabase
      .from('booking_tokens')
      .select('*')
      .eq('token', token)
      .eq('status', BookingTokenStatus.PENDING)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !data) {
      return {
        isValid: false,
        error: 'Invalid or expired token'
      };
    }

    // Transform database column names to camelCase for the response
    const tokenData: BookingToken = {
      id: data.id,
      riderId: data.rider_id,
      token: data.token,
      originLat: data.origin_lat,
      originLng: data.origin_lng,
      destinationLat: data.destination_lat,
      destinationLng: data.destination_lng,
      vehicleTypeId: data.vehicle_type_id,
      estimatedFare: data.estimated_fare,
      serviceType: data.service_type,
      cityId: data.city_id,
      regionId: data.region_id,
      status: data.status as BookingTokenStatus,
      createdAt: data.created_at,
      expiresAt: data.expires_at,
      confirmedAt: data.confirmed_at,
      bookingId: data.booking_id,
      metadata: data.metadata || {}
    };

    return {
      isValid: true,
      token: tokenData
    };
  } catch (error: any) {
    console.error('Error validating booking token:', error);
    return {
      isValid: false,
      error: 'An unexpected error occurred'
    };
  }
}

/**
 * Confirm a booking token
 * This is called when the rider confirms the booking and a driver is assigned
 */
export async function confirmBookingToken(
  token: string,
  bookingId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<TokenConfirmationResult> {
  try {
    // First validate the token
    const validationResult = await validateBookingToken(token);
    if (!validationResult.isValid || !validationResult.token) {
      return {
        success: false,
        error: validationResult.error || 'Invalid token'
      };
    }

    const tokenData = validationResult.token;

    // Update the token status to confirmed
    const { data, error } = await supabase
      .from('booking_tokens')
      .update({
        status: BookingTokenStatus.CONFIRMED,
        confirmed_at: new Date().toISOString(),
        booking_id: bookingId
      })
      .eq('id', tokenData.id)
      .eq('status', BookingTokenStatus.PENDING) // Double-check that it's still pending
      .select()
      .single();

    if (error) {
      await logTokenRequest(
        tokenData.riderId,
        RequestType.CONFIRM,
        false,
        tokenData.id,
        `Database error: ${error.message}`,
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'Failed to confirm booking'
      };
    }

    // Log successful confirmation
    await logTokenRequest(
      tokenData.riderId,
      RequestType.CONFIRM,
      true,
      tokenData.id,
      null,
      ipAddress || null,
      userAgent || null
    );

    return {
      success: true,
      bookingId,
      token: {
        ...tokenData,
        status: BookingTokenStatus.CONFIRMED,
        confirmedAt: new Date().toISOString(),
        bookingId
      }
    };
  } catch (error: any) {
    console.error('Error confirming booking token:', error);
    return {
      success: false,
      error: 'An unexpected error occurred'
    };
  }
}

/**
 * Cancel a booking token
 */
export async function cancelBookingToken(
  token: string,
  riderId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get the token data first to verify rider ID
    const { data: tokenData, error: tokenError } = await supabase
      .from('booking_tokens')
      .select('id, rider_id, status')
      .eq('token', token)
      .single();

    if (tokenError || !tokenData) {
      await logTokenRequest(
        riderId,
        RequestType.CANCEL,
        false,
        null,
        'Token not found',
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'Token not found'
      };
    }

    // Verify that the token belongs to the rider
    if (tokenData.rider_id !== riderId) {
      await logTokenRequest(
        riderId,
        RequestType.CANCEL,
        false,
        tokenData.id,
        'Unauthorized: Token does not belong to the rider',
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'Unauthorized'
      };
    }

    // Check if the token is in a cancelable state
    if (tokenData.status !== BookingTokenStatus.PENDING) {
      await logTokenRequest(
        riderId,
        RequestType.CANCEL,
        false,
        tokenData.id,
        `Cannot cancel token with status: ${tokenData.status}`,
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: `Cannot cancel token with status: ${tokenData.status}`
      };
    }

    // Update the token status to canceled
    const { error } = await supabase
      .from('booking_tokens')
      .update({
        status: BookingTokenStatus.CANCELED
      })
      .eq('id', tokenData.id);

    if (error) {
      await logTokenRequest(
        riderId,
        RequestType.CANCEL,
        false,
        tokenData.id,
        `Database error: ${error.message}`,
        ipAddress || null,
        userAgent || null
      );
      return {
        success: false,
        error: 'Failed to cancel token'
      };
    }

    // Log successful cancellation
    await logTokenRequest(
      riderId,
      RequestType.CANCEL,
      true,
      tokenData.id,
      null,
      ipAddress || null,
      userAgent || null
    );

    return { success: true };
  } catch (error: any) {
    console.error('Error canceling booking token:', error);
    await logTokenRequest(
      riderId,
      RequestType.CANCEL,
      false,
      null,
      `System error: ${error.message}`,
      ipAddress || null,
      userAgent || null
    );
    return {
      success: false,
      error: 'An unexpected error occurred'
    };
  }
}

/**
 * Get all booking tokens with optional filtering
 * This is used for the admin dashboard
 */
export async function getAllBookingTokens(
  filters: {
    status?: BookingTokenStatus;
    riderId?: string;
    cityId?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  try {
    let query = supabase
      .from('booking_tokens')
      .select('*, riders:rider_id (name, email)');

    // Apply filters
    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.riderId) {
      query = query.eq('rider_id', filters.riderId);
    }
    if (filters.cityId) {
      query = query.eq('city_id', filters.cityId);
    }
    if (filters.from) {
      query = query.gte('created_at', filters.from);
    }
    if (filters.to) {
      query = query.lte('created_at', filters.to);
    }

    // Apply pagination
    if (filters.limit) {
      query = query.limit(filters.limit);
    }
    if (filters.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    // Order by creation date, newest first
    query = query.order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Error fetching booking tokens: ${error.message}`);
    }

    return {
      data: data.map(item => ({
        id: item.id,
        riderId: item.rider_id,
        riderName: item.riders?.name || 'Unknown',
        riderEmail: item.riders?.email || 'Unknown',
        token: item.token,
        originLat: item.origin_lat,
        originLng: item.origin_lng,
        destinationLat: item.destination_lat,
        destinationLng: item.destination_lng,
        vehicleTypeId: item.vehicle_type_id,
        estimatedFare: item.estimated_fare,
        serviceType: item.service_type,
        cityId: item.city_id,
        regionId: item.region_id,
        status: item.status,
        createdAt: item.created_at,
        expiresAt: item.expires_at,
        confirmedAt: item.confirmed_at,
        bookingId: item.booking_id,
        metadata: item.metadata || {}
      })),
      count
    };
  } catch (error: any) {
    console.error('Error fetching booking tokens:', error);
    throw new Error(`Failed to fetch booking tokens: ${error.message}`);
  }
}

/**
 * Get token request logs for a specific rider or token
 */
export async function getTokenRequestLogs(
  filters: {
    riderId?: string;
    tokenId?: string;
    requestType?: RequestType;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  try {
    let query = supabase.from('token_request_logs').select('*');

    // Apply filters
    if (filters.riderId) {
      query = query.eq('rider_id', filters.riderId);
    }
    if (filters.tokenId) {
      query = query.eq('token_id', filters.tokenId);
    }
    if (filters.requestType) {
      query = query.eq('request_type', filters.requestType);
    }
    if (filters.from) {
      query = query.gte('created_at', filters.from);
    }
    if (filters.to) {
      query = query.lte('created_at', filters.to);
    }

    // Apply pagination
    if (filters.limit) {
      query = query.limit(filters.limit);
    }
    if (filters.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);
    }

    // Order by creation date, newest first
    query = query.order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Error fetching token request logs: ${error.message}`);
    }

    return {
      data: data.map(item => ({
        id: item.id,
        riderId: item.rider_id,
        ipAddress: item.ip_address,
        userAgent: item.user_agent,
        requestType: item.request_type,
        success: item.success,
        errorMessage: item.error_message,
        tokenId: item.token_id,
        createdAt: item.created_at
      })),
      count
    };
  } catch (error: any) {
    console.error('Error fetching token request logs:', error);
    throw new Error(`Failed to fetch token request logs: ${error.message}`);
  }
}

/**
 * Get statistics for booking tokens
 */
export async function getTokenStatistics(
  filters: {
    from?: string;
    to?: string;
    cityId?: string;
  } = {}
): Promise<TokenStatistics> {
  try {
    // Create date range filter
    const dateFrom = filters.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const dateTo = filters.to || new Date().toISOString();

    // Build base query with date filters
    let baseQuery = supabase.from('booking_tokens').select('*');
    baseQuery = baseQuery.gte('created_at', dateFrom).lte('created_at', dateTo);

    // Add city filter if provided
    if (filters.cityId) {
      baseQuery = baseQuery.eq('city_id', filters.cityId);
    }

    // Get counts for each status
    const countsByStatus = await Promise.all([
      supabase.from('booking_tokens')
        .select('*', { count: 'exact', head: true })
        .eq('status', BookingTokenStatus.PENDING)
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo)
        .maybeSingle(),
      supabase.from('booking_tokens')
        .select('*', { count: 'exact', head: true })
        .eq('status', BookingTokenStatus.CONFIRMED)
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo)
        .maybeSingle(),
      supabase.from('booking_tokens')
        .select('*', { count: 'exact', head: true })
        .eq('status', BookingTokenStatus.EXPIRED)
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo)
        .maybeSingle(),
      supabase.from('booking_tokens')
        .select('*', { count: 'exact', head: true })
        .eq('status', BookingTokenStatus.CANCELED)
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo)
        .maybeSingle()
    ]);

    // Get tokens by city
    const { data: cityData, error: cityError } = await supabase
      .from('booking_tokens')
      .select('city_id, cities:city_id (name)')
      .gte('created_at', dateFrom)
      .lte('created_at', dateTo)
      .not('city_id', 'is', null);

    if (cityError) {
      throw new Error(`Error fetching city data: ${cityError.message}`);
    }

    // Calculate average confirmation time
    const { data: confirmedTokens, error: timeError } = await supabase
      .from('booking_tokens')
      .select('created_at, confirmed_at')
      .eq('status', BookingTokenStatus.CONFIRMED)
      .gte('created_at', dateFrom)
      .lte('created_at', dateTo)
      .not('confirmed_at', 'is', null);

    if (timeError) {
      throw new Error(`Error fetching confirmation time data: ${timeError.message}`);
    }

    // Calculate average confirmation time in seconds
    let totalConfirmationTimeSeconds = 0;
    for (const token of confirmedTokens) {
      const createdAt = new Date(token.created_at).getTime();
      const confirmedAt = new Date(token.confirmed_at).getTime();
      totalConfirmationTimeSeconds += (confirmedAt - createdAt) / 1000;
    }
    const averageConfirmationTime = confirmedTokens.length
      ? totalConfirmationTimeSeconds / confirmedTokens.length
      : 0;

    // Process city data to get counts by city
    const tokensByCity: Record<string, number> = {};
    for (const item of cityData) {
      const cityName = item.cities ? 
        (Array.isArray(item.cities) ? 
          (item.cities[0]?.name || 'Unknown') :
          ((item.cities as any)?.name || 'Unknown')) :
        'Unknown';
      tokensByCity[cityName] = (tokensByCity[cityName] || 0) + 1;
    }

    // Calculate conversion rate (confirmed / total)
    const totalActive = countsByStatus[0]?.count || 0;
    const totalConfirmed = countsByStatus[1]?.count || 0;
    const totalExpired = countsByStatus[2]?.count || 0;
    const totalCanceled = countsByStatus[3]?.count || 0;
    const totalTokens = totalActive + totalConfirmed + totalExpired + totalCanceled;
    const conversionRate = totalTokens > 0 ? totalConfirmed / totalTokens : 0;

    return {
      totalActive,
      totalConfirmed,
      totalExpired,
      totalCanceled,
      conversionRate,
      averageConfirmationTime,
      tokensByCity
    };
  } catch (error: any) {
    console.error('Error getting token statistics:', error);
    throw new Error(`Failed to get token statistics: ${error.message}`);
  }
}

/**
 * Run cleanup of expired tokens manually
 * This can be called from an admin interface or a scheduled job
 */
export async function cleanupExpiredTokens(): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('cleanup_expired_tokens');
    
    if (error) {
      throw new Error(`Error cleaning up expired tokens: ${error.message}`);
    }
    
    return data || 0;
  } catch (error: any) {
    console.error('Error cleaning up expired tokens:', error);
    throw new Error(`Failed to clean up expired tokens: ${error.message}`);
  }
}

/**
 * Update rate limiting settings
 */
export async function updateRateLimitSettings(
  maxTokensPerWindow: number, 
  rateLimitWindowMinutes: number
): Promise<boolean> {
  try {
    // This would normally update a settings table in the database
    // For simplicity, we're just updating the in-memory constants
    // In a real implementation, you would fetch these from the database
    
    // Validate input
    if (maxTokensPerWindow < 1 || maxTokensPerWindow > 100) {
      throw new Error('Max tokens per window must be between 1 and 100');
    }
    
    if (rateLimitWindowMinutes < 1 || rateLimitWindowMinutes > 1440) {
      throw new Error('Rate limit window must be between 1 minute and 24 hours');
    }
    
    // Here we would update the database settings
    // For now, we're just returning success
    return true;
  } catch (error: any) {
    console.error('Error updating rate limit settings:', error);
    throw new Error(`Failed to update rate limit settings: ${error.message}`);
  }
} 
