'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export type PromoCode = {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_discount: number | null;
  min_ride_value: number | null;
  usage_limit: number | null;
  usage_count: number;
  is_first_ride_only: boolean;
  is_active: boolean;
  valid_from: string;
  valid_until: string;
  applicable_ride_types: string[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type PromoCodeUsage = {
  id: string;
  promo_code_id: string;
  user_id: string;
  user_type: 'driver' | 'rider';
  ride_id: string | null;
  discount_applied: number;
  created_at: string;
};

export interface CreatePromoCodeParams {
  code: string;
  description?: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_discount?: number;
  min_ride_value?: number;
  usage_limit?: number;
  is_first_ride_only?: boolean;
  is_active?: boolean;
  valid_from: string;
  valid_until: string;
  applicable_ride_types?: string[];
  created_by?: string;
}

/**
 * Get all promo codes with optional filtering
 */
export async function getPromoCodes(filters?: {
  is_active?: boolean;
  valid_only?: boolean;
}) {
  let query = supabase.from('promo_codes').select('*');
  
  if (filters?.is_active !== undefined) {
    query = query.eq('is_active', filters.is_active);
  }
  
  if (filters?.valid_only) {
    const now = new Date().toISOString();
    query = query
      .lt('valid_from', now)
      .gt('valid_until', now);
  }
  
  const { data, error } = await query.order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Error fetching promo codes: ${error.message}`);
  }
  
  return data as PromoCode[];
}

/**
 * Get a single promo code by ID
 */
export async function getPromoCodeById(id: string) {
  const { data, error } = await supabase
    .from('promo_codes')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error(`Error fetching promo code: ${error.message}`);
  }
  
  return data as PromoCode;
}

/**
 * Get a single promo code by code string
 */
export async function getPromoCodeByCode(code: string) {
  const { data, error } = await supabase
    .from('promo_codes')
    .select('*')
    .eq('code', code)
    .single();
  
  if (error) {
    // If not found, don't throw an error
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Error fetching promo code: ${error.message}`);
  }
  
  return data as PromoCode;
}

/**
 * Create a new promo code
 */
export async function createPromoCode(params: CreatePromoCodeParams) {
  // Check if code already exists
  const existingCode = await getPromoCodeByCode(params.code);
  if (existingCode) {
    throw new Error(`Promo code '${params.code}' already exists`);
  }
  
  const { data, error } = await supabase
    .from('promo_codes')
    .insert([{
      code: params.code.toUpperCase(),
      description: params.description,
      discount_type: params.discount_type,
      discount_value: params.discount_value,
      max_discount: params.max_discount,
      min_ride_value: params.min_ride_value,
      usage_limit: params.usage_limit,
      is_first_ride_only: params.is_first_ride_only || false,
      is_active: params.is_active !== undefined ? params.is_active : true,
      valid_from: params.valid_from,
      valid_until: params.valid_until,
      applicable_ride_types: params.applicable_ride_types,
      created_by: params.created_by,
    }])
    .select()
    .single();
  
  if (error) {
    throw new Error(`Error creating promo code: ${error.message}`);
  }
  
  return data as PromoCode;
}

/**
 * Update an existing promo code
 */
export async function updatePromoCode(id: string, params: Partial<CreatePromoCodeParams>) {
  // If code is being updated, check if the new code already exists for a different promo
  if (params.code) {
    const existingCode = await getPromoCodeByCode(params.code);
    if (existingCode && existingCode.id !== id) {
      throw new Error(`Promo code '${params.code}' already exists`);
    }
    // Convert code to uppercase
    params.code = params.code.toUpperCase();
  }
  
  const { data, error } = await supabase
    .from('promo_codes')
    .update({
      ...params,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Error updating promo code: ${error.message}`);
  }
  
  return data as PromoCode;
}

/**
 * Activate or deactivate a promo code
 */
export async function setPromoCodeStatus(id: string, isActive: boolean) {
  const { data, error } = await supabase
    .from('promo_codes')
    .update({
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Error updating promo code status: ${error.message}`);
  }
  
  return data as PromoCode;
}

/**
 * Delete a promo code (use with caution)
 */
export async function deletePromoCode(id: string) {
  // Check for usage before deletion
  const { count } = await supabase
    .from('promo_code_usage')
    .select('id', { count: 'exact', head: true })
    .eq('promo_code_id', id);
  
  if (count && count > 0) {
    throw new Error(`Cannot delete promo code with usage history. Consider deactivating it instead.`);
  }
  
  const { error } = await supabase
    .from('promo_codes')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Error deleting promo code: ${error.message}`);
  }
  
  return { success: true };
}

/**
 * Validate a promo code for a specific user and ride
 */
export async function validatePromoCode({
  code,
  userId,
  userType,
  rideValue,
  rideType,
}: {
  code: string;
  userId: string;
  userType: 'driver' | 'rider';
  rideValue: number;
  rideType?: string;
}) {
  // Get promo code
  const promoCode = await getPromoCodeByCode(code);
  
  if (!promoCode) {
    return { valid: false, message: 'Invalid promo code' };
  }
  
  // Check if code is active
  if (!promoCode.is_active) {
    return { valid: false, message: 'Promo code is inactive' };
  }
  
  // Check validity period
  const now = new Date();
  const validFrom = new Date(promoCode.valid_from);
  const validUntil = new Date(promoCode.valid_until);
  
  if (now < validFrom || now > validUntil) {
    return { valid: false, message: 'Promo code has expired or is not yet valid' };
  }
  
  // Check minimum ride value
  if (promoCode.min_ride_value && rideValue < promoCode.min_ride_value) {
    return { 
      valid: false, 
      message: `Ride value must be at least ₹${promoCode.min_ride_value}`
    };
  }
  
  // Check if applicable for the ride type
  if (promoCode.applicable_ride_types && 
      rideType && 
      !promoCode.applicable_ride_types.includes(rideType)) {
    return { 
      valid: false, 
      message: `Promo code not applicable for this ride type`
    };
  }
  
  // Check if user has already used this code
  const { data: usageData, error: usageError } = await supabase
    .from('promo_code_usage')
    .select('id')
    .eq('promo_code_id', promoCode.id)
    .eq('user_id', userId);
  
  if (usageError) {
    throw new Error(`Error checking promo code usage: ${usageError.message}`);
  }
  
  // Check usage limit per user
  if (promoCode.usage_limit && usageData.length >= promoCode.usage_limit) {
    return { 
      valid: false, 
      message: `You have already used this promo code ${promoCode.usage_limit} time(s)`
    };
  }
  
  // Check first ride only
  if (promoCode.is_first_ride_only) {
    // Check if user has any completed rides
    const { count, error: rideError } = await supabase
      .from('rides')
      .select('id', { count: 'exact', head: true })
      .eq('rider_id', userId)
      .eq('status', 'completed');
    
    if (rideError) {
      throw new Error(`Error checking ride history: ${rideError.message}`);
    }
    
    if (count && count > 0) {
      return { 
        valid: false, 
        message: 'This promo code is valid for first ride only'
      };
    }
  }
  
  // Calculate discount
  let discountAmount = 0;
  
  if (promoCode.discount_type === 'percentage') {
    discountAmount = (rideValue * promoCode.discount_value) / 100;
    
    // Apply maximum discount cap if set
    if (promoCode.max_discount && discountAmount > promoCode.max_discount) {
      discountAmount = promoCode.max_discount;
    }
  } else {
    // Fixed discount
    discountAmount = promoCode.discount_value;
    
    // If discount is greater than the ride value, cap it
    if (discountAmount > rideValue) {
      discountAmount = rideValue;
    }
  }
  
  return {
    valid: true,
    promoCode,
    discountAmount,
    message: 'Promo code applied successfully'
  };
}

/**
 * Apply a promo code to a ride
 */
export async function applyPromoCode({
  code,
  userId,
  userType,
  rideId,
  rideValue,
  rideType,
}: {
  code: string;
  userId: string;
  userType: 'driver' | 'rider';
  rideId: string;
  rideValue: number;
  rideType?: string;
}) {
  // First validate the promo code
  const validation = await validatePromoCode({
    code,
    userId,
    userType,
    rideValue,
    rideType
  });
  
  if (!validation.valid) {
    return validation;
  }
  
  // Record the usage
  const { data, error } = await supabase
    .from('promo_code_usage')
    .insert([{
      promo_code_id: validation.promoCode!.id,
      user_id: userId,
      user_type: userType,
      ride_id: rideId,
      discount_applied: validation.discountAmount,
    }])
    .select()
    .single();
  
  if (error) {
    throw new Error(`Error applying promo code: ${error.message}`);
  }
  
  return {
    valid: true,
    promoCode: validation.promoCode,
    discountAmount: validation.discountAmount,
    usageRecord: data,
    message: 'Promo code applied successfully'
  };
}

/**
 * Get promo code usage history
 */
export async function getPromoCodeUsageHistory(filters?: {
  promo_code_id?: string;
  user_id?: string;
  start_date?: string;
  end_date?: string;
}) {
  let query = supabase
    .from('promo_code_usage')
    .select(`
      *,
      promo_codes(*)
    `);
  
  if (filters?.promo_code_id) {
    query = query.eq('promo_code_id', filters.promo_code_id);
  }
  
  if (filters?.user_id) {
    query = query.eq('user_id', filters.user_id);
  }
  
  if (filters?.start_date) {
    query = query.gte('created_at', filters.start_date);
  }
  
  if (filters?.end_date) {
    query = query.lte('created_at', filters.end_date);
  }
  
  const { data, error } = await query.order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Error fetching promo code usage: ${error.message}`);
  }
  
  return data;
}

/**
 * Get usage statistics for a specific promo code
 */
export async function getPromoCodeStats(promoCodeId: string) {
  const { data: usageData, error: usageError } = await supabase
    .from('promo_code_usage')
    .select('discount_applied')
    .eq('promo_code_id', promoCodeId);
  
  if (usageError) {
    throw new Error(`Error fetching promo code usage stats: ${usageError.message}`);
  }
  
  // Calculate total discount amount
  const totalDiscountAmount = usageData.reduce(
    (sum, record) => sum + (record.discount_applied || 0), 
    0
  );
  
  // Get unique user count
  const { data: uniqueUserData, error: uniqueUserError } = await supabase
    .from('promo_code_usage')
    .select('user_id')
    .eq('promo_code_id', promoCodeId)
    .limit(1000);
  
  if (uniqueUserError) {
    throw new Error(`Error fetching unique users: ${uniqueUserError.message}`);
  }
  
  const uniqueUsers = new Set(uniqueUserData.map(record => record.user_id)).size;
  
  return {
    usageCount: usageData.length,
    uniqueUsers,
    totalDiscountAmount,
  };
} 
