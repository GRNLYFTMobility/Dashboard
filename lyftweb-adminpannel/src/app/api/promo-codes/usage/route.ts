import { NextRequest, NextResponse } from 'next/server';
import { getPromoCodeUsageHistory } from '@/services/promoCodeService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/promo-codes/usage - Get promo code usage history (admin only)
export async function GET(request: NextRequest) {
  try {
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view promo code usage.' },
        { status: 403 }
      );
    }
    
    // Get query parameters
    const url = new URL(request.url);
    const promoCodeId = url.searchParams.get('promo_code_id');
    const userIdParam = url.searchParams.get('user_id');
    const startDate = url.searchParams.get('start_date');
    const endDate = url.searchParams.get('end_date');
    
    const filters: {
      promo_code_id?: string;
      user_id?: string;
      start_date?: string;
      end_date?: string;
    } = {};
    
    if (promoCodeId) filters.promo_code_id = promoCodeId;
    if (userIdParam) filters.user_id = userIdParam;
    if (startDate) filters.start_date = startDate;
    if (endDate) filters.end_date = endDate;
    
    const usageHistory = await getPromoCodeUsageHistory(filters);
    return NextResponse.json(usageHistory);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching promo code usage history:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch promo code usage history: ${error.message}` },
      { status: 500 }
    );
  }
} 
