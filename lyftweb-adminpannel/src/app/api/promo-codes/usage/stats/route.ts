import { NextRequest, NextResponse } from 'next/server';
import { getPromoCodeStats } from '@/services/promoCodeService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/promo-codes/usage/stats - Get promo code usage statistics (admin only)
export async function GET(request: NextRequest) {
  try {
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view promo code stats.' },
        { status: 403 }
      );
    }
    
    // Get query parameters
    const url = new URL(request.url);
    const promoCodeId = url.searchParams.get('promo_code_id');
    
    if (!promoCodeId) {
      return NextResponse.json(
        { error: 'Promo code ID is required' },
        { status: 400 }
      );
    }
    
    const stats = await getPromoCodeStats(promoCodeId);
    return NextResponse.json(stats);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching promo code stats:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch promo code stats: ${error.message}` },
      { status: 500 }
    );
  }
} 
