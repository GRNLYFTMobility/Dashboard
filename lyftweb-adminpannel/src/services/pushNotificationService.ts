'use server';

import { supabase } from '../lib/supabaseClient';
import { sendPushNotification, getRecipientInfo, NotificationChannel } from './notificationService';

export type NotificationSegmentType = 'driver' | 'rider' | 'both';
export type SegmentFilterCriteria = {
  status?: 'active' | 'all' | 'new';
  regions?: string[];
  vehicle_types?: string[];
  languages?: string[];
};

export type ScheduledNotification = {
  id: string;
  title: string;
  body: string;
  channel: NotificationChannel;
  template_id?: string;
  variables?: Record<string, any>;
  target_type: 'all' | 'segment' | 'specific';
  target_segment?: {
    id?: string;
    user_type: NotificationSegmentType;
    filter_criteria: SegmentFilterCriteria;
  };
  recipient_ids?: string[];
  scheduled_at: string;
  sent_at?: string;
  status: 'scheduled' | 'sending' | 'completed' | 'failed' | 'cancelled';
  repeat_type?: 'none' | 'daily' | 'weekly' | 'monthly';
  repeat_config?: Record<string, any>;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type NotificationSegment = {
  id: string;
  name: string;
  description?: string;
  user_type: NotificationSegmentType;
  filter_criteria: SegmentFilterCriteria;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type DeliveryStats = {
  total: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
};

/**
 * Create a new notification segment
 */
export async function createNotificationSegment(
  name: string,
  userType: NotificationSegmentType,
  filterCriteria: SegmentFilterCriteria,
  description?: string,
  createdBy: string = 'system'
): Promise<{ success: boolean; segment_id?: string; error?: string }> {
  try {
    // Validate inputs
    if (!name || !userType || !filterCriteria) {
      return { success: false, error: 'Missing required fields' };
    }

    const { data, error } = await supabase
      .from('notification_segments')
      .insert({
        name,
        description,
        user_type: userType,
        filter_criteria: filterCriteria,
        created_by: createdBy
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating notification segment:', error);
      return { success: false, error: error.message };
    }

    return { success: true, segment_id: data.id };
  } catch (error) {
    console.error('Error in createNotificationSegment:', error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * Get all notification segments
 */
export async function getNotificationSegments(): Promise<NotificationSegment[]> {
  try {
    const { data, error } = await supabase
      .from('notification_segments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notification segments:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getNotificationSegments:', error);
    return [];
  }
}

/**
 * Schedule a notification to be sent later
 */
export async function scheduleNotification(
  title: string,
  body: string,
  channel: NotificationChannel,
  targetType: 'all' | 'segment' | 'specific',
  scheduledAt: Date,
  createdBy: string,
  templateId?: string,
  variables?: Record<string, any>,
  targetSegment?: {
    id?: string;
    user_type: NotificationSegmentType;
    filter_criteria: SegmentFilterCriteria;
  },
  recipientIds?: string[],
  repeatType: 'none' | 'daily' | 'weekly' | 'monthly' = 'none',
  repeatConfig?: Record<string, any>
): Promise<{ success: boolean; notification_id?: string; error?: string }> {
  try {
    // Validate inputs
    if (!title || !body || !channel || !targetType || !scheduledAt || !createdBy) {
      return { success: false, error: 'Missing required fields' };
    }

    // Validate target-specific required fields
    if (targetType === 'segment' && !targetSegment) {
      return { success: false, error: 'Target segment is required for segment targeting' };
    }

    if (targetType === 'specific' && (!recipientIds || recipientIds.length === 0)) {
      return { success: false, error: 'Recipient IDs are required for specific targeting' };
    }

    const { data, error } = await supabase
      .from('scheduled_notifications')
      .insert({
        title,
        body,
        channel,
        template_id: templateId,
        variables,
        target_type: targetType,
        target_segment: targetSegment,
        recipient_ids: recipientIds,
        scheduled_at: scheduledAt.toISOString(),
        status: 'scheduled',
        repeat_type: repeatType,
        repeat_config: repeatConfig,
        created_by: createdBy
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error scheduling notification:', error);
      return { success: false, error: error.message };
    }

    return { success: true, notification_id: data.id };
  } catch (error) {
    console.error('Error in scheduleNotification:', error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * Get scheduled notifications with optional filtering
 */
export async function getScheduledNotifications(
  status?: 'scheduled' | 'sending' | 'completed' | 'failed' | 'cancelled',
  channel?: NotificationChannel,
  limit: number = 50,
  offset: number = 0
): Promise<ScheduledNotification[]> {
  try {
    let query = supabase
      .from('scheduled_notifications')
      .select('*')
      .order('scheduled_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }

    if (channel) {
      query = query.eq('channel', channel);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching scheduled notifications:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getScheduledNotifications:', error);
    return [];
  }
}

/**
 * Update a scheduled notification's status
 */
export async function updateNotificationStatus(
  notificationId: string,
  status: 'scheduled' | 'sending' | 'completed' | 'failed' | 'cancelled'
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('scheduled_notifications')
      .update({
        status,
        updated_at: new Date().toISOString(),
        ...(status === 'completed' && { sent_at: new Date().toISOString() })
      })
      .eq('id', notificationId);

    if (error) {
      console.error('Error updating notification status:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in updateNotificationStatus:', error);
    return false;
  }
}

/**
 * Cancel a scheduled notification
 */
export async function cancelScheduledNotification(notificationId: string): Promise<boolean> {
  try {
    // Only allow cancellation if notification hasn't been sent yet
    const { error } = await supabase
      .from('scheduled_notifications')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', notificationId)
      .in('status', ['scheduled']);

    if (error) {
      console.error('Error cancelling notification:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in cancelScheduledNotification:', error);
    return false;
  }
}

/**
 * Send a notification immediately to specified targets
 */
export async function sendNotificationNow(
  title: string,
  body: string,
  channel: NotificationChannel,
  targetType: 'all' | 'segment' | 'specific',
  createdBy: string,
  data?: Record<string, any>,
  targetSegment?: {
    id?: string;
    user_type: NotificationSegmentType;
    filter_criteria: SegmentFilterCriteria;
  },
  recipientIds?: string[]
): Promise<{ success: boolean; notified_count: number; error?: string }> {
  try {
    // Create a scheduled notification with current time
    const { success, notification_id, error } = await scheduleNotification(
      title,
      body,
      channel,
      targetType,
      new Date(),
      createdBy,
      undefined,
      data,
      targetSegment,
      recipientIds
    );

    if (!success || !notification_id) {
      return { success: false, notified_count: 0, error: error || 'Failed to create notification' };
    }

    // Process the notification immediately
    const result = await processScheduledNotification(notification_id);
    
    return {
      success: result.success,
      notified_count: result.notified_count,
      error: result.error
    };
  } catch (error) {
    console.error('Error in sendNotificationNow:', error);
    return { success: false, notified_count: 0, error: (error as Error).message };
  }
}

/**
 * Process a scheduled notification and send it to recipients
 */
export async function processScheduledNotification(
  notificationId: string
): Promise<{ success: boolean; notified_count: number; error?: string }> {
  try {
    // Get notification details
    const { data: notification, error: fetchError } = await supabase
      .from('scheduled_notifications')
      .select('*')
      .eq('id', notificationId)
      .single();

    if (fetchError || !notification) {
      console.error('Error fetching notification:', fetchError);
      return { success: false, notified_count: 0, error: 'Notification not found' };
    }

    // Update status to sending
    await updateNotificationStatus(notificationId, 'sending');

    let recipientCount = 0;
    let successCount = 0;
    
    // Process based on target type
    if (notification.target_type === 'all') {
      // Send to all users
      const { data: drivers } = await supabase
        .from('push_tokens')
        .select('token, user_id')
        .eq('user_type', 'driver');
        
      const { data: riders } = await supabase
        .from('push_tokens')
        .select('token, user_id')
        .eq('user_type', 'rider');
      
      const tokens = [...(drivers || []), ...(riders || [])];
      recipientCount = tokens.length;
      
      if (tokens.length > 0) {
        // Group tokens by user for tracking
        const userTokens: Record<string, string[]> = {};
        
        tokens.forEach(item => {
          if (!userTokens[item.user_id]) {
            userTokens[item.user_id] = [];
          }
          userTokens[item.user_id].push(item.token);
        });
        
        // Process in batches of 1000 tokens
        const batchSize = 1000;
        const tokenList = tokens.map(t => t.token);
        
        for (let i = 0; i < tokenList.length; i += batchSize) {
          const batchTokens = tokenList.slice(i, i + batchSize);
          
          const success = await sendPushNotification(batchTokens, {
            title: notification.title,
            body: notification.body,
            data: {
              notification_id: notificationId,
              ...notification.variables
            }
          });
          
          if (success) {
            successCount += batchTokens.length;
          }
          
          // Log delivery attempts
          await logDeliveryAttempts(notification, userTokens, batchTokens);
        }
      }
    } else if (notification.target_type === 'segment' && notification.target_segment) {
      // Get users matching segment
      let usersList: { user_id: string; user_type: string; push_tokens: string[] }[] = [];
      
      if (notification.target_segment.id) {
        // Use stored segment
        const { data: users } = await supabase.rpc('get_users_in_segment', {
          segment_id: notification.target_segment.id
        });
        
        usersList = users || [];
      } else {
        // Use inline segment criteria
        const criteria = notification.target_segment.filter_criteria;
        const userType = notification.target_segment.user_type;
        
        if (userType === 'driver' || userType === 'both') {
          const { data: drivers } = await getDriversBySegmentCriteria(criteria);
          usersList = [...usersList, ...(drivers || [])];
        }
        
        if (userType === 'rider' || userType === 'both') {
          const { data: riders } = await getRidersBySegmentCriteria(criteria);
          usersList = [...usersList, ...(riders || [])];
        }
      }
      
      // Process users
      for (const user of usersList) {
        if (user.push_tokens && user.push_tokens.length > 0) {
          recipientCount += user.push_tokens.length;
          
          const success = await sendPushNotification(user.push_tokens, {
            title: notification.title,
            body: notification.body,
            data: {
              notification_id: notificationId,
              ...notification.variables
            }
          });
          
          if (success) {
            successCount += user.push_tokens.length;
          }
          
          // Log delivery attempt
          await logNotificationDelivery(
            notificationId,
            user.user_id,
            user.user_type as 'driver' | 'rider',
            'push',
            user.push_tokens,
            success ? 'sent' : 'failed'
          );
        }
      }
    } else if (notification.target_type === 'specific' && notification.recipient_ids) {
      // Send to specific recipients
      // Get user type (driver or rider) for each recipient
      for (const userId of notification.recipient_ids) {
        // Check if driver
        const { data: driver } = await supabase
          .from('drivers')
          .select('id')
          .eq('id', userId)
          .maybeSingle();
          
        // Check if rider
        const { data: rider } = await supabase
          .from('riders')
          .select('id')
          .eq('id', userId)
          .maybeSingle();
          
        const userType = driver ? 'driver' : (rider ? 'rider' : null);
        
        if (userType) {
          const recipient = await getRecipientInfo(userId, userType);
          
          if (recipient && recipient.push_tokens && recipient.push_tokens.length > 0) {
            recipientCount += recipient.push_tokens.length;
            
            const success = await sendPushNotification(recipient.push_tokens, {
              title: notification.title,
              body: notification.body,
              data: {
                notification_id: notificationId,
                ...notification.variables
              }
            });
            
            if (success) {
              successCount += recipient.push_tokens.length;
            }
            
            // Log delivery attempt
            await logNotificationDelivery(
              notificationId,
              userId,
              userType,
              'push',
              recipient.push_tokens,
              success ? 'sent' : 'failed'
            );
          }
        }
      }
    }
    
    // Update notification status
    await updateNotificationStatus(
      notificationId, 
      recipientCount > 0 ? 'completed' : 'failed'
    );
    
    // Schedule the next occurrence if this is a recurring notification
    if (notification.repeat_type && notification.repeat_type !== 'none') {
      await scheduleNextRecurrence(notification);
    }
    
    return {
      success: true,
      notified_count: successCount
    };
  } catch (error) {
    console.error('Error processing scheduled notification:', error);
    
    // Update status to failed
    await updateNotificationStatus(notificationId, 'failed');
    
    return {
      success: false,
      notified_count: 0,
      error: (error as Error).message
    };
  }
}

/**
 * Get delivery statistics for a notification
 */
export async function getNotificationDeliveryStats(
  notificationId: string
): Promise<DeliveryStats> {
  try {
    // Get all delivery statuses for this notification
    const { data, error } = await supabase
      .from('notification_deliveries')
      .select('status')
      .eq('scheduled_notification_id', notificationId);

    if (error) {
      console.error('Error fetching delivery stats:', error);
      return { total: 0, sent: 0, delivered: 0, read: 0, failed: 0 };
    }

    const stats: DeliveryStats = {
      total: data.length,
      sent: 0,
      delivered: 0,
      read: 0,
      failed: 0
    };

    // Count occurrences of each status
    data.forEach(item => {
      switch (item.status) {
        case 'sent':
          stats.sent += 1;
          break;
        case 'delivered':
          stats.delivered += 1;
          break;
        case 'read':
          stats.read += 1;
          break;
        case 'failed':
          stats.failed += 1;
          break;
      }
    });

    return stats;
  } catch (error) {
    console.error('Error in getNotificationDeliveryStats:', error);
    return { total: 0, sent: 0, delivered: 0, read: 0, failed: 0 };
  }
}

/**
 * Log notification delivery attempt
 */
async function logNotificationDelivery(
  notificationId: string,
  userId: string,
  userType: 'driver' | 'rider',
  channel: NotificationChannel,
  recipientIdentifiers: string[],
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed',
  errorMessage?: string
): Promise<void> {
  try {
    const deliveries = recipientIdentifiers.map(identifier => ({
      scheduled_notification_id: notificationId,
      user_id: userId,
      user_type: userType,
      channel,
      recipient_identifier: identifier,
      status,
      error_message: errorMessage,
      sent_at: new Date().toISOString()
    }));

    await supabase.from('notification_deliveries').insert(deliveries);
  } catch (error) {
    console.error('Error logging notification delivery:', error);
  }
}

/**
 * Log delivery attempts for multiple users
 */
async function logDeliveryAttempts(
  notification: any,
  userTokens: Record<string, string[]>,
  batchTokens: string[]
): Promise<void> {
  try {
    // Define type for delivery records
    type DeliveryRecord = {
      scheduled_notification_id: string;
      user_id: string;
      user_type: 'driver' | 'rider';
      channel: 'push';
      recipient_identifier: string;
      status: string;
      sent_at: string;
    };
    
    const deliveries: DeliveryRecord[] = [];
    
    // Find which users these tokens belong to
    for (const [userId, tokens] of Object.entries(userTokens)) {
      const userTokensInBatch = tokens.filter(token => batchTokens.includes(token));
      
      if (userTokensInBatch.length > 0) {
        // Determine user type
        const { data: driver } = await supabase
          .from('drivers')
          .select('id')
          .eq('id', userId)
          .maybeSingle();
        
        const userType = driver ? 'driver' : 'rider';
        
        // Add delivery records for this user's tokens
        userTokensInBatch.forEach(token => {
          deliveries.push({
            scheduled_notification_id: notification.id,
            user_id: userId,
            user_type: userType,
            channel: 'push',
            recipient_identifier: token,
            status: 'sent',
            sent_at: new Date().toISOString()
          });
        });
      }
    }
    
    if (deliveries.length > 0) {
      await supabase.from('notification_deliveries').insert(deliveries);
    }
  } catch (error) {
    console.error('Error logging batch delivery attempts:', error);
  }
}

/**
 * Get drivers matching segment criteria
 */
async function getDriversBySegmentCriteria(criteria: SegmentFilterCriteria) {
  try {
    let query = supabase
      .from('drivers')
      .select(`
        id,
        push_tokens:push_tokens(token)
      `);
    
    // Apply status filter
    if (criteria.status === 'active') {
      query = query.eq('status', 'active').eq('is_online', true);
    } else if (criteria.status === 'new') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      query = query.gte('created_at', thirtyDaysAgo.toISOString());
    }
    
    // Apply region filter
    if (criteria.regions && criteria.regions.length > 0) {
      query = query.in('region', criteria.regions);
    }
    
    // Apply language filter
    if (criteria.languages && criteria.languages.length > 0) {
      query = query.in('preferred_language', criteria.languages);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching drivers by segment:', error);
      return { data: [] };
    }
    
    // Format the data with push tokens as an array
    return {
      data: data.map(driver => ({
        user_id: driver.id,
        user_type: 'driver',
        push_tokens: driver.push_tokens?.map((t: any) => t.token) || []
      }))
    };
  } catch (error) {
    console.error('Error in getDriversBySegmentCriteria:', error);
    return { data: [] };
  }
}

/**
 * Get riders matching segment criteria
 */
async function getRidersBySegmentCriteria(criteria: SegmentFilterCriteria) {
  try {
    let query = supabase
      .from('riders')
      .select(`
        id,
        push_tokens:push_tokens(token)
      `);
    
    // Apply status filter
    if (criteria.status === 'active') {
      // Active riders have taken rides in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // Join with rides table to find active riders
      const { data: activeRiderIds } = await supabase
        .from('rides')
        .select('rider_id')
        .gte('created_at', thirtyDaysAgo.toISOString());
      
      // Manually filter unique rider_ids
      const uniqueRiderIds = activeRiderIds ? 
        [...new Set(activeRiderIds.map((r: { rider_id: string }) => r.rider_id))] : 
        [];
      
      if (uniqueRiderIds.length > 0) {
        query = query.in('id', uniqueRiderIds);
      } else {
        return { data: [] }; // No active riders
      }
    } else if (criteria.status === 'new') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      query = query.gte('created_at', thirtyDaysAgo.toISOString());
    }
    
    // Apply region filter
    if (criteria.regions && criteria.regions.length > 0) {
      query = query.in('region', criteria.regions);
    }
    
    // Apply language filter
    if (criteria.languages && criteria.languages.length > 0) {
      query = query.in('preferred_language', criteria.languages);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching riders by segment:', error);
      return { data: [] };
    }
    
    // Format the data with push tokens as an array
    return {
      data: data.map(rider => ({
        user_id: rider.id,
        user_type: 'rider',
        push_tokens: rider.push_tokens?.map((t: any) => t.token) || []
      }))
    };
  } catch (error) {
    console.error('Error in getRidersBySegmentCriteria:', error);
    return { data: [] };
  }
}

/**
 * Schedule the next occurrence of a recurring notification
 */
async function scheduleNextRecurrence(notification: any): Promise<void> {
  try {
    if (!notification.repeat_type || notification.repeat_type === 'none') {
      return;
    }
    
    let nextDate = new Date(notification.scheduled_at);
    
    // Calculate next occurrence date
    switch (notification.repeat_type) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
    }
    
    // Schedule the next occurrence
    await supabase
      .from('scheduled_notifications')
      .insert({
        title: notification.title,
        body: notification.body,
        channel: notification.channel,
        template_id: notification.template_id,
        variables: notification.variables,
        target_type: notification.target_type,
        target_segment: notification.target_segment,
        recipient_ids: notification.recipient_ids,
        scheduled_at: nextDate.toISOString(),
        status: 'scheduled',
        repeat_type: notification.repeat_type,
        repeat_config: notification.repeat_config,
        created_by: notification.created_by
      });
  } catch (error) {
    console.error('Error scheduling next recurrence:', error);
  }
}

/**
 * Update notification delivery status (for webhook callbacks)
 */
export async function updateDeliveryStatus(
  token: string,
  notificationId: string,
  status: 'delivered' | 'read' | 'failed',
  errorMessage?: string
): Promise<boolean> {
  try {
    const updates: Record<string, any> = { status };
    
    if (status === 'delivered') {
      updates.delivered_at = new Date().toISOString();
    } else if (status === 'read') {
      updates.read_at = new Date().toISOString();
    } else if (status === 'failed' && errorMessage) {
      updates.error_message = errorMessage;
    }
    
    const { error } = await supabase
      .from('notification_deliveries')
      .update(updates)
      .eq('scheduled_notification_id', notificationId)
      .eq('recipient_identifier', token);
    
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
 * Get user notification preferences
 */
export async function getUserNotificationPreferences(
  userId: string,
  userType: 'driver' | 'rider'
): Promise<Record<string, Record<NotificationChannel, boolean>>> {
  try {
    const { data, error } = await supabase
      .from('user_notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .eq('user_type', userType);
    
    if (error) {
      console.error('Error fetching user notification preferences:', error);
      return {};
    }
    
    // Group by notification type
    const preferences: Record<string, Record<NotificationChannel, boolean>> = {};
    
    data.forEach(pref => {
      if (!preferences[pref.notification_type]) {
        preferences[pref.notification_type] = {
          push: true,
          sms: true, 
          email: true
        };
      }
      
      preferences[pref.notification_type][pref.channel as NotificationChannel] = pref.enabled;
    });
    
    return preferences;
  } catch (error) {
    console.error('Error in getUserNotificationPreferences:', error);
    return {};
  }
}

/**
 * Update user notification preference
 */
export async function updateUserNotificationPreference(
  userId: string,
  userType: 'driver' | 'rider',
  notificationType: string,
  channel: NotificationChannel,
  enabled: boolean
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('user_notification_preferences')
      .upsert({
        user_id: userId,
        user_type: userType,
        notification_type: notificationType,
        channel,
        enabled,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,user_type,channel,notification_type'
      });
    
    if (error) {
      console.error('Error updating user notification preference:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error in updateUserNotificationPreference:', error);
    return false;
  }
} 
