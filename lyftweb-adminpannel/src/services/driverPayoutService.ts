import { createClient } from '@supabase/supabase-js';
import { getDriverBonusRules, checkAndApplyDriverBonuses } from './commissionService';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export interface DriverEarningsFilters {
  driver_id?: string;
  ride_id?: string;
  is_paid?: boolean;
  payout_id?: string;
  start_date?: string;
  end_date?: string;
}

export interface DriverEarningsData {
  id?: string;
  driver_id: string;
  ride_id: string;
  payment_id?: string;
  base_fare: number;
  distance_fare: number;
  time_fare: number;
  surge_multiplier: number;
  driver_commission_percentage: number;
  platform_fee: number;
  tax_amount: number;
  earnings_amount: number;
  is_paid: boolean;
  payout_id?: string;
}

export interface DriverPayoutFilters {
  driver_id?: string;
  status?: string;
  payout_method?: string;
  start_date?: string;
  end_date?: string;
  city_id?: string;
  approval_status?: string;
  payout_period?: string;
}

export interface DriverPayoutData {
  id?: string;
  driver_id: string;
  amount: number;
  status: string;
  payout_method: string;
  transaction_id?: string;
  payment_details?: any;
  reference_period_start?: string;
  reference_period_end?: string;
  city_id?: string;
  notes?: string;
  requires_approval?: boolean;
}

// New interfaces for payout approval
export interface PayoutApprovalData {
  payout_id: string;
  status: 'pending_approval' | 'approved' | 'rejected' | 'processing' | 'completed';
  approval_level: number;
  notes?: string;
}

// Interface for payout reports
export interface PayoutReportTemplate {
  id?: string;
  name: string;
  description?: string;
  format: 'csv' | 'pdf' | 'excel';
  included_fields: string[];
  created_by?: string;
  is_active?: boolean;
}

export interface GeneratedReport {
  id?: string;
  template_id: string;
  report_type: 'individual' | 'batch' | 'summary';
  period_start?: string;
  period_end?: string;
  filters?: any;
  file_url?: string;
  generated_by: string;
}

export interface DeductionType {
  id?: string;
  name: string;
  description?: string;
  deduction_type: 'fixed' | 'percentage';
  is_active?: boolean;
}

export interface DriverDeduction {
  id?: string;
  driver_id: string;
  payout_id?: string;
  deduction_type_id: string;
  amount: number;
  description?: string;
  applied_by: string;
}

/**
 * Get driver earnings with optional filtering
 */
export async function getDriverEarnings(filters: DriverEarningsFilters = {}) {
  try {
    let query = supabase
      .from('driver_earnings')
      .select(`
        id,
        driver_id,
        ride_id,
        payment_id,
        base_fare,
        distance_fare,
        time_fare,
        surge_multiplier,
        driver_commission_percentage,
        platform_fee,
        tax_amount,
        earnings_amount,
        is_paid,
        payout_id,
        created_at,
        updated_at,
        drivers:driver_id (
          id,
          full_name,
          phone,
          email,
          service_type
        ),
        rides:ride_id (
          id,
          status,
          service_type,
          pickup_time,
          dropoff_time,
          distance,
          duration
        ),
        payments:payment_id (
          id,
          amount,
          status,
          payment_method
        ),
        driver_payouts:payout_id (
          id,
          status,
          created_at
        )
      `);

    // Apply filters
    if (filters.driver_id) {
      query = query.eq('driver_id', filters.driver_id);
    }
    
    if (filters.ride_id) {
      query = query.eq('ride_id', filters.ride_id);
    }
    
    if (filters.is_paid !== undefined) {
      query = query.eq('is_paid', filters.is_paid);
    }
    
    if (filters.payout_id) {
      query = query.eq('payout_id', filters.payout_id);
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
    
    // Execute the query
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver earnings:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Get a specific driver earning by ID
 */
export async function getDriverEarningById(earningId: string) {
  try {
    const { data, error } = await supabase
      .from('driver_earnings')
      .select(`
        id,
        driver_id,
        ride_id,
        payment_id,
        base_fare,
        distance_fare,
        time_fare,
        surge_multiplier,
        driver_commission_percentage,
        platform_fee,
        tax_amount,
        earnings_amount,
        is_paid,
        payout_id,
        created_at,
        updated_at,
        drivers:driver_id (
          id,
          full_name,
          phone,
          email,
          service_type
        ),
        rides:ride_id (
          id,
          status,
          service_type,
          pickup_time,
          dropoff_time,
          distance,
          duration
        ),
        payments:payment_id (
          id,
          amount,
          status,
          payment_method
        ),
        driver_payouts:payout_id (
          id,
          status,
          created_at
        )
      `)
      .eq('id', earningId)
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching driver earning ${earningId}:`, error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Create a new driver earning record
 */
export async function createDriverEarning(earningData: DriverEarningsData) {
  try {
    const { data, error } = await supabase
      .from('driver_earnings')
      .insert(earningData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating driver earning:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Calculate driver earnings for a ride
 */
export async function calculateDriverEarnings(rideId: string) {
  try {
    // Get the ride details
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select(`
        id,
        driver_id,
        service_type,
        distance,
        duration,
        fare
      `)
      .eq('id', rideId)
      .single();
    
    if (rideError) throw rideError;
    if (!ride.driver_id) throw new Error('No driver assigned to this ride');
    
    // Get commission settings for this service type
    const { data: commissionSetting, error: commissionError } = await supabase
      .from('commission_settings')
      .select('*')
      .eq('service_type', ride.service_type)
      .eq('is_active', true)
      .order('effective_from', { ascending: false })
      .limit(1)
      .single();
    
    if (commissionError) throw commissionError;
    
    // Get payment for this ride
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id, amount, status')
      .eq('ride_id', rideId)
      .eq('status', 'completed')
      .single();
    
    if (paymentError && paymentError.code !== 'PGRST116') throw paymentError; // PGRST116 = no rows returned
    
    // Calculate earnings components
    const baseFare = commissionSetting.base_fare;
    const distanceFare = ride.distance * commissionSetting.per_km_rate;
    const timeFare = (ride.duration / 60) * commissionSetting.per_minute_rate; // duration is in seconds
    
    // Default surge multiplier to 1.0 if not available
    const surgeMultiplier = 1.0;
    
    // Calculate driver commission percentage
    const driverCommissionPercentage = 100 - commissionSetting.commission_percentage;
    
    // Calculate total ride fare (before platform fees and taxes)
    const subtotal = baseFare + distanceFare + timeFare;
    const fareWithSurge = subtotal * surgeMultiplier;
    
    // Calculate platform fee (company's commission)
    const platformFee = fareWithSurge * (commissionSetting.commission_percentage / 100);
    
    // Calculate tax amount (assuming a fixed GST rate of 5% for demonstration)
    const taxRate = 0.05;
    const taxAmount = fareWithSurge * taxRate;
    
    // Calculate driver's earnings amount
    const earningsAmount = fareWithSurge - platformFee - taxAmount;
    
    // Create the driver earning record
    const earningData: DriverEarningsData = {
      driver_id: ride.driver_id,
      ride_id: ride.id,
      payment_id: payment?.id, // Optional, may not exist yet
      base_fare: parseFloat(baseFare.toFixed(2)),
      distance_fare: parseFloat(distanceFare.toFixed(2)),
      time_fare: parseFloat(timeFare.toFixed(2)),
      surge_multiplier: surgeMultiplier,
      driver_commission_percentage: driverCommissionPercentage,
      platform_fee: parseFloat(platformFee.toFixed(2)),
      tax_amount: parseFloat(taxAmount.toFixed(2)),
      earnings_amount: parseFloat(earningsAmount.toFixed(2)),
      is_paid: false
    };
    
    // Save the earnings record
    const { data: savedEarning, error: saveError } = await createDriverEarning(earningData);
    
    if (saveError) throw saveError;
    
    return { data: savedEarning, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error calculating driver earnings for ride ${rideId}:`, error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Get driver payouts with optional filtering
 */
export async function getDriverPayouts(filters: DriverPayoutFilters = {}) {
  try {
    let query = supabase
      .from('driver_payouts')
      .select(`
        id,
        driver_id,
        amount,
        status,
        payout_method,
        transaction_id,
        payment_details,
        reference_period_start,
        reference_period_end,
        created_at,
        updated_at,
        drivers:driver_id (
          id,
          full_name,
          phone,
          email,
          service_type
        )
      `);

    // Apply filters
    if (filters.driver_id) {
      query = query.eq('driver_id', filters.driver_id);
    }
    
    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    
    if (filters.payout_method && filters.payout_method !== 'all') {
      query = query.eq('payout_method', filters.payout_method);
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
    
    // Execute the query
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver payouts:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Get a specific driver payout by ID
 */
export async function getDriverPayoutById(payoutId: string) {
  try {
    const { data, error } = await supabase
      .from('driver_payouts')
      .select(`
        id,
        driver_id,
        amount,
        status,
        payout_method,
        transaction_id,
        payment_details,
        reference_period_start,
        reference_period_end,
        created_at,
        updated_at,
        drivers:driver_id (
          id,
          full_name,
          phone,
          email,
          service_type
        )
      `)
      .eq('id', payoutId)
      .single();
    
    if (error) throw error;
    
    // Get all earnings linked to this payout
    const { data: earnings, error: earningsError } = await supabase
      .from('driver_earnings')
      .select('*')
      .eq('payout_id', payoutId);
    
    if (earningsError) throw earningsError;
    
    return { 
      data: { 
        ...data, 
        earnings_details: earnings 
      }, 
      error: null 
    };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching driver payout ${payoutId}:`, error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Create a new driver payout with approval workflow
 */
export async function createDriverPayout(
  payoutData: DriverPayoutData, 
  earningIds: string[],
  requiresApproval: boolean = true
) {
  try {
    const { data: payout, error: payoutError } = await supabase
      .from('driver_payouts')
      .insert(payoutData)
      .select()
      .single();
    
    if (payoutError) throw payoutError;
    
    // Update earnings to mark them as included in this payout
    if (earningIds.length > 0) {
      const { error: earningsError } = await supabase
        .from('driver_earnings')
        .update({
          is_paid: true,
          payout_id: payout.id,
          updated_at: new Date().toISOString()
        })
        .in('id', earningIds);
      
      if (earningsError) throw earningsError;
    }

    // Create approval workflow record if required
    if (requiresApproval) {
      const approvalData = {
        payout_id: payout.id,
        status: 'pending_approval',
        approval_level: 1,
        notes: 'Awaiting approval by finance team'
      };

      const { error: approvalError } = await supabase
        .from('payout_approval_workflows')
        .insert(approvalData);
      
      if (approvalError) throw approvalError;
    }
    
    return { data: payout, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating driver payout:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Update driver payout status with approval workflows
 */
export async function updateDriverPayoutStatus(
  payoutId: string, 
  status: string, 
  transactionId?: string,
  approvalData?: {
    approval_status: 'approved' | 'rejected',
    notes?: string,
    approved_by?: string
  }
) {
  try {
    // First check if there's a pending approval workflow
    const { data: workflow } = await supabase
      .from('payout_approval_workflows')
      .select('*')
      .eq('payout_id', payoutId)
      .order('approval_level', { ascending: false })
      .limit(1)
      .single();
    
    // If there's an approval workflow, update it first
    if (workflow && approvalData) {
      const { error: approvalError } = await supabase
        .from('payout_approval_workflows')
        .update({
          status: approvalData.approval_status,
          approved_by: approvalData.approved_by,
          approved_at: new Date().toISOString(),
          notes: approvalData.notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', workflow.id);
      
      if (approvalError) throw approvalError;
      
      // If rejected, don't update the payout status
      if (approvalData.approval_status === 'rejected') {
        return { 
          success: true, 
          message: 'Payout approval rejected', 
          error: null 
        };
      }
    }

    // Now update the payout status
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };
    
    if (transactionId) {
      updateData.transaction_id = transactionId;
    }
    
    const { error } = await supabase
      .from('driver_payouts')
      .update(updateData)
      .eq('id', payoutId);
    
    if (error) throw error;
    
    return { success: true, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating driver payout status:', error);
    }
    return { success: false, error: error.message };
  }
}

/**
 * Get payout approval workflows
 */
export async function getPayoutApprovals(
  filters: {
    payout_id?: string,
    status?: string,
    approval_level?: number
  } = {}
) {
  try {
    let query = supabase
      .from('payout_approval_workflows')
      .select(`
        id,
        payout_id,
        status,
        approval_level,
        approved_by,
        approved_at,
        rejection_reason,
        notes,
        created_at,
        updated_at,
        driver_payouts:payout_id (
          id,
          driver_id,
          amount,
          status,
          reference_period_start,
          reference_period_end
        ),
        users:approved_by (
          id,
          display_name,
          email,
          role
        )
      `);
    
    // Apply filters
    if (filters.payout_id) {
      query = query.eq('payout_id', filters.payout_id);
    }
    
    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    
    if (filters.approval_level) {
      query = query.eq('approval_level', filters.approval_level);
    }
    
    // Execute query
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching payout approvals:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Submit a payout for approval
 */
export async function submitPayoutForApproval(
  payoutId: string,
  notes?: string
) {
  try {
    // Check if payout exists
    const { data: payout } = await supabase
      .from('driver_payouts')
      .select('id, status')
      .eq('id', payoutId)
      .single();
    
    if (!payout) {
      throw new Error('Payout not found');
    }
    
    // Create approval workflow
    const approvalData = {
      payout_id: payoutId,
      status: 'pending_approval',
      approval_level: 1,
      notes: notes || 'Awaiting approval'
    };
    
    const { error } = await supabase
      .from('payout_approval_workflows')
      .insert(approvalData);
    
    if (error) throw error;
    
    // Update payout status
    await supabase
      .from('driver_payouts')
      .update({
        status: 'pending',
        updated_at: new Date().toISOString()
      })
      .eq('id', payoutId);
    
    return { success: true, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error submitting payout for approval:', error);
    }
    return { success: false, error: error.message };
  }
}

/**
 * Approve or reject a payout
 */
export async function approveOrRejectPayout(
  approvalId: string,
  decision: 'approved' | 'rejected',
  userId: string,
  notes?: string
) {
  try {
    // Get the approval workflow
    const { data: workflow } = await supabase
      .from('payout_approval_workflows')
      .select('payout_id, approval_level, status')
      .eq('id', approvalId)
      .single();
    
    if (!workflow) {
      throw new Error('Approval workflow not found');
    }
    
    if (workflow.status !== 'pending_approval') {
      throw new Error('This approval has already been processed');
    }
    
    // Update the approval workflow
    const { error: updateError } = await supabase
      .from('payout_approval_workflows')
      .update({
        status: decision,
        approved_by: userId,
        approved_at: new Date().toISOString(),
        notes: notes,
        updated_at: new Date().toISOString()
      })
      .eq('id', approvalId);
    
    if (updateError) throw updateError;
    
    // Update the payout status
    const payoutStatus = decision === 'approved' ? 'processing' : 'rejected';
    
    const { error: payoutError } = await supabase
      .from('driver_payouts')
      .update({
        status: payoutStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', workflow.payout_id);
    
    if (payoutError) throw payoutError;
    
    return { success: true, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error approving/rejecting payout:', error);
    }
    return { success: false, error: error.message };
  }
}

/**
 * Process bulk driver payouts with support for city-specific configurations
 */
export async function processBulkDriverPayouts(
  payoutMethod: string, 
  cityId?: string,
  startDate?: string, 
  endDate?: string,
  requiresApproval: boolean = true
) {
  try {
    // Define date range for payouts
    const now = new Date();
    const periodEnd = endDate || now.toISOString();
    const defaultStart = new Date();
    defaultStart.setDate(now.getDate() - 7); // Default to 7 days back
    const periodStart = startDate || defaultStart.toISOString();
    
    // Get all unpaid earnings within the date range
    let query = supabase
      .from('driver_earnings')
      .select(`
        id,
        driver_id,
        ride_id,
        earnings_amount,
        rides:ride_id (
          city_id
        )
      `)
      .eq('is_paid', false)
      .gte('created_at', periodStart)
      .lte('created_at', periodEnd);
    
    // Filter by city if provided
    if (cityId) {
      query = query.filter('rides.city_id', 'eq', cityId);
    }
    
    const { data: earnings, error: earningsError } = await query;
    
    if (earningsError) throw earningsError;
    
    if (!earnings || earnings.length === 0) {
      return { 
        success: true, 
        message: 'No unpaid earnings found for the period', 
        data: [] 
      };
    }
    
    // Group earnings by driver
    const driverEarnings: {[key: string]: {
      driverId: string,
      cityId?: string,
      amount: number,
      earningIds: string[]
    }} = {};
    
    for (const earning of earnings) {
      if (!driverEarnings[earning.driver_id]) {
        let cityId: string | undefined = undefined;
        if (earning.rides) {
          // Cast to any to safely access properties regardless of structure
          const ridesData = earning.rides as any;
          cityId = Array.isArray(ridesData) && ridesData.length > 0 
            ? ridesData[0]?.city_id 
            : ridesData.city_id;
        }
        
        driverEarnings[earning.driver_id] = {
          driverId: earning.driver_id,
          cityId,
          amount: 0,
          earningIds: []
        };
      }
      
      driverEarnings[earning.driver_id].amount += parseFloat(earning.earnings_amount.toString());
      driverEarnings[earning.driver_id].earningIds.push(earning.id);
    }
    
    // Create payouts for each driver
    const payoutResults = [];
    
    for (const driverId in driverEarnings) {
      const { driverId: driver_id, amount, earningIds, cityId } = driverEarnings[driverId];
      
      // Check for any bonuses that should be applied
      await checkAndApplyDriverBonuses(driver_id, periodStart, periodEnd);
      
      // Get approved bonuses for this period
      const { data: bonuses } = await supabase
        .from('driver_applied_bonuses')
        .select('id, bonus_amount')
        .eq('driver_id', driver_id)
        .eq('status', 'approved')
        .is('payout_id', null)
        .gte('period_start_date', periodStart)
        .lte('period_end_date', periodEnd);
      
      // Add bonus amounts to payout
      let bonusAmount = 0;
      const bonusIds: string[] = [];
      
      if (bonuses && bonuses.length > 0) {
        bonusAmount = bonuses.reduce((sum, bonus) => sum + parseFloat(bonus.bonus_amount.toString()), 0);
        bonusIds.push(...bonuses.map(b => b.id));
      }
      
      // Get any deductions that should be applied
      const { data: deductions } = await supabase
        .from('driver_deductions')
        .select('id, amount')
        .eq('driver_id', driver_id)
        .is('payout_id', null);
      
      // Subtract deduction amounts
      let deductionAmount = 0;
      const deductionIds: string[] = [];
      
      if (deductions && deductions.length > 0) {
        deductionAmount = deductions.reduce((sum, deduction) => sum + parseFloat(deduction.amount.toString()), 0);
        deductionIds.push(...deductions.map(d => d.id));
      }
      
      // Calculate final amount
      const finalAmount = amount + bonusAmount - deductionAmount;
      
      if (finalAmount <= 0) {
        continue; // Skip if no positive amount to pay out
      }
      
      // Create payout record
        const payoutData: DriverPayoutData = {
        driver_id,
        amount: finalAmount,
        status: requiresApproval ? 'pending' : 'processing',
          payout_method: payoutMethod,
        reference_period_start: periodStart,
        reference_period_end: periodEnd,
        city_id: cityId,
        requires_approval: requiresApproval
      };
      
      const { data: payout, error: payoutError } = await createDriverPayout(payoutData, earningIds, requiresApproval);
        
        if (payoutError) {
        continue; // Skip this driver and move to next if error
      }
      
      // Update bonuses with payout ID
      if (bonusIds.length > 0) {
        await supabase
          .from('driver_applied_bonuses')
          .update({ 
            payout_id: payout?.id,
            status: 'paid',
            updated_at: new Date().toISOString() 
          })
          .in('id', bonusIds);
      }
      
      // Update deductions with payout ID
      if (deductionIds.length > 0) {
        await supabase
          .from('driver_deductions')
          .update({ 
            payout_id: payout?.id,
            updated_at: new Date().toISOString() 
          })
          .in('id', deductionIds);
      }
      
      payoutResults.push(payout);
    }
    
    return { 
      success: true, 
      message: `Created ${payoutResults.length} payouts`, 
      data: payoutResults 
    };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error processing bulk driver payouts:', error);
    }
    return { 
      success: false, 
      message: error.message, 
      data: null 
    };
  }
}

/**
 * Get payout schedule settings
 */
export async function getPayoutScheduleSettings() {
  try {
    const { data, error } = await supabase
      .from('payout_schedule_settings')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching payout schedule settings:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Create or update a payout schedule
 */
export async function savePayoutSchedule(scheduleData: {
  id?: string;
  name: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'bi-weekly' | 'monthly';
  day_of_week?: number;
  day_of_month?: number;
  cutoff_day: number;
  payment_day: number;
  is_active: boolean;
  created_by: string;
}) {
  try {
    let result;
    
    if (scheduleData.id) {
      // Update existing
      const { data, error } = await supabase
        .from('payout_schedule_settings')
        .update({
          ...scheduleData,
          updated_at: new Date().toISOString()
        })
        .eq('id', scheduleData.id)
        .select()
        .single();
      
      if (error) throw error;
      result = data;
        } else {
      // Create new
      const { data, error } = await supabase
        .from('payout_schedule_settings')
        .insert(scheduleData)
        .select()
        .single();
      
      if (error) throw error;
      result = data;
    }
    
    return { data: result, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error saving payout schedule:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Manage driver deductions
 */
export async function createDriverDeduction(deductionData: DriverDeduction) {
  try {
    const { data, error } = await supabase
      .from('driver_deductions')
      .insert(deductionData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating driver deduction:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Get driver deductions
 */
export async function getDriverDeductions(driverId: string) {
  try {
    const { data, error } = await supabase
      .from('driver_deductions')
      .select(`
        id, 
        driver_id,
        payout_id,
        deduction_type_id,
        amount,
        description,
        applied_by,
        created_at,
        updated_at,
        driver_deduction_types:deduction_type_id (
          id,
          name,
          description,
          deduction_type
        ),
        users:applied_by (
          id,
          display_name,
          email
        )
      `)
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver deductions:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Generate payout reports
 */
export async function generatePayoutReport(reportData: {
  template_id: string;
  report_type: 'individual' | 'batch' | 'summary';
  period_start?: string;
  period_end?: string;
  filters?: any;
  generated_by: string;
}) {
  try {
    // Get report template
    const { data: template } = await supabase
      .from('payout_report_templates')
      .select('*')
      .eq('id', reportData.template_id)
      .single();
    
    if (!template) {
      throw new Error('Report template not found');
    }
    
    // Create report entry
    const { data: report, error } = await supabase
      .from('generated_payout_reports')
      .insert(reportData)
      .select()
      .single();
    
    if (error) throw error;
    
    // This would be where you'd generate the actual report file
    // For now, we'll just return success
    
    return { 
      data: report,
      message: 'Report generation initiated',
      error: null 
    };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error generating payout report:', error);
    }
    return { data: null, error: error.message };
  }
}

/**
 * Get generated reports
 */
export async function getGeneratedReports(filters: {
  template_id?: string;
  report_type?: string;
  period_start?: string;
  period_end?: string;
  generated_by?: string;
} = {}) {
  try {
    let query = supabase
      .from('generated_payout_reports')
      .select(`
        id,
        template_id,
        report_type,
        period_start,
        period_end,
        filters,
        file_url,
        generated_by,
        download_count,
        created_at,
        updated_at,
        payout_report_templates:template_id (
          id,
          name,
          format,
          included_fields
        ),
        users:generated_by (
          id,
          display_name,
          email
        )
      `);
    
    // Apply filters
    if (filters.template_id) {
      query = query.eq('template_id', filters.template_id);
    }
    
    if (filters.report_type) {
      query = query.eq('report_type', filters.report_type);
    }
    
    if (filters.period_start) {
      query = query.gte('period_start', filters.period_start);
    }
    
    if (filters.period_end) {
      query = query.lte('period_end', filters.period_end);
    }
    
    if (filters.generated_by) {
      query = query.eq('generated_by', filters.generated_by);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching generated reports:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a report template
 */
export async function createReportTemplate(templateData: PayoutReportTemplate) {
  try {
    const { data, error } = await supabase
      .from('payout_report_templates')
      .insert(templateData)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating report template:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get report templates
 */
export async function getReportTemplates() {
  try {
    const { data, error } = await supabase
      .from('payout_report_templates')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching report templates:', error);
    return { data: null, error: error.message };
  }
}

// Add getUnpaidEarningsForDriver function
export async function getUnpaidEarningsForDriver(driverId: string) {
  try {
    const { data, error } = await supabase
      .from('driver_earnings')
      .select(`
        id,
        driver_id,
        ride_id,
        payment_id,
        base_fare,
        distance_fare,
        time_fare,
        surge_multiplier,
        driver_commission_percentage,
        platform_fee,
        tax_amount,
        earnings_amount,
        is_paid,
        created_at,
        updated_at,
        rides:ride_id (
          id,
          status,
          service_type,
          pickup_time,
          dropoff_time
        )
      `)
      .eq('driver_id', driverId)
      .eq('is_paid', false)
      .order('created_at', { ascending: false });
    
    if (error) {
      throw error;
    }
    
    // Calculate total unpaid amount
    const totalUnpaid = data.reduce((sum, earning) => sum + (earning.earnings_amount || 0), 0);
    
    return { 
      data, 
      totalUnpaid,
      count: data.length,
      error: null 
    };
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching unpaid earnings for driver:', error);
    }
    return { 
      data: null, 
      totalUnpaid: 0,
      count: 0,
      error: error.message 
    };
  }
} 
