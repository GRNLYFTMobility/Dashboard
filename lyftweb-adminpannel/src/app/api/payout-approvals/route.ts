import { NextRequest, NextResponse } from 'next/server';
import { checkPermission } from '../../../services/permissionService';
import * as payoutService from '../../../services/driverPayoutService';

// Get payout approval requests with filtering
export async function GET(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin', 'finance']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const payoutId = searchParams.get('payout_id') || undefined;
    const status = searchParams.get('status') || undefined;
    const approvalLevel = searchParams.has('approval_level') 
      ? parseInt(searchParams.get('approval_level') || '1') 
      : undefined;

    const filters = {
      payout_id: payoutId,
      status,
      approval_level: approvalLevel
    };

    const { data, error } = await payoutService.getPayoutApprovals(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in payout approvals API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Submit a payout for approval or update approval status
export async function POST(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, user, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin', 'finance']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const action = body.action;

    // Action can be either 'submit' or 'approve' or 'reject'
    if (!['submit', 'approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action. Must be submit, approve, or reject' }, { status: 400 });
    }

    if (action === 'submit') {
      // Submit a payout for approval
      if (!body.payout_id) {
        return NextResponse.json({ error: 'Payout ID is required' }, { status: 400 });
      }

      const { success, error } = await payoutService.submitPayoutForApproval(
        body.payout_id,
        body.notes
      );

      if (!success) {
        return NextResponse.json({ error }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: 'Payout submitted for approval'
      });
    } else {
      // Approve or reject a payout
      if (!body.approval_id) {
        return NextResponse.json({ error: 'Approval ID is required' }, { status: 400 });
      }

      if (!user?.id) {
        return NextResponse.json({ error: 'User ID could not be determined' }, { status: 400 });
      }

      const { success, error } = await payoutService.approveOrRejectPayout(
        body.approval_id,
        action === 'approve' ? 'approved' : 'rejected',
        user.id,
        body.notes
      );

      if (!success) {
        return NextResponse.json({ error }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: `Payout ${action === 'approve' ? 'approved' : 'rejected'} successfully`
      });
    }
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in payout approval API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
