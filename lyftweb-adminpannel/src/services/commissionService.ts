'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Types for city-based commission settings
export interface CityCommissionSetting {
  id?: string;
  city_id: string;
  service_type: string;
  vehicle_type?: string | null;
  commission_percentage: number;
  base_fare: number;
  per_km_rate: number;
  per_minute_rate: number;
  minimum_fare: number;
  cancellation_fee: number;
  driver_cancellation_fee: number;
  rider_cancellation_fee: number;
  waiting_charge_per_minute: number;
  is_active: boolean;
  effective_from: string;
  effective_to?: string | null;
  created_by?: string;
}

// Types for time-based commission modifiers
export interface TimeCommissionModifier {
  id?: string;
  city_id: string;
  service_type: string;
  name: string;
  description?: string;
  day_of_week: number[]; // Array of days (0=Sunday, 6=Saturday)
  start_time: string;
  end_time: string;
  commission_multiplier: number;
  fare_multiplier: number;
  is_active: boolean;
  effective_from: string;
  effective_to?: string | null;
  created_by?: string;
}

// Types for driver bonus rules
export interface DriverBonusRule {
  id?: string;
  city_id: string;
  name: string;
  description?: string;
  rule_type: 'ride_count' | 'earnings_target' | 'acceptance_rate' | 'rating_threshold' | 'custom';
  threshold_value: number;
  bonus_amount: number;
  bonus_percentage?: number;
  time_period: 'daily' | 'weekly' | 'monthly' | 'custom';
  custom_period_days?: number;
  is_active: boolean;
  effective_from: string;
  effective_to?: string | null;
  eligibility_criteria?: any;
  created_by?: string;
}

// Filter types
export interface CommissionFilters {
  city_id?: string;
  service_type?: string;
  vehicle_type?: string;
  is_active?: boolean;
  effective_date?: string;
}

/**
 * Get commission settings for a specific city with optional filters
 */
export async function getCityCommissionSettings(filters: CommissionFilters = {}) {
  try {
    let query = supabase
      .from('city_commission_settings')
      .select(`
        id,
        city_id,
        service_type,
        vehicle_type,
        commission_percentage,
        base_fare,
        per_km_rate,
        per_minute_rate,
        minimum_fare,
        cancellation_fee,
        driver_cancellation_fee,
        rider_cancellation_fee,
        waiting_charge_per_minute,
        is_active,
        effective_from,
        effective_to,
        created_by,
        created_at,
        updated_at,
        cities:city_id (
          id,
          name,
          state,
          country
        )
      `);

    // Apply filters
    if (filters.city_id) {
      query = query.eq('city_id', filters.city_id);
    }
    
    if (filters.service_type) {
      query = query.eq('service_type', filters.service_type);
    }
    
    if (filters.vehicle_type) {
      query = query.eq('vehicle_type', filters.vehicle_type);
    }
    
    if (filters.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }
    
    if (filters.effective_date) {
      // Get rules that are effective on the specified date
      query = query
        .lte('effective_from', filters.effective_date)
        .or(`effective_to.is.null,effective_to.gte.${filters.effective_date}`);
    }
    
    // Execute the query
    const { data, error } = await query.order('effective_from', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching city commission settings:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get a specific commission setting by ID
 */
export async function getCommissionSettingById(id: string) {
  try {
    const { data, error } = await supabase
      .from('city_commission_settings')
      .select(`
        id,
        city_id,
        service_type,
        vehicle_type,
        commission_percentage,
        base_fare,
        per_km_rate,
        per_minute_rate,
        minimum_fare,
        cancellation_fee,
        driver_cancellation_fee,
        rider_cancellation_fee,
        waiting_charge_per_minute,
        is_active,
        effective_from,
        effective_to,
        created_by,
        created_at,
        updated_at,
        cities:city_id (
          id,
          name,
          state,
          country
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error fetching commission setting ${id}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new commission setting
 */
export async function createCommissionSetting(settingData: CityCommissionSetting) {
  try {
    // Check for overlapping rules first
    const { data: existingSettings } = await supabase
      .from('city_commission_settings')
      .select('id')
      .eq('city_id', settingData.city_id)
      .eq('service_type', settingData.service_type)
      .eq('vehicle_type', settingData.vehicle_type || null)
      .lte('effective_from', settingData.effective_from)
      .or(`effective_to.is.null,effective_to.gt.${settingData.effective_from}`)
      .eq('is_active', true);
    
    if (existingSettings && existingSettings.length > 0) {
      // Deactivate overlapping settings first
      await supabase
        .from('city_commission_settings')
        .update({
          is_active: false,
          effective_to: settingData.effective_from,
          updated_at: new Date().toISOString()
        })
        .in('id', existingSettings.map(s => s.id));
    }

    const { data, error } = await supabase
      .from('city_commission_settings')
      .insert(settingData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating commission setting:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update an existing commission setting
 */
export async function updateCommissionSetting(id: string, settingData: Partial<CityCommissionSetting>) {
  try {
    // If effective dates are changed, check for overlaps
    if (settingData.effective_from || settingData.effective_to) {
      const { data: currentSetting } = await supabase
        .from('city_commission_settings')
        .select('city_id, service_type, vehicle_type, effective_from')
        .eq('id', id)
        .single();
      
      if (currentSetting) {
        const effectiveFrom = settingData.effective_from || currentSetting.effective_from;
        
        const { data: existingSettings } = await supabase
          .from('city_commission_settings')
          .select('id')
          .eq('city_id', currentSetting.city_id)
          .eq('service_type', currentSetting.service_type)
          .eq('vehicle_type', currentSetting.vehicle_type)
          .neq('id', id) // Exclude the current setting
          .lte('effective_from', effectiveFrom)
          .or(`effective_to.is.null,effective_to.gt.${effectiveFrom}`)
          .eq('is_active', true);
        
        if (existingSettings && existingSettings.length > 0) {
          // Deactivate overlapping settings
          await supabase
            .from('city_commission_settings')
            .update({
              is_active: false,
              effective_to: effectiveFrom,
              updated_at: new Date().toISOString()
            })
            .in('id', existingSettings.map(s => s.id));
        }
      }
    }

    const { data, error } = await supabase
      .from('city_commission_settings')
      .update({
        ...settingData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating commission setting ${id}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Get time-based commission modifiers
 */
export async function getTimeCommissionModifiers(filters: {
  city_id?: string;
  service_type?: string;
  is_active?: boolean;
  effective_date?: string;
} = {}) {
  try {
    let query = supabase
      .from('time_based_commission_modifiers')
      .select(`
        id,
        city_id,
        service_type,
        name,
        description,
        day_of_week,
        start_time,
        end_time,
        commission_multiplier,
        fare_multiplier,
        is_active,
        effective_from,
        effective_to,
        created_by,
        created_at,
        updated_at,
        cities:city_id (
          id,
          name,
          state,
          country
        )
      `);

    // Apply filters
    if (filters.city_id) {
      query = query.eq('city_id', filters.city_id);
    }
    
    if (filters.service_type) {
      query = query.eq('service_type', filters.service_type);
    }
    
    if (filters.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }
    
    if (filters.effective_date) {
      // Get modifiers that are effective on the specified date
      query = query
        .lte('effective_from', filters.effective_date)
        .or(`effective_to.is.null,effective_to.gte.${filters.effective_date}`);
    }
    
    // Execute the query
    const { data, error } = await query.order('name', { ascending: true });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching time-based commission modifiers:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new time-based commission modifier
 */
export async function createTimeModifier(modifierData: TimeCommissionModifier) {
  try {
    const { data, error } = await supabase
      .from('time_based_commission_modifiers')
      .insert(modifierData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating time modifier:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update an existing time-based commission modifier
 */
export async function updateTimeModifier(id: string, modifierData: Partial<TimeCommissionModifier>) {
  try {
    const { data, error } = await supabase
      .from('time_based_commission_modifiers')
      .update({
        ...modifierData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating time modifier ${id}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Get driver bonus rules
 */
export async function getDriverBonusRules(filters: {
  city_id?: string;
  is_active?: boolean;
  effective_date?: string;
} = {}) {
  try {
    let query = supabase
      .from('driver_bonus_rules')
      .select(`
        id,
        city_id,
        name,
        description,
        rule_type,
        threshold_value,
        bonus_amount,
        bonus_percentage,
        time_period,
        custom_period_days,
        is_active,
        effective_from,
        effective_to,
        eligibility_criteria,
        created_by,
        created_at,
        updated_at,
        cities:city_id (
          id,
          name,
          state,
          country
        )
      `);

    // Apply filters
    if (filters.city_id) {
      query = query.eq('city_id', filters.city_id);
    }
    
    if (filters.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }
    
    if (filters.effective_date) {
      // Get rules that are effective on the specified date
      query = query
        .lte('effective_from', filters.effective_date)
        .or(`effective_to.is.null,effective_to.gte.${filters.effective_date}`);
    }
    
    // Execute the query
    const { data, error } = await query.order('name', { ascending: true });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching driver bonus rules:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new driver bonus rule
 */
export async function createBonusRule(ruleData: DriverBonusRule) {
  try {
    const { data, error } = await supabase
      .from('driver_bonus_rules')
      .insert(ruleData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating bonus rule:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update an existing driver bonus rule
 */
export async function updateBonusRule(id: string, ruleData: Partial<DriverBonusRule>) {
  try {
    const { data, error } = await supabase
      .from('driver_bonus_rules')
      .update({
        ...ruleData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating bonus rule ${id}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Get active commission setting for a specific ride
 */
export async function getCommissionForRide(
  cityId: string,
  serviceType: string,
  vehicleType: string | null,
  timestamp: string
) {
  try {
    // Call the Postgres function through a raw SQL query
    const { data, error } = await supabase.rpc('get_applicable_commission', {
      p_city_id: cityId,
      p_service_type: serviceType,
      p_vehicle_type: vehicleType,
      p_timestamp: timestamp
    });
    
    if (error) throw error;
    
    if (!data) {
      throw new Error('No commission setting found for the specified parameters');
    }
    
    // Get the full commission setting details
    return getCommissionSettingById(data);
  } catch (error: any) {
    console.error('Error getting commission for ride:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Calculate driver earnings for a specific ride
 */
export async function calculateRideEarnings(rideId: string, overrideCommissionId?: string) {
  try {
    // Call the Postgres function to calculate earnings
    const { error } = await supabase.rpc('calculate_driver_earnings', {
      p_ride_id: rideId,
      p_override_commission_id: overrideCommissionId
    });
    
    if (error) throw error;
    
    return { success: true, error: null };
  } catch (error: any) {
    console.error('Error calculating ride earnings:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Check and apply bonus achievements for a driver
 */
export async function checkAndApplyDriverBonuses(
  driverId: string,
  startDate: string,
  endDate: string
) {
  try {
    // Get rides completed by the driver in the period
    const { data: rides } = await supabase
      .from('rides')
      .select('id, city_id, service_type, status, created_at')
      .eq('driver_id', driverId)
      .eq('status', 'completed')
      .gte('created_at', startDate)
      .lte('created_at', endDate);
    
    if (!rides || rides.length === 0) {
      return { data: [], error: null };
    }
    
    // Get total earnings in the period
    const { data: earnings } = await supabase
      .from('driver_earnings')
      .select('ride_id, earnings_amount')
      .eq('driver_id', driverId)
      .in('ride_id', rides.map(r => r.id));
    
    if (!earnings) {
      return { data: [], error: null };
    }
    
    const totalEarnings = earnings.reduce((sum, e) => sum + parseFloat(e.earnings_amount.toString()), 0);
    const rideCount = rides.length;
    
    // Get unique cities the driver operated in
    const cityIds = [...new Set(rides.map(r => r.city_id))];
    
    // Get active bonus rules for these cities
    const { data: rules } = await supabase
      .from('driver_bonus_rules')
      .select('*')
      .in('city_id', cityIds)
      .eq('is_active', true)
      .lte('effective_from', startDate)
      .or(`effective_to.is.null,effective_to.gte.${endDate}`);
    
    if (!rules || rules.length === 0) {
      return { data: [], error: null };
    }
    
    // Check which rules are achieved
    const achievedBonuses = [];
    
    for (const rule of rules) {
      let isAchieved = false;
      let achievedValue = 0;
      
      // Check if the driver qualifies based on rule type
      switch (rule.rule_type) {
        case 'ride_count':
          achievedValue = rideCount;
          isAchieved = rideCount >= rule.threshold_value;
          break;
        case 'earnings_target':
          achievedValue = totalEarnings;
          isAchieved = totalEarnings >= rule.threshold_value;
          break;
        // Additional rule types would be checked here
      }
      
      if (isAchieved) {
        // Calculate bonus amount
        let bonusAmount = rule.bonus_amount;
        
        if (rule.bonus_percentage) {
          bonusAmount = totalEarnings * (rule.bonus_percentage / 100);
        }
        
        const bonusData = {
          driver_id: driverId,
          bonus_rule_id: rule.id,
          period_start_date: startDate,
          period_end_date: endDate,
          achieved_value: achievedValue,
          bonus_amount: bonusAmount,
          status: 'pending'
        };
        
        // Insert bonus record
        const { data } = await supabase
          .from('driver_applied_bonuses')
          .insert(bonusData)
          .select()
          .single();
        
        if (data) {
          achievedBonuses.push(data);
        }
      }
    }
    
    return { data: achievedBonuses, error: null };
  } catch (error: any) {
    console.error('Error checking and applying driver bonuses:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Apply or remove a driver bonus
 */
export async function updateDriverBonus(
  bonusId: string,
  status: 'approved' | 'rejected',
  notes?: string
) {
  try {
    const { data, error } = await supabase
      .from('driver_applied_bonuses')
      .update({
        status,
        notes,
        updated_at: new Date().toISOString()
      })
      .eq('id', bonusId)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating driver bonus ${bonusId}:`, error);
    return { data: null, error: error.message };
  }
} 
