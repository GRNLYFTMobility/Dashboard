'use server';

import { supabase } from '../lib/supabaseClient';
import { NotificationChannel, getRecipientInfo, notifyUser, getTemplate, processTemplate } from './notificationService';

export type BroadcastStrategy = 'all' | 'sequential' | 'parallel';
export type BroadcastStatus = 'queued' | 'in_progress' | 'completed' | 'failed';
export type DeliveryStatus = 'sent' | 'delivered' | 'failed' | 'read';

interface BroadcastConfig {
  radiusKm: number;
  maxDrivers?: number;
  channels: NotificationChannel[];
  fallbackDelay?: number; // Time in seconds to wait before trying fallback channel
  fallbackOrder?: NotificationChannel[]; // Order of channel fallbacks if primary fails
  messageTemplates?: {
    [key in NotificationChannel]?: string; // Template ID/name for each channel
  };
}

interface BroadcastResult {
  success: boolean;
  broadcastId?: string;
  notifiedCount: number;
  error?: string;
  channelStats: {
    [key in NotificationChannel]?: {
      attempted: number;
      successful: number;
    };
  };
}

interface NotificationDeliveryLog {
  id: string;
  broadcast_id: string;
  ride_id: string;
  driver_id: string;
  channel: NotificationChannel;
  status: DeliveryStatus;
  sent_at: string;
  delivered_at?: string;
  read_at?: string;
  failed_at?: string;
  error_message?: string;
}

/**
 * Create a broadcast log entry to track overall broadcast progress
 */
async function createBroadcastLog(
  rideId: string,
  strategy: BroadcastStrategy,
  config: BroadcastConfig
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('notification_broadcasts')
      .insert({
        ride_id: rideId,
        strategy,
        config,
        status: 'queued',
        started_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating broadcast log:', error);
      return null;
    }

    return data.id;
  } catch (error) {
    console.error('Error in createBroadcastLog:', error);
    return null;
  }
}

/**
 * Update broadcast log with results
 */
async function updateBroadcastLog(
  broadcastId: string,
  status: BroadcastStatus,
  notifiedCount: number,
  channelStats: Record<string, any>
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('notification_broadcasts')
      .update({
        status,
        completed_at: new Date().toISOString(),
        drivers_notified: notifiedCount,
        channel_stats: channelStats,
      })
      .eq('id', broadcastId);

    if (error) {
      console.error('Error updating broadcast log:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in updateBroadcastLog:', error);
    return false;
  }
}

/**
 * Log individual notification delivery attempt
 */
async function logNotificationDelivery(
  broadcastId: string,
  rideId: string,
  driverId: string,
  channel: NotificationChannel,
  status: DeliveryStatus,
  errorMessage?: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('notification_delivery_logs')
      .insert({
        broadcast_id: broadcastId,
        ride_id: rideId,
        driver_id: driverId,
        channel,
        status,
        sent_at: new Date().toISOString(),
        ...(status === 'failed' && {
          failed_at: new Date().toISOString(),
          error_message: errorMessage
        }),
        ...(status === 'delivered' && {
          delivered_at: new Date().toISOString()
        })
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error logging notification delivery:', error);
      return null;
    }

    return data.id;
  } catch (error) {
    console.error('Error in logNotificationDelivery:', error);
    return null;
  }
}

/**
 * Update delivery status for a notification
 */
export async function updateDeliveryStatus(
  deliveryId: string,
  status: DeliveryStatus,
  errorMessage?: string
): Promise<boolean> {
  try {
    const updates: Record<string, any> = { status };

    if (status === 'delivered') {
      updates.delivered_at = new Date().toISOString();
    } else if (status === 'read') {
      updates.read_at = new Date().toISOString();
    } else if (status === 'failed') {
      updates.failed_at = new Date().toISOString();
      updates.error_message = errorMessage;
    }

    const { error } = await supabase
      .from('notification_delivery_logs')
      .update(updates)
      .eq('id', deliveryId);

    if (error) {
      console.error('Error updating delivery status:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in updateDeliveryStatus:', error);
    return false;
  }
}

/**
 * Enhanced ride broadcasting with multi-channel support and tracking
 */
export async function broadcastRideToDrivers(
  rideId: string,
  latitude: number,
  longitude: number,
  config: Partial<BroadcastConfig> = {},
  strategy: BroadcastStrategy = 'sequential'
): Promise<BroadcastResult> {
  try {
    // Default configuration
    const broadcastConfig: BroadcastConfig = {
      radiusKm: config.radiusKm || 5,
      maxDrivers: config.maxDrivers,
      channels: config.channels || ['push'],
      fallbackDelay: config.fallbackDelay || 30, // 30 seconds default
      fallbackOrder: config.fallbackOrder || ['push', 'sms', 'email'],
      messageTemplates: config.messageTemplates || {}
    };

    // Create broadcast log
    const broadcastId = await createBroadcastLog(rideId, strategy, broadcastConfig);
    if (!broadcastId) {
      return {
        success: false,
        notifiedCount: 0,
        error: 'Failed to create broadcast log',
        channelStats: {}
      };
    }

    // Fetch ride details
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select(`
        id, 
        pickup_address, 
        dropoff_address, 
        service_type,
        fare,
        estimated_distance,
        estimated_duration,
        riders:rider_id(full_name, id)
      `)
      .eq('id', rideId)
      .single();

    if (rideError || !ride) {
      console.error('Error fetching ride details:', rideError);
      await updateBroadcastLog(broadcastId, 'failed', 0, {});
      return {
        success: false,
        broadcastId,
        notifiedCount: 0,
        error: 'Failed to fetch ride details',
        channelStats: {}
      };
    }

    // Find nearby available drivers with matching service type
    const { data: drivers, error: driversError } = await supabase.rpc('find_nearby_drivers', {
      p_latitude: latitude,
      p_longitude: longitude,
      p_radius_km: broadcastConfig.radiusKm,
      p_service_type: ride.service_type
    });

    if (driversError) {
      console.error('Error finding nearby drivers:', driversError);
      await updateBroadcastLog(broadcastId, 'failed', 0, {});
      return {
        success: false,
        broadcastId,
        notifiedCount: 0,
        error: 'Failed to find nearby drivers',
        channelStats: {}
      };
    }

    if (!drivers || drivers.length === 0) {
      
      await updateBroadcastLog(broadcastId, 'completed', 0, {});
      return {
        success: true,
        broadcastId,
        notifiedCount: 0,
        channelStats: {}
      };
    }

    // Limit number of drivers if configured
    const targetDrivers = broadcastConfig.maxDrivers 
      ? drivers.slice(0, broadcastConfig.maxDrivers) 
      : drivers;

    // Track notification stats
    let notifiedCount = 0;
    const channelStats: Record<NotificationChannel, { attempted: number; successful: number }> = {
      push: { attempted: 0, successful: 0 },
      sms: { attempted: 0, successful: 0 },
      email: { attempted: 0, successful: 0 }
    };

    // Update broadcast status to in progress
    await supabase
      .from('notification_broadcasts')
      .update({ status: 'in_progress' })
      .eq('id', broadcastId);

    // Prepare common notification variables
    const variables = {
      pickup_address: ride.pickup_address,
      dropoff_address: ride.dropoff_address,
      service_type: ride.service_type,
      fare: ride.fare ? `₹${ride.fare}` : 'TBD',
      estimated_distance: ride.estimated_distance ? `${ride.estimated_distance}km` : 'TBD',
      estimated_duration: ride.estimated_duration ? `${Math.round(ride.estimated_duration / 60)} mins` : 'TBD',
      ride_id: rideId,
      rider_name: getRiderName(ride.riders)
    };

    // Process notifications based on strategy
    if (strategy === 'sequential') {
      // Sequential: Process one driver at a time
      for (const driver of targetDrivers) {
        const success = await notifyDriverWithFallback(
          broadcastId,
          rideId,
          driver,
          variables,
          broadcastConfig
        );

        if (success) {
          notifiedCount++;
        }
      }
    } else {
      // Parallel: Process all drivers at once
      const notifications = targetDrivers.map((driver: { id: string; distance: number }) =>
        notifyDriverWithFallback(
          broadcastId,
          rideId,
          driver,
          variables,
          broadcastConfig
        )
      );

      const results = await Promise.all(notifications);
      notifiedCount = results.filter(success => success).length;
    }

    // Get channel stats from logs
    const { data: deliveryLogs } = await supabase
      .from('notification_delivery_logs')
      .select('channel, status')
      .eq('broadcast_id', broadcastId);

    if (deliveryLogs) {
      // Reset channel stats
      Object.keys(channelStats).forEach(channel => {
        channelStats[channel as NotificationChannel] = { attempted: 0, successful: 0 };
      });

      // Count from actual logs
      deliveryLogs.forEach(log => {
        const channel = log.channel as NotificationChannel;
        channelStats[channel].attempted += 1;
        if (log.status === 'delivered' || log.status === 'read') {
          channelStats[channel].successful += 1;
        }
      });
    }

    // Update broadcast log with final status
    await updateBroadcastLog(
      broadcastId,
      'completed', 
      notifiedCount,
      channelStats
    );

    // Record the ride broadcast in the standard broadcast table for backward compatibility
    for (const driver of targetDrivers) {
      try {
        // First check if record exists
        const { data: existing } = await supabase
          .from('ride_broadcasts')
          .select('*')
          .eq('ride_id', rideId)
          .eq('driver_id', driver.id)
          .maybeSingle();
          
        // Only insert if it doesn't exist
        if (!existing) {
          await supabase
            .from('ride_broadcasts')
            .insert({
              ride_id: rideId,
              driver_id: driver.id,
              status: 'sent'
            });
        }
      } catch (error) {
        // Ignore errors with broadcast recording
        console.error('Error recording broadcast:', error);
      }
    }

    return {
      success: true,
      broadcastId,
      notifiedCount,
      channelStats
    };
  } catch (error) {
    console.error('Error broadcasting ride:', error);
    return {
      success: false,
      notifiedCount: 0,
      error: (error as Error).message,
      channelStats: {}
    };
  }
}

/**
 * Notify a driver about a ride request with fallback to other channels
 */
async function notifyDriverWithFallback(
  broadcastId: string,
  rideId: string,
  driver: { id: string; distance: number },
  variables: Record<string, any>,
  config: BroadcastConfig
): Promise<boolean> {
  try {
    // Add driver-specific details to variables
    const driverVariables = {
      ...variables,
      distance_km: Math.round(driver.distance * 10) / 10 // Round to 1 decimal place
    };

    // Get recipient info
    const recipientInfo = await getRecipientInfo(driver.id, 'driver');
    if (!recipientInfo) {
      return false;
    }

    // Try channels in priority order (either configured or default)
    const channelsToTry = config.fallbackOrder || ['push', 'sms', 'email'];
    
    // Only try channels that are enabled in the config
    const enabledChannels = channelsToTry.filter(
      channel => config.channels.includes(channel)
    );

    if (enabledChannels.length === 0) {
      return false;
    }

    // Try primary channel first
    const primaryChannel = enabledChannels[0];
    const primaryTemplate = config.messageTemplates?.[primaryChannel] || 'new_ride_request';
    
    // Log the attempt
    const deliveryLogId = await logNotificationDelivery(
      broadcastId,
      rideId,
      driver.id,
      primaryChannel,
      'sent'
    );

    // Try to notify using primary channel
    const { success, channels } = await notifyUser(
      recipientInfo,
      primaryTemplate,
      driverVariables,
      [primaryChannel] // Only use primary channel first
    );

    // Update delivery log with result
    if (deliveryLogId) {
      await updateDeliveryStatus(
        deliveryLogId,
        channels[primaryChannel] ? 'delivered' : 'failed',
        channels[primaryChannel] ? undefined : 'Primary channel delivery failed'
      );
    }

    // If primary succeeded, we're done
    if (success) {
      return true;
    }

    // If primary channel failed, try fallbacks sequentially
    for (let i = 1; i < enabledChannels.length; i++) {
      const fallbackChannel = enabledChannels[i];
      
      // Wait configured delay before trying fallback
      if (config.fallbackDelay !== undefined && config.fallbackDelay > 0) {
        const delayMs = config.fallbackDelay * 1000;
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }

      // Check if driver has become inactive before trying fallback
      const { data: driverStatus } = await supabase
        .from('drivers')
        .select('is_online, status')
        .eq('id', driver.id)
        .single();

      // Skip fallback if driver is offline or not active anymore
      if (!driverStatus || !driverStatus.is_online || driverStatus.status !== 'active') {
        continue;
      }

      // Log fallback attempt
      const fallbackLogId = await logNotificationDelivery(
        broadcastId,
        rideId,
        driver.id,
        fallbackChannel,
        'sent'
      );

      // Get appropriate template for this channel
      const fallbackTemplate = config.messageTemplates?.[fallbackChannel] || 'new_ride_request';

      // Try fallback notification
      const { success: fallbackSuccess, channels: fallbackChannels } = await notifyUser(
        recipientInfo,
        fallbackTemplate,
        driverVariables,
        [fallbackChannel]
      );

      // Update delivery log
      if (fallbackLogId) {
        await updateDeliveryStatus(
          fallbackLogId,
          fallbackChannels[fallbackChannel] ? 'delivered' : 'failed',
          fallbackChannels[fallbackChannel] ? undefined : `${fallbackChannel} fallback delivery failed`
        );
      }

      // If any fallback succeeded, return true
      if (fallbackSuccess) {
        return true;
      }
    }

    // All channels failed
    return false;
  } catch (error) {
    console.error('Error in notifyDriverWithFallback:', error);
    return false;
  }
}

/**
 * Get active templates available for ride broadcasting
 */
export async function getBroadcastTemplates(): Promise<Record<NotificationChannel, string[]>> {
  try {
    const { data: templates, error } = await supabase
      .from('notification_templates')
      .select('name, type')
      .filter('name', 'ilike', '%ride%')
      .order('name');

    if (error) {
      console.error('Error fetching broadcast templates:', error);
      return { push: [], sms: [], email: [] };
    }

    // Group templates by channel
    const result: Record<NotificationChannel, string[]> = {
      push: [],
      sms: [],
      email: []
    };

    templates.forEach(template => {
      const channel = template.type as NotificationChannel;
      if (result[channel]) {
        result[channel].push(template.name);
      }
    });

    return result;
  } catch (error) {
    console.error('Error in getBroadcastTemplates:', error);
    return { push: [], sms: [], email: [] };
  }
}

/**
 * Get notification delivery status and statistics for a broadcast
 */
export async function getBroadcastDeliveryStats(broadcastId: string): Promise<{
  totalDrivers: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  channelStats: Record<NotificationChannel, { delivered: number; read: number; failed: number }>;
}> {
  try {
    const { data: logs, error } = await supabase
      .from('notification_delivery_logs')
      .select('id, channel, status, driver_id')
      .eq('broadcast_id', broadcastId);

    if (error) {
      console.error('Error fetching delivery logs:', error);
      return {
        totalDrivers: 0,
        deliveredCount: 0,
        readCount: 0,
        failedCount: 0,
        channelStats: {
          push: { delivered: 0, read: 0, failed: 0 },
          sms: { delivered: 0, read: 0, failed: 0 },
          email: { delivered: 0, read: 0, failed: 0 }
        }
      };
    }

    // Count unique drivers notified
    const driverIds = new Set();
    if (logs) {
      logs.forEach(log => {
        if (log.driver_id) {
          driverIds.add(log.driver_id);
        }
      });
    }

    // Count by status and channel
    let deliveredCount = 0;
    let readCount = 0;
    let failedCount = 0;
    
    const channelStats: Record<NotificationChannel, { delivered: number; read: number; failed: number }> = {
      push: { delivered: 0, read: 0, failed: 0 },
      sms: { delivered: 0, read: 0, failed: 0 },
      email: { delivered: 0, read: 0, failed: 0 }
    };

    if (logs) {
      logs.forEach(log => {
        const channel = log.channel as NotificationChannel;
        
        if (log.status === 'delivered') {
          deliveredCount++;
          channelStats[channel].delivered++;
        } else if (log.status === 'read') {
          readCount++;
          channelStats[channel].read++;
        } else if (log.status === 'failed') {
          failedCount++;
          channelStats[channel].failed++;
        }
      });
    }

    return {
      totalDrivers: driverIds.size,
      deliveredCount,
      readCount,
      failedCount,
      channelStats
    };
  } catch (error) {
    console.error('Error in getBroadcastDeliveryStats:', error);
    return {
      totalDrivers: 0,
      deliveredCount: 0,
      readCount: 0,
      failedCount: 0,
      channelStats: {
        push: { delivered: 0, read: 0, failed: 0 },
        sms: { delivered: 0, read: 0, failed: 0 },
        email: { delivered: 0, read: 0, failed: 0 }
      }
    };
  }
}

/**
 * Helper to safely get rider name
 */
function getRiderName(riders: any): string {
  if (!riders) return 'Customer';
  
  // Handle case where riders is an array
  if (Array.isArray(riders)) {
    return riders[0]?.full_name || 'Customer';
  }
  
  // Handle case where riders is an object
  if (typeof riders === 'object') {
    return (riders as any).full_name || 'Customer';
  }
  
  return 'Customer';
} 
