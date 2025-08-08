'use server';

import { supabase } from '@/lib/supabaseClient';

// Notification types
export type NotificationChannel = 'push' | 'sms' | 'email';

export type NotificationTemplate = {
  id: string;
  name: string;
  subject?: string;
  body: string;
  type: NotificationChannel;
  created_at: string;
  updated_at: string;
};

export type NotificationPayload = {
  title: string;
  body: string;
  data?: Record<string, any>;
};

export type PushToken = {
  id: string;
  user_id: string;
  user_type: 'driver' | 'rider';
  token: string;
  device_type: 'ios' | 'android' | 'web';
  created_at: string;
  updated_at: string;
};

// User contact information for notifications
export type RecipientInfo = {
  id: string;
  email?: string;
  phone?: string;
  push_tokens?: string[]; // FCM tokens
  user_type: 'driver' | 'rider';
};

// Helper function to log errors in development
const logError = (message: string, error: any) => {
  if (process.env.NODE_ENV !== 'production') {
    console.error(message, error);
  }
};

// Helper function to log info in development
const logInfo = (message: string, data?: any) => {
  if (process.env.NODE_ENV !== 'production') {
    if (data) {
      
    } else {
      
    }
  }
};

/**
 * Fetches a notification template by name
 */
export async function getTemplate(name: string, type: NotificationChannel): Promise<NotificationTemplate | null> {
  const { data, error } = await supabase
    .from('notification_templates')
    .select('*')
    .eq('name', name)
    .eq('type', type)
    .single();
  
  if (error) {
    logError('Error fetching notification template:', error);
    return null;
  }
  
  return data;
}

/**
 * Processes template string with variable replacements
 */
export async function processTemplate(template: string, variables: Record<string, any>): Promise<string> {
  return template.replace(/\{\{(.*?)\}\}/g, (match, variable) => {
    const trimmedVar = variable.trim();
    return variables[trimmedVar] || match;
  });
}

/**
 * Gets user's contact info for notifications
 */
export async function getRecipientInfo(userId: string, userType: 'driver' | 'rider'): Promise<RecipientInfo | null> {
  const table = userType === 'driver' ? 'drivers' : 'riders';
  
  // Get basic contact info
  const { data: userData, error: userError } = await supabase
    .from(table)
    .select('id, email, phone')
    .eq('id', userId)
    .single();
  
  if (userError) {
    logError(`Error fetching ${userType} info:`, userError);
    return null;
  }
  
  // Get push tokens for the user
  const { data: tokensData, error: tokensError } = await supabase
    .from('push_tokens')
    .select('token')
    .eq('user_id', userId)
    .eq('user_type', userType);
  
  if (tokensError) {
    logError('Error fetching push tokens:', tokensError);
  }
  
  return {
    id: userData.id,
    email: userData.email,
    phone: userData.phone,
    push_tokens: tokensData?.map(t => t.token) || [],
    user_type: userType
  };
}

/**
 * Sends a push notification
 */
export async function sendPushNotification(
  tokens: string[], 
  notification: NotificationPayload
): Promise<boolean> {
  if (!tokens.length) return false;
  
  try {
    // Here you would integrate with your push notification service
    // Example: Firebase Cloud Messaging (FCM)
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${process.env.FIREBASE_SERVER_KEY}`
      },
      body: JSON.stringify({
        registration_ids: tokens,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {}
      })
    });
    
    const result = await response.json();
    
    // Log notification for audit purposes
    await supabase.from('notifications_log').insert({
      channel: 'push',
      recipient_ids: tokens,
      title: notification.title,
      body: notification.body,
      status: response.ok ? 'sent' : 'failed',
      response: JSON.stringify(result)
    });
    
    return response.ok;
  } catch (error) {
    logError('Error sending push notification:', error);
    
    // Log error
    await supabase.from('notifications_log').insert({
      channel: 'push',
      recipient_ids: tokens,
      title: notification.title,
      body: notification.body,
      status: 'failed',
      response: JSON.stringify({ error: (error as Error).message })
    });
    
    return false;
  }
}

/**
 * Sends an SMS notification
 */
export async function sendSmsNotification(
  phoneNumber: string,
  message: string
): Promise<boolean> {
  if (!phoneNumber) return false;
  
  try {
    // Here you would integrate with your SMS provider
    // Example: Twilio
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64')
      },
      body: new URLSearchParams({
        To: phoneNumber,
        From: fromNumber || '',
        Body: message
      }).toString()
    });
    
    const result = await response.json();
    
    // Log notification for audit purposes
    await supabase.from('notifications_log').insert({
      channel: 'sms',
      recipient_ids: [phoneNumber],
      body: message,
      status: response.ok ? 'sent' : 'failed',
      response: JSON.stringify(result)
    });
    
    return response.ok;
  } catch (error) {
    logError('Error sending SMS notification:', error);
    
    // Log error
    await supabase.from('notifications_log').insert({
      channel: 'sms',
      recipient_ids: [phoneNumber],
      body: message,
      status: 'failed',
      response: JSON.stringify({ error: (error as Error).message })
    });
    
    return false;
  }
}

/**
 * Sends an email notification
 */
export async function sendEmailNotification(
  email: string,
  subject: string,
  htmlContent: string
): Promise<boolean> {
  if (!email) return false;
  
  try {
    // Here you would integrate with your email provider
    // Example: SendGrid
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`
      },
      body: JSON.stringify({
        personalizations: [
          {
            to: [{ email }]
          }
        ],
        from: { email: process.env.EMAIL_FROM || 'noreply@lyftindia.com' },
        subject,
        content: [
          {
            type: 'text/html',
            value: htmlContent
          }
        ]
      })
    });
    
    // Log notification for audit purposes
    await supabase.from('notifications_log').insert({
      channel: 'email',
      recipient_ids: [email],
      title: subject,
      body: htmlContent,
      status: response.ok ? 'sent' : 'failed',
      response: JSON.stringify({ status: response.status })
    });
    
    return response.ok;
  } catch (error) {
    logError('Error sending email notification:', error);
    
    // Log error
    await supabase.from('notifications_log').insert({
      channel: 'email',
      recipient_ids: [email],
      title: subject,
      body: htmlContent,
      status: 'failed',
      response: JSON.stringify({ error: (error as Error).message })
    });
    
    return false;
  }
}

/**
 * Notify a recipient through one or more channels
 */
export async function notifyUser(
  recipient: RecipientInfo,
  templateName: string,
  variables: Record<string, any> = {},
  channels: NotificationChannel[] = ['push', 'sms', 'email']
): Promise<{ success: boolean; channels: Record<NotificationChannel, boolean> }> {
  const results: Record<NotificationChannel, boolean> = {
    push: false,
    sms: false,
    email: false
  };
  
  // Process push notification
  if (channels.includes('push') && recipient.push_tokens?.length) {
    const pushTemplate = await getTemplate(templateName, 'push');
    
    if (pushTemplate) {
      const title = await processTemplate(pushTemplate.subject || 'Lyft India', variables);
      const body = await processTemplate(pushTemplate.body, variables);
      
      results.push = await sendPushNotification(recipient.push_tokens, {
        title,
        body,
        data: variables
      });
    }
  }
  
  // Process SMS notification
  if (channels.includes('sms') && recipient.phone) {
    const smsTemplate = await getTemplate(templateName, 'sms');
    
    if (smsTemplate) {
      const message = await processTemplate(smsTemplate.body, variables);
      results.sms = await sendSmsNotification(recipient.phone, message);
    }
  }
  
  // Process email notification
  if (channels.includes('email') && recipient.email) {
    const emailTemplate = await getTemplate(templateName, 'email');
    
    if (emailTemplate) {
      const subject = await processTemplate(emailTemplate.subject || 'Lyft India Notification', variables);
      const body = await processTemplate(emailTemplate.body, variables);
      results.email = await sendEmailNotification(recipient.email, subject, body);
    }
  }
  
  // If any channel was successful, return true
  const success = Object.values(results).some(result => result);
  
  return { success, channels: results };
}

/**
 * Broadcast a ride notification to nearby drivers
 */
export async function broadcastRideToDrivers(
  rideId: string,
  latitude: number,
  longitude: number,
  radiusKm: number = 5
): Promise<number> {
  // Fetch ride details
  const { data: ride, error: rideError } = await supabase
    .from('rides')
    .select(`
      id, 
      pickup_address, 
      dropoff_address, 
      service_type,
      riders:rider_id(full_name, id)
    `)
    .eq('id', rideId)
    .single();
  
  if (rideError || !ride) {
    logError('Error fetching ride details:', rideError);
    return 0;
  }
  
  // Find nearby available drivers with matching service type
  const { data: drivers, error: driversError } = await supabase.rpc('find_nearby_drivers', {
    p_latitude: latitude,
    p_longitude: longitude,
    p_radius_km: radiusKm,
    p_service_type: ride.service_type
  });
  
  if (driversError) {
    logError('Error finding nearby drivers:', driversError);
    return 0;
  }
  
  if (!drivers || drivers.length === 0) {
    logInfo('No nearby drivers found for ride:', rideId);
    return 0;
  }
  
  // Get drivers' contact information
  let notifiedCount = 0;
  
  for (const driver of drivers) {
    const recipientInfo = await getRecipientInfo(driver.id, 'driver');
    
    if (recipientInfo) {
      const variables = {
        pickup_address: ride.pickup_address,
        dropoff_address: ride.dropoff_address,
        service_type: ride.service_type,
        distance_km: Math.round(driver.distance * 10) / 10, // Round to 1 decimal place
        ride_id: rideId,
        rider_name: getRiderName(ride.riders)
      };
      
      const { success } = await notifyUser(
        recipientInfo, 
        'new_ride_request', 
        variables, 
        ['push'] // Only send push notifications
      );
      
      if (success) {
        notifiedCount++;
        
        // Insert a record of this ride broadcast to the driver
        await supabase.from('ride_broadcasts').insert({
          ride_id: rideId,
          driver_id: driver.id,
          status: 'sent'
        });
      }
    }
  }
  
  return notifiedCount;
}

/**
 * Notify driver about ride assignment
 */
export async function notifyRideAssignment(
  rideId: string,
  driverId: string
): Promise<boolean> {
  // Fetch ride details
  const { data: ride, error: rideError } = await supabase
    .from('rides')
    .select(`
      id, 
      pickup_address, 
      dropoff_address, 
      riders:rider_id(full_name, id, phone)
    `)
    .eq('id', rideId)
    .single();
  
  if (rideError || !ride) {
    logError('Error fetching ride details:', rideError);
    return false;
  }
  
  // Get driver information
  const driverInfo = await getRecipientInfo(driverId, 'driver');
  
  if (!driverInfo) {
    logError('Driver information not found:', driverId);
    return false;
  }
  
  // Notify driver
  const driverVariables = {
    pickup_address: ride.pickup_address,
    dropoff_address: ride.dropoff_address,
    ride_id: rideId,
    rider_name: getRiderName(ride.riders),
    rider_phone: getRiderPhone(ride.riders)
  };
  
  const { success: driverNotified } = await notifyUser(
    driverInfo,
    'ride_assigned',
    driverVariables,
    ['push', 'sms'] // Notify via both push and SMS
  );
  
  // Get rider information and notify them too
  if ((ride.riders as any)?.id) {
    const riderInfo = await getRecipientInfo((ride.riders as any).id, 'rider');
    
    if (riderInfo) {
      // Fetch driver details to share with rider
      const { data: driver } = await supabase
        .from('drivers')
        .select('full_name, phone, vehicles:vehicle_id(make, model, color, license_plate)')
        .eq('id', driverId)
        .single();
      
      if (driver) {
        const riderVariables = {
          driver_name: driver.full_name,
          driver_phone: driver.phone,
          vehicle_details: (driver.vehicles as any) ? 
            `${(driver.vehicles as any).color} ${(driver.vehicles as any).make} ${(driver.vehicles as any).model} (${(driver.vehicles as any).license_plate})` : 
            'Vehicle information unavailable',
          pickup_address: ride.pickup_address,
          dropoff_address: ride.dropoff_address
        };
        
        await notifyUser(
          riderInfo,
          'driver_assigned',
          riderVariables,
          ['push', 'sms', 'email'] // Notify via all channels
        );
      }
    }
  }
  
  return driverNotified;
}

/**
 * Notify about ride status updates
 */
export async function notifyRideStatus(
  rideId: string,
  status: 'accepted' | 'started' | 'completed' | 'cancelled'
): Promise<boolean> {
  // Fetch ride details with driver and rider info
  const { data: ride, error: rideError } = await supabase
    .from('rides')
    .select(`
      id, 
      pickup_address, 
      dropoff_address,
      driver_id,
      rider_id
    `)
    .eq('id', rideId)
    .single();
  
  if (rideError || !ride) {
    logError('Error fetching ride details:', rideError);
    return false;
  }
  
  // Determine which template to use based on status
  const templateName = `ride_${status}`;
  
  // Get rider information
  const riderInfo = ride.rider_id ? 
    await getRecipientInfo(ride.rider_id, 'rider') : null;
  
  // Variables for the template
  const variables = {
    ride_id: rideId,
    pickup_address: ride.pickup_address,
    dropoff_address: ride.dropoff_address,
    status: status.charAt(0).toUpperCase() + status.slice(1)
  };
  
  // Notify rider
  if (riderInfo) {
    await notifyUser(
      riderInfo,
      templateName,
      variables,
      ['push', 'sms'] // Notify via both push and SMS
    );
  }
  
  // Also notify driver for cancellations
  if (status === 'cancelled' && ride.driver_id) {
    const driverInfo = await getRecipientInfo(ride.driver_id, 'driver');
    
    if (driverInfo) {
      await notifyUser(
        driverInfo,
        'ride_cancelled',
        variables,
        ['push', 'sms'] // Notify via both push and SMS
      );
    }
  }
  
  return true;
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

/**
 * Helper to safely get rider phone
 */
function getRiderPhone(riders: any): string {
  if (!riders) return 'N/A';
  
  // Handle case where riders is an array
  if (Array.isArray(riders)) {
    return riders[0]?.phone || 'N/A';
  }
  
  // Handle case where riders is an object
  if (typeof riders === 'object') {
    return (riders as any).phone || 'N/A';
  }
  
  return 'N/A';
} 
