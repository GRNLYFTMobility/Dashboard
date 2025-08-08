'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Types for Marketing Campaigns
export type CampaignType = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MarketingCampaign = {
  id: string;
  name: string;
  description: string | null;
  campaign_type_id: string;
  campaign_type?: CampaignType;
  target_audience: 'rider' | 'driver' | 'both';
  start_date: string;
  end_date: string;
  is_active: boolean;
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled';
  budget: number | null;
  expected_reach: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type CampaignTargeting = {
  id: string;
  campaign_id: string;
  criterion_type: 'city' | 'zone' | 'ride_count' | 'user_type' | 'vehicle_type' | 'joining_date';
  criterion_value: any;
  created_at: string;
  updated_at: string;
};

export type CampaignAsset = {
  id: string;
  campaign_id: string;
  asset_type: 'image' | 'video' | 'text' | 'banner' | 'notification';
  asset_url: string | null;
  asset_content: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
};

export type CampaignMetrics = {
  id: string;
  campaign_id: string;
  date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  redemptions: number;
  revenue_generated: number;
  cost: number;
  created_at: string;
  updated_at: string;
};

// Params types for creating and updating campaigns
export type CreateCampaignParams = {
  name: string;
  description?: string;
  campaign_type_id: string;
  target_audience: 'rider' | 'driver' | 'both';
  start_date: string;
  end_date: string;
  is_active?: boolean;
  status?: 'draft' | 'scheduled' | 'active' | 'paused';
  budget?: number;
  expected_reach?: number;
  created_by: string;
  targeting_criteria?: {
    criterion_type: CampaignTargeting['criterion_type'];
    criterion_value: any;
  }[];
  assets?: {
    asset_type: CampaignAsset['asset_type'];
    asset_url?: string;
    asset_content?: string;
    is_primary?: boolean;
  }[];
  promo_code_ids?: string[];
};

export type UpdateCampaignParams = {
  id: string;
  name?: string;
  description?: string;
  campaign_type_id?: string;
  target_audience?: 'rider' | 'driver' | 'both';
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
  status?: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled';
  budget?: number;
  expected_reach?: number;
};

/**
 * Get all campaign types
 */
export async function getCampaignTypes(): Promise<CampaignType[]> {
  try {
    const { data, error } = await supabase
      .from('campaign_types')
      .select('*')
      .order('name');
    
    if (error) {
      throw new Error(`Error fetching campaign types: ${error.message}`);
    }
    
    return data as CampaignType[];
  } catch (error) {
    console.error('Error in getCampaignTypes:', error);
    return [];
  }
}

/**
 * Get all marketing campaigns with optional filtering
 */
export async function getMarketingCampaigns(filters?: {
  is_active?: boolean;
  status?: MarketingCampaign['status'];
  campaign_type_id?: string;
  target_audience?: MarketingCampaign['target_audience'];
}): Promise<MarketingCampaign[]> {
  try {
    let query = supabase
      .from('marketing_campaigns')
      .select(`
        *,
        campaign_type:campaign_types(*)
      `);
    
    if (filters?.is_active !== undefined) {
      query = query.eq('is_active', filters.is_active);
    }
    
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    
    if (filters?.campaign_type_id) {
      query = query.eq('campaign_type_id', filters.campaign_type_id);
    }
    
    if (filters?.target_audience) {
      query = query.eq('target_audience', filters.target_audience);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    
    if (error) {
      throw new Error(`Error fetching marketing campaigns: ${error.message}`);
    }
    
    return data as MarketingCampaign[];
  } catch (error) {
    console.error('Error in getMarketingCampaigns:', error);
    return [];
  }
}

/**
 * Get a single marketing campaign by ID with all related data
 */
export async function getCampaignById(id: string): Promise<{
  campaign: MarketingCampaign;
  targeting: CampaignTargeting[];
  assets: CampaignAsset[];
  metrics: CampaignMetrics[];
  promo_codes: any[];
} | null> {
  try {
    // Get campaign with its type
    const { data: campaign, error: campaignError } = await supabase
      .from('marketing_campaigns')
      .select(`
        *,
        campaign_type:campaign_types(*)
      `)
      .eq('id', id)
      .single();
    
    if (campaignError) {
      if (campaignError.code === 'PGRST116') { // Record not found
        return null;
      }
      throw new Error(`Error fetching campaign: ${campaignError.message}`);
    }
    
    // Get targeting criteria
    const { data: targeting, error: targetingError } = await supabase
      .from('campaign_targeting')
      .select('*')
      .eq('campaign_id', id);
    
    if (targetingError) {
      throw new Error(`Error fetching campaign targeting: ${targetingError.message}`);
    }
    
    // Get assets
    const { data: assets, error: assetsError } = await supabase
      .from('campaign_assets')
      .select('*')
      .eq('campaign_id', id);
    
    if (assetsError) {
      throw new Error(`Error fetching campaign assets: ${assetsError.message}`);
    }
    
    // Get promo codes
    const { data: promoCodes, error: promoCodesError } = await supabase
      .from('campaign_promo_codes')
      .select(`
        *,
        promo_code:promo_codes(*)
      `)
      .eq('campaign_id', id);
    
    if (promoCodesError) {
      throw new Error(`Error fetching campaign promo codes: ${promoCodesError.message}`);
    }
    
    // Get metrics
    const { data: metrics, error: metricsError } = await supabase
      .from('campaign_metrics')
      .select('*')
      .eq('campaign_id', id)
      .order('date', { ascending: false });
    
    if (metricsError) {
      throw new Error(`Error fetching campaign metrics: ${metricsError.message}`);
    }
    
    return {
      campaign: campaign as MarketingCampaign,
      targeting: targeting as CampaignTargeting[],
      assets: assets as CampaignAsset[],
      metrics: metrics as CampaignMetrics[],
      promo_codes: promoCodes
    };
  } catch (error) {
    console.error(`Error in getCampaignById: ${error}`);
    return null;
  }
}

/**
 * Create a new marketing campaign with related data
 */
export async function createCampaign(params: CreateCampaignParams): Promise<MarketingCampaign | null> {
  const { targeting_criteria, assets, promo_code_ids, ...campaignData } = params;
  
  // Default status to draft if not provided
  if (!campaignData.status) {
    campaignData.status = 'draft';
  }
  
  // Start a transaction
  const { data: campaign, error: campaignError } = await supabase
    .from('marketing_campaigns')
    .insert([{
      name: campaignData.name,
      description: campaignData.description || null,
      campaign_type_id: campaignData.campaign_type_id,
      target_audience: campaignData.target_audience,
      start_date: campaignData.start_date,
      end_date: campaignData.end_date,
      is_active: campaignData.is_active !== undefined ? campaignData.is_active : true,
      status: campaignData.status,
      budget: campaignData.budget || null,
      expected_reach: campaignData.expected_reach || null,
      created_by: campaignData.created_by
    }])
    .select()
    .single();
  
  if (campaignError) {
    console.error('Error creating campaign:', campaignError);
    return null;
  }
  
  // Add campaign history
  await supabase
    .from('campaign_history')
    .insert([{
      campaign_id: campaign.id,
      action: 'created',
      details: { campaign_data: campaignData },
      performed_by: campaignData.created_by
    }]);
  
  // Add targeting criteria if provided
  if (targeting_criteria && targeting_criteria.length > 0) {
    const targetingData = targeting_criteria.map(criterion => ({
      campaign_id: campaign.id,
      criterion_type: criterion.criterion_type,
      criterion_value: criterion.criterion_value
    }));
    
    await supabase
      .from('campaign_targeting')
      .insert(targetingData);
  }
  
  // Add assets if provided
  if (assets && assets.length > 0) {
    const assetsData = assets.map(asset => ({
      campaign_id: campaign.id,
      asset_type: asset.asset_type,
      asset_url: asset.asset_url || null,
      asset_content: asset.asset_content || null,
      is_primary: asset.is_primary || false
    }));
    
    await supabase
      .from('campaign_assets')
      .insert(assetsData);
  }
  
  // Link promo codes if provided
  if (promo_code_ids && promo_code_ids.length > 0) {
    const promoCodeData = promo_code_ids.map(promo_code_id => ({
      campaign_id: campaign.id,
      promo_code_id
    }));
    
    await supabase
      .from('campaign_promo_codes')
      .insert(promoCodeData);
  }
  
  return campaign as MarketingCampaign;
}

/**
 * Update an existing marketing campaign
 */
export async function updateCampaign(params: UpdateCampaignParams): Promise<MarketingCampaign | null> {
  try {
    const { id, ...updateData } = params;
    
    // Get current campaign before update for history
    const { data: previousCampaign } = await supabase
      .from('marketing_campaigns')
      .select('*')
      .eq('id', id)
      .single();
    
    // Update the campaign
    const { data: updatedCampaign, error } = await supabase
      .from('marketing_campaigns')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error updating campaign: ${error.message}`);
    }
    
    // Add campaign history
    await supabase
      .from('campaign_history')
      .insert([{
        campaign_id: id,
        action: 'updated',
        details: { 
          previous: previousCampaign, 
          updated: updateData 
        },
        performed_by: previousCampaign.created_by // Note: We're using the same user for now
      }]);
    
    return updatedCampaign as MarketingCampaign;
  } catch (error) {
    console.error(`Error in updateCampaign: ${error}`);
    return null;
  }
}

/**
 * Change campaign status (activate, pause, complete, cancel)
 */
export async function changeCampaignStatus(
  id: string, 
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled',
  performedBy: string
): Promise<MarketingCampaign | null> {
  try {
    // Get current campaign before update
    const { data: previousCampaign } = await supabase
      .from('marketing_campaigns')
      .select('*')
      .eq('id', id)
      .single();
    
    if (!previousCampaign) {
      throw new Error('Campaign not found');
    }
    
    // Update campaign status
    const { data: updatedCampaign, error } = await supabase
      .from('marketing_campaigns')
      .update({
        status,
        // If activating, ensure is_active is true
        ...(status === 'active' ? { is_active: true } : {}),
        // If completing or cancelling, ensure is_active is false
        ...(status === 'completed' || status === 'cancelled' ? { is_active: false } : {}),
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error updating campaign status: ${error.message}`);
    }
    
    // Map status to action for history
    let action: string;
    switch (status) {
      case 'active': action = 'activated'; break;
      case 'paused': action = 'paused'; break;
      case 'completed': action = 'completed'; break;
      case 'cancelled': action = 'cancelled'; break;
      default: action = 'updated'; break;
    }
    
    // Add campaign history
    await supabase
      .from('campaign_history')
      .insert([{
        campaign_id: id,
        action,
        details: { 
          previous_status: previousCampaign.status, 
          new_status: status 
        },
        performed_by: performedBy
      }]);
    
    return updatedCampaign as MarketingCampaign;
  } catch (error) {
    console.error(`Error in changeCampaignStatus: ${error}`);
    return null;
  }
}

/**
 * Update campaign targeting criteria
 */
export async function updateCampaignTargeting(
  campaignId: string,
  targetingCriteria: {
    criterion_type: CampaignTargeting['criterion_type'];
    criterion_value: any;
  }[]
): Promise<boolean> {
  try {
    // First delete existing targeting criteria
    await supabase
      .from('campaign_targeting')
      .delete()
      .eq('campaign_id', campaignId);
    
    // Then insert new criteria
    if (targetingCriteria.length > 0) {
      const targetingData = targetingCriteria.map(criterion => ({
        campaign_id: campaignId,
        criterion_type: criterion.criterion_type,
        criterion_value: criterion.criterion_value
      }));
      
      const { error } = await supabase
        .from('campaign_targeting')
        .insert(targetingData);
      
      if (error) {
        throw new Error(`Error updating targeting criteria: ${error.message}`);
      }
    }
    
    return true;
  } catch (error) {
    console.error(`Error in updateCampaignTargeting: ${error}`);
    return false;
  }
}

/**
 * Add or update campaign metrics
 */
export async function upsertCampaignMetrics(
  campaignId: string,
  date: string,
  metrics: {
    impressions?: number;
    clicks?: number;
    conversions?: number;
    redemptions?: number;
    revenue_generated?: number;
    cost?: number;
  }
): Promise<CampaignMetrics | null> {
  try {
    // Check if metrics already exist for this date
    const { data: existingMetrics } = await supabase
      .from('campaign_metrics')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('date', date)
      .single();
    
    if (existingMetrics) {
      // Update existing metrics
      const { data: updatedMetrics, error } = await supabase
        .from('campaign_metrics')
        .update({
          ...metrics,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingMetrics.id)
        .select()
        .single();
      
      if (error) {
        throw new Error(`Error updating metrics: ${error.message}`);
      }
      
      return updatedMetrics as CampaignMetrics;
    } else {
      // Insert new metrics
      const { data: newMetrics, error } = await supabase
        .from('campaign_metrics')
        .insert([{
          campaign_id: campaignId,
          date,
          impressions: metrics.impressions || 0,
          clicks: metrics.clicks || 0,
          conversions: metrics.conversions || 0,
          redemptions: metrics.redemptions || 0,
          revenue_generated: metrics.revenue_generated || 0,
          cost: metrics.cost || 0
        }])
        .select()
        .single();
      
      if (error) {
        throw new Error(`Error creating metrics: ${error.message}`);
      }
      
      return newMetrics as CampaignMetrics;
    }
  } catch (error) {
    console.error(`Error in upsertCampaignMetrics: ${error}`);
    return null;
  }
}

/**
 * Get campaign performance metrics with optional date range filtering
 */
export async function getCampaignMetrics(
  campaignId: string,
  startDate?: string,
  endDate?: string
): Promise<CampaignMetrics[]> {
  try {
    let query = supabase
      .from('campaign_metrics')
      .select('*')
      .eq('campaign_id', campaignId);
    
    if (startDate) {
      query = query.gte('date', startDate);
    }
    
    if (endDate) {
      query = query.lte('date', endDate);
    }
    
    const { data, error } = await query.order('date', { ascending: false });
    
    if (error) {
      throw new Error(`Error fetching campaign metrics: ${error.message}`);
    }
    
    return data as CampaignMetrics[];
  } catch (error) {
    console.error(`Error in getCampaignMetrics: ${error}`);
    return [];
  }
} 
