import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export type DispatchMode = 'manual' | 'auto' | 'smart' | 'hybrid';
export type PriorityFactor = 'balanced' | 'driver_rating' | 'proximity' | 'wait_time';

export interface DispatchConfigData {
  id?: string;
  global_dispatch_mode: DispatchMode;
  auto_dispatch_threshold_minutes: number;
  smart_routing_enabled: boolean;
  priority_factor: PriorityFactor;
  hybrid_rules?: {
    conditions: Array<{
      service_type?: string;
      time_range?: [string, string];
      mode: DispatchMode | 'fallback';
    }>;
  };
}

export interface RideDispatchSettings {
  id?: string;
  ride_id: string;
  dispatch_mode: DispatchMode;
  priority_factor: PriorityFactor;
  max_distance_km: number;
}

export interface UserDispatchSettings {
  preferred_dispatch_mode: DispatchMode;
  auto_dispatch_threshold_minutes: number;
  preferred_priority_factor: PriorityFactor;
}

/**
 * Get the global dispatch configuration
 */
export async function getGlobalDispatchConfig(): Promise<{ data: DispatchConfigData | null, error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('dispatch_config')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching dispatch config:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update the global dispatch configuration
 */
export async function updateGlobalDispatchConfig(
  config: Partial<DispatchConfigData>
): Promise<{ success: boolean, error: string | null }> {
  try {
    // Get current config first
    const { data: currentConfig } = await getGlobalDispatchConfig();
    
    if (!currentConfig) {
      throw new Error('Could not find existing dispatch configuration');
    }
    
    const { error } = await supabase
      .from('dispatch_config')
      .update({
        ...config,
        updated_at: new Date().toISOString()
      })
      .eq('id', currentConfig.id);
    
    if (error) throw error;
    
    return { success: true, error: null };
  } catch (error: any) {
    console.error('Error updating dispatch config:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get dispatch settings for a specific ride
 */
export async function getRideDispatchSettings(
  rideId: string
): Promise<{ data: RideDispatchSettings | null, error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('ride_dispatch_settings')
      .select('*')
      .eq('ride_id', rideId)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "no rows returned" error - meaning no ride-specific settings found
      throw error;
    }
    
    // If no ride-specific settings, get the global settings
    if (!data) {
      const { data: globalConfig } = await getGlobalDispatchConfig();
      
      if (globalConfig) {
        return {
          data: {
            ride_id: rideId,
            dispatch_mode: globalConfig.global_dispatch_mode,
            priority_factor: globalConfig.priority_factor,
            max_distance_km: 5.0 // Default value
          },
          error: null
        };
      }
    }
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching ride dispatch settings:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Save dispatch settings for a specific ride
 */
export async function saveRideDispatchSettings(
  settings: RideDispatchSettings
): Promise<{ success: boolean, error: string | null }> {
  try {
    // Check if settings already exist for this ride
    const { data: existingSettings } = await getRideDispatchSettings(settings.ride_id);
    
    let error;
    
    if (existingSettings?.id) {
      // Update existing settings
      ({ error } = await supabase
        .from('ride_dispatch_settings')
        .update({
          dispatch_mode: settings.dispatch_mode,
          priority_factor: settings.priority_factor,
          max_distance_km: settings.max_distance_km,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSettings.id));
    } else {
      // Insert new settings
      ({ error } = await supabase
        .from('ride_dispatch_settings')
        .insert({
          ride_id: settings.ride_id,
          dispatch_mode: settings.dispatch_mode,
          priority_factor: settings.priority_factor,
          max_distance_km: settings.max_distance_km
        }));
    }
    
    if (error) throw error;
    
    return { success: true, error: null };
  } catch (error: any) {
    console.error('Error saving ride dispatch settings:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get user-specific dispatch settings preferences
 */
export async function getUserDispatchSettings(
  userId: string
): Promise<{ data: UserDispatchSettings | null, error: string | null }> {
  try {
    const { data: settingsData, error } = await supabase
      .from('user_settings')
      .select('setting_value')
      .eq('user_id', userId)
      .eq('setting_key', 'dispatch_preferences')
      .single();
    
    if (error && error.code !== 'PGRST116') {
      throw error;
    }
    
    // If no user settings, get default from system settings
    if (!settingsData) {
      const { data: defaultModeSetting } = await supabase
        .from('system_settings')
        .select('setting_value')
        .eq('setting_key', 'default_dispatch_mode')
        .single();
      
      const defaultSettings: UserDispatchSettings = {
        preferred_dispatch_mode: (defaultModeSetting?.setting_value || 'manual') as DispatchMode,
        auto_dispatch_threshold_minutes: 5,
        preferred_priority_factor: 'balanced'
      };
      
      return { data: defaultSettings, error: null };
    }
    
    return { 
      data: settingsData.setting_value as UserDispatchSettings, 
      error: null 
    };
  } catch (error: any) {
    console.error('Error fetching user dispatch settings:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Save user-specific dispatch settings preferences
 */
export async function saveUserDispatchSettings(
  userId: string,
  settings: UserDispatchSettings
): Promise<{ success: boolean, error: string | null }> {
  try {
    const { data: existingSettings, error: queryError } = await supabase
      .from('user_settings')
      .select('id')
      .eq('user_id', userId)
      .eq('setting_key', 'dispatch_preferences')
      .single();
    
    let error;
    
    if (existingSettings) {
      // Update existing settings
      ({ error } = await supabase
        .from('user_settings')
        .update({
          setting_value: settings,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSettings.id));
    } else {
      // Insert new settings
      ({ error } = await supabase
        .from('user_settings')
        .insert({
          user_id: userId,
          setting_key: 'dispatch_preferences',
          setting_value: settings
        }));
    }
    
    if (error) throw error;
    
    return { success: true, error: null };
  } catch (error: any) {
    console.error('Error saving user dispatch settings:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get appropriate dispatch mode based on ride details
 * (Implements business rules for hybrid mode)
 */
export async function getDispatchModeForRide(
  rideId: string
): Promise<DispatchMode> {
  try {
    // First check for ride-specific settings
    const { data: rideSettings } = await getRideDispatchSettings(rideId);
    
    if (rideSettings && rideSettings.dispatch_mode !== 'hybrid') {
      return rideSettings.dispatch_mode;
    }
    
    // If hybrid mode or no ride settings, we need to apply hybrid rules
    const { data: globalConfig } = await getGlobalDispatchConfig();
    
    if (!globalConfig) {
      return 'manual'; // Fall back to manual mode if no config found
    }
    
    // If global mode is not hybrid, use it
    if (globalConfig.global_dispatch_mode !== 'hybrid') {
      return globalConfig.global_dispatch_mode;
    }
    
    // Apply hybrid mode rules
    if (globalConfig.hybrid_rules && globalConfig.hybrid_rules.conditions) {
      // Get ride details
      const { data: ride } = await supabase
        .from('rides')
        .select('service_type, created_at')
        .eq('id', rideId)
        .single();
      
      if (ride) {
        const currentHour = new Date().getHours();
        const currentMinutes = new Date().getMinutes();
        const timeNow = `${currentHour.toString().padStart(2, '0')}:${currentMinutes.toString().padStart(2, '0')}`;
        
        // Check each condition in order
        for (const condition of globalConfig.hybrid_rules.conditions) {
          // If this is a fallback condition, use it
          if ('fallback' in condition) {
            return condition.mode as DispatchMode;
          }
          
          // Check if service type matches
          const serviceTypeMatches = !condition.service_type || 
            condition.service_type === ride.service_type;
          
          // Check if current time is within the specified range
          let timeInRange = true;
          if (condition.time_range) {
            const [start, end] = condition.time_range;
            timeInRange = timeNow >= start && timeNow <= end;
          }
          
          // If all conditions match, use this mode
          if (serviceTypeMatches && timeInRange) {
            return condition.mode as DispatchMode;
          }
        }
      }
    }
    
    // Default to manual if no rules match
    return 'manual';
  } catch (error) {
    console.error('Error determining dispatch mode for ride:', error);
    return 'manual'; // Fall back to manual mode on error
  }
} 
