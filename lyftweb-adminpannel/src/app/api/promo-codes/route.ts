import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { 
  createPromoCode,
  getPromoCodes,
  getPromoCodeById,
  updatePromoCode,
  setPromoCodeStatus,
  deletePromoCode,
  validatePromoCode,
} from '@/services/promoCodeService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/promo-codes - Get all promo codes (admin only)
export async function GET(request: NextRequest) {
  try {
    // Check for admin permission (you should implement proper authentication)
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view promo codes.' },
        { status: 403 }
      );
    }
    
    // Get filter parameters from query string
    const url = new URL(request.url);
    const isActive = url.searchParams.get('is_active');
    const validOnly = url.searchParams.get('valid_only');
    
    const filters: { is_active?: boolean; valid_only?: boolean } = {};
    if (isActive !== null) {
      filters.is_active = isActive === 'true';
    }
    if (validOnly !== null) {
      filters.valid_only = validOnly === 'true';
    }
    
    const promoCodes = await getPromoCodes(filters);
    return NextResponse.json(promoCodes);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching promo codes:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch promo codes: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/promo-codes - Create a new promo code (admin only)
export async function POST(request: NextRequest) {
  try {
    // Check for admin permission (you should implement proper authentication)
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to create promo codes.' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const data = await request.json();
    
    // Required fields validation
    const requiredFields = ['code', 'discount_type', 'discount_value', 'valid_from', 'valid_until'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Additional validations
    if (data.discount_type && !['percentage', 'fixed'].includes(data.discount_type)) {
      return NextResponse.json(
        { error: 'Discount type must be either "percentage" or "fixed"' },
        { status: 400 }
      );
    }
    
    if (data.discount_value <= 0) {
      return NextResponse.json(
        { error: 'Discount value must be greater than 0' },
        { status: 400 }
      );
    }
    
    // Verify that valid dates are in correct format and valid_until is after valid_from
    try {
      const validFrom = new Date(data.valid_from);
      const validUntil = new Date(data.valid_until);
      
      if (validUntil <= validFrom) {
        return NextResponse.json(
          { error: 'End date must be after start date' },
          { status: 400 }
        );
      }
    } catch (e) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 }
      );
    }
    
    // Set created_by to the current user
    data.created_by = userId;
    
    const promoCode = await createPromoCode(data);
    return NextResponse.json(promoCode, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating promo code:', error);
    }
    return NextResponse.json(
      { error: `Failed to create promo code: ${error.message}` },
      { status: 500 }
    );
  }
} 
