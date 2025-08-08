import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export interface PaymentFilters {
  status?: string;
  rider_id?: string;
  payment_method?: string;
  service_type?: string;
  start_date?: string;
  end_date?: string;
  ride_id?: string;
  booking_id?: string;
}

export interface PaymentData {
  id?: string;
  ride_id?: string;
  booking_id?: string;
  rider_id: string;
  amount: number;
  status: string;
  payment_method: string;
  transaction_id?: string;
  payment_gateway?: string;
  payment_details?: any;
  gateway_response?: any;
}

export interface RefundData {
  payment_id: string;
  amount: number;
  reason: string;
  processed_by?: string;
}

/**
 * Get payments with optional filtering
 */
export async function getPayments(filters: PaymentFilters = {}) {
  try {
    let query = supabase
      .from('payments')
      .select(`
        id,
        ride_id,
        booking_id,
        rider_id,
        amount,
        status,
        payment_method,
        transaction_id,
        payment_gateway,
        created_at,
        updated_at,
        riders:rider_id (
          id,
          full_name,
          email,
          phone
        ),
        rides:ride_id (
          id,
          pickup_location(
            address,
            latitude,
            longitude
          ),
          dropoff_location(
            address,
            latitude,
            longitude
          ),
          service_type
        )
      `);

    // Apply filters
    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    
    if (filters.rider_id) {
      query = query.eq('rider_id', filters.rider_id);
    }
    
    if (filters.payment_method && filters.payment_method !== 'all') {
      query = query.eq('payment_method', filters.payment_method);
    }
    
    if (filters.ride_id) {
      query = query.eq('ride_id', filters.ride_id);
    }
    
    if (filters.booking_id) {
      query = query.eq('booking_id', filters.booking_id);
    }
    
    if (filters.start_date && filters.end_date) {
      query = query
        .gte('created_at', filters.start_date)
        .lte('created_at', filters.end_date);
    } else if (filters.start_date) {
      query = query.gte('created_at', filters.start_date);
    } else if (filters.end_date) {
      query = query.lte('created_at', filters.end_date);
    }
    
    if (filters.service_type && filters.service_type !== 'all') {
      // Apply service_type filter by joining with rides table
      query = query.eq('rides.service_type', filters.service_type);
    }
    
    // Execute the query
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get a specific payment by ID
 */
export async function getPaymentById(paymentId: string) {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select(`
        id,
        ride_id,
        booking_id,
        rider_id,
        amount,
        status,
        payment_method,
        transaction_id,
        payment_gateway,
        payment_details,
        gateway_response,
        created_at,
        updated_at,
        riders:rider_id (
          id,
          full_name,
          email,
          phone
        ),
        rides:ride_id (
          id,
          pickup_location(
            address,
            latitude,
            longitude
          ),
          dropoff_location(
            address,
            latitude,
            longitude
          ),
          service_type,
          distance,
          duration
        )
      `)
      .eq('id', paymentId)
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error fetching payment ${paymentId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new payment
 */
export async function createPayment(paymentData: PaymentData) {
  try {
    // For production, integrate with a real payment gateway here
    // This is a simplified version for the admin panel
    
    const { data, error } = await supabase
      .from('payments')
      .insert({
        ...paymentData,
        // Set default values if not provided
        status: paymentData.status || 'pending',
        payment_gateway: paymentData.payment_gateway || 'internal'
      })
      .select()
      .single();
    
    if (error) throw error;
    
    // In production, you'd forward this to a payment processor
    // and handle the callback asynchronously
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating payment:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update a payment's status
 */
export async function updatePaymentStatus(paymentId: string, status: string, gatewayResponse?: any) {
  try {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };
    
    if (gatewayResponse) {
      updateData.gateway_response = gatewayResponse;
    }
    
    const { data, error } = await supabase
      .from('payments')
      .update(updateData)
      .eq('id', paymentId)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating payment ${paymentId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Process a refund for a payment
 */
export async function processRefund(refundData: RefundData) {
  try {
    // Get the payment to ensure it exists and can be refunded
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id, amount, status')
      .eq('id', refundData.payment_id)
      .single();
    
    if (paymentError) throw new Error(`Payment not found: ${paymentError.message}`);
    if (payment.status !== 'completed') throw new Error('Only completed payments can be refunded');
    if (refundData.amount > payment.amount) throw new Error('Refund amount cannot exceed the payment amount');
    
    // In production, you would call your payment gateway's refund API here
    // This is a simplified version for the admin panel
    
    // Begin a transaction
    // Note: Supabase JS client doesn't directly support transactions yet
    // In a real app, this would be handled by a server endpoint using a proper transaction
    
    // 1. Create the refund record
    const { data: refund, error: refundError } = await supabase
      .from('payment_refunds')
      .insert({
        payment_id: refundData.payment_id,
        amount: refundData.amount,
        reason: refundData.reason,
        status: 'pending',
        processed_by: refundData.processed_by
      })
      .select()
      .single();
    
    if (refundError) throw refundError;
    
    // 2. Update the payment status
    const { error: updateError } = await supabase
      .from('payments')
      .update({
        status: 'refunded',
        updated_at: new Date().toISOString()
      })
      .eq('id', refundData.payment_id);
    
    if (updateError) throw updateError;
    
    // 3. Finalize the refund (set to completed for demo)
    const { data: finalizedRefund, error: finalizeError } = await supabase
      .from('payment_refunds')
      .update({
        status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', refund.id)
      .select()
      .single();
    
    if (finalizeError) throw finalizeError;
    
    return { data: finalizedRefund, error: null };
  } catch (error: any) {
    console.error('Error processing refund:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get refunds for a payment
 */
export async function getRefundsByPaymentId(paymentId: string) {
  try {
    const { data, error } = await supabase
      .from('payment_refunds')
      .select(`
        id,
        payment_id,
        amount,
        reason,
        status,
        refund_transaction_id,
        gateway_response,
        processed_by,
        created_at,
        updated_at,
        users:processed_by (
          full_name,
          email
        )
      `)
      .eq('payment_id', paymentId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error fetching refunds for payment ${paymentId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Get payment transactions for auditing
 */
export async function getPaymentTransactions(
  entityType?: string,
  entityId?: string,
  transactionType?: string,
  startDate?: string,
  endDate?: string
) {
  try {
    let query = supabase
      .from('payment_transactions')
      .select(`
        id,
        transaction_type,
        entity_type,
        entity_id,
        amount,
        status,
        transaction_id,
        gateway,
        ip_address,
        processed_by,
        created_at,
        users:processed_by (
          full_name,
          email
        )
      `);
    
    if (entityType) {
      query = query.eq('entity_type', entityType);
    }
    
    if (entityId) {
      query = query.eq('entity_id', entityId);
    }
    
    if (transactionType) {
      query = query.eq('transaction_type', transactionType);
    }
    
    if (startDate && endDate) {
      query = query
        .gte('created_at', startDate)
        .lte('created_at', endDate);
    } else if (startDate) {
      query = query.gte('created_at', startDate);
    } else if (endDate) {
      query = query.lte('created_at', endDate);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching payment transactions:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get payment statistics for dashboard
 */
export async function getPaymentStats(startDate?: string, endDate?: string) {
  try {
    // Get payments with optional date filtering
    let query = supabase.from('payments').select('*');
    
    if (startDate && endDate) {
      query = query
        .gte('created_at', startDate)
        .lte('created_at', endDate);
    } else if (startDate) {
      query = query.gte('created_at', startDate);
    } else if (endDate) {
      query = query.lte('created_at', endDate);
    }
    
    const { data: payments, error } = await query;
    
    if (error) throw error;
    
    // Calculate stats
    const stats = {
      total: payments.length,
      completed: payments.filter(p => p.status === 'completed').length,
      pending: payments.filter(p => p.status === 'pending').length,
      failed: payments.filter(p => p.status === 'failed').length,
      refunded: payments.filter(p => p.status === 'refunded').length,
      totalAmount: payments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + p.amount, 0),
    };
    
    return { data: stats, error: null };
  } catch (error: any) {
    console.error('Error fetching payment statistics:', error);
    return { data: null, error: error.message };
  }
} 
