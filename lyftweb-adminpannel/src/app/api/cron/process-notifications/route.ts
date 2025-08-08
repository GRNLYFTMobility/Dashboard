import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';
import { processScheduledNotification } from '../../../../services/pushNotificationService';

/**
 * Process scheduled notifications that are due to be sent
 * This endpoint is intended to be called by a cron job every minute
 */
export async function GET(request: NextRequest) {
  // This is a protected endpoint meant to be called by a cron job
  try {
    // Ideally, we would have API key validation here
    const apiKey = request.headers.get('x-api-key');
    const configuredApiKey = process.env.CRON_API_KEY;
    
    if (!configuredApiKey || apiKey !== configuredApiKey) {
      return NextResponse.json({ 
        error: 'Unauthorized' 
      }, { status: 401 });
    }
    
    const now = new Date();
    
    // Find notifications that are scheduled to be sent
    const { data: dueNotifications, error } = await supabaseServer
      .from('scheduled_notifications')
      .select('id')
      .eq('status', 'scheduled')
      .lte('scheduled_at', now.toISOString());
    
    if (error) {
      throw error;
    }
    
    if (!dueNotifications || dueNotifications.length === 0) {
      return NextResponse.json({ 
        message: 'No notifications due for processing'
      });
    }
    
    // Process each notification
    const results = [];
    let processedCount = 0;
    let failedCount = 0;
    
    for (const notification of dueNotifications) {
      try {
        const result = await processScheduledNotification(notification.id);
        
        if (result.success) {
          processedCount++;
        } else {
          failedCount++;
        }
        
        results.push({
          id: notification.id,
          success: result.success,
          notified_count: result.notified_count || 0,
          error: result.error
        });
      } catch (err: any) {
        failedCount++;
        results.push({
          id: notification.id,
          success: false,
          notified_count: 0,
          error: err.message
        });
      }
    }
    
    return NextResponse.json({
      processed_count: processedCount,
      failed_count: failedCount,
      total: dueNotifications.length,
      results: results
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error processing scheduled notifications:', error);
    }
    
    return NextResponse.json({
      error: 'Failed to process scheduled notifications',
      details: error.message
    }, { status: 500 });
  }
} 
