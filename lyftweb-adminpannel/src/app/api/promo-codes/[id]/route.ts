import { NextRequest, NextResponse } from 'next/server';
import { 
  getPromoCodeById,
  updatePromoCode,
  setPromoCodeStatus,
  deletePromoCode,
} from '@/services/promoCodeService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/promo-codes/[id] - Get a single promo code by ID (admin only)
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view promo codes.' },
        { status: 403 }
      );
    }
    
    const promoCode = await getPromoCodeById(id);
    return NextResponse.json(promoCode);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching promo code ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to fetch promo code: ${error.message}` },
      { status: 500 }
    );
  }
}

// PATCH /api/promo-codes/[id] - Update a promo code (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.update');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to update promo codes.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Validate dates if they're being updated
    if (data.valid_from && data.valid_until) {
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
    }
    
    const updatedPromoCode = await updatePromoCode(id, data);
    return NextResponse.json(updatedPromoCode);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error updating promo code ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to update promo code: ${error.message}` },
      { status: 500 }
    );
  }
}

// PUT /api/promo-codes/[id]/status - Activate or deactivate a promo code (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.update');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to update promo codes.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    if (data.is_active === undefined) {
      return NextResponse.json(
        { error: 'Status update requires is_active field' },
        { status: 400 }
      );
    }
    
    const updatedPromoCode = await setPromoCodeStatus(id, data.is_active);
    return NextResponse.json(updatedPromoCode);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error updating promo code status ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to update promo code status: ${error.message}` },
      { status: 500 }
    );
  }
}

// DELETE /api/promo-codes/[id] - Delete a promo code (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'promo_codes.delete');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to delete promo codes.' },
        { status: 403 }
      );
    }
    
    const result = await deletePromoCode(id);
    return NextResponse.json(result);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error deleting promo code ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to delete promo code: ${error.message}` },
      { status: 500 }
    );
  }
} 