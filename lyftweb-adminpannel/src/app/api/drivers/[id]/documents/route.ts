import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get all documents for a driver
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin', 'operations_manager', 'support_agent'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Check if driver exists
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Fetch all documents for the driver
    const { data: documents, error } = await supabase
      .from('driver_documents')
      .select('*')
      .eq('driver_id', id)
      .order('uploaded_at', { ascending: false });
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ documents });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver documents:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Add a new document
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Check if driver exists
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const { 
      type, 
      document_url, 
      expiry_date = null,
      notes = null,
      is_verified = false
    } = await request.json();
    
    if (!type || !document_url) {
      return NextResponse.json(
        { error: 'Document type and URL are required' },
        { status: 400 }
      );
    }
    
    // Insert the new document
    const { data: document, error } = await supabase
      .from('driver_documents')
      .insert({
        driver_id: id,
        type,
        document_url,
        expiry_date,
        verification_notes: notes,
        is_verified,
        verification_status: is_verified ? 'verified' : 'pending',
        verified_by: is_verified ? session.user.id : null,
        verified_at: is_verified ? new Date().toISOString() : null,
        uploaded_at: new Date().toISOString(),
        uploaded_by: session.user.id
      })
      .select()
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: 'add_driver_document',
        resource_type: 'driver_document',
        resource_id: document.id,
        details: {
          driver_id: id,
          document_type: type,
          is_verified
        },
      });
    
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error adding driver document:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Verify driver documents
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Check if driver exists
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id, is_verified, verification_status')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const { 
      document_ids,
      verify_all = false,
      verification_status,
      verification_notes = null
    } = await request.json();
    
    if (!document_ids && !verify_all) {
      return NextResponse.json(
        { error: 'Document IDs or verify_all flag is required' },
        { status: 400 }
      );
    }
    
    if (!verification_status) {
      return NextResponse.json(
        { error: 'Verification status is required' },
        { status: 400 }
      );
    }
    
    const isVerified = verification_status === 'verified';
    
    // Update the document verification status
    let documentUpdateQuery = supabase
      .from('driver_documents')
      .update({
        verification_status,
        is_verified: isVerified,
        verification_notes,
        verified_by: session.user.id,
        verified_at: new Date().toISOString()
      });
      
    if (verify_all) {
      documentUpdateQuery = documentUpdateQuery.eq('driver_id', id);
    } else {
      documentUpdateQuery = documentUpdateQuery.in('id', document_ids).eq('driver_id', id);
    }
    
    const { data: updatedDocuments, error } = await documentUpdateQuery.select();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Update driver verification status if all required documents are verified
    if (isVerified) {
      // Check if all required documents are verified
      const { count: requiredDocsCount, error: countError } = await supabase
        .from('document_requirements')
        .select('*', { count: 'exact' });
        
      if (countError) {
        if (process.env.NODE_ENV !== "production") {
      console.error('Error checking required documents:', countError);
        }
        // Continue anyway
      }
      
      const { data: verifiedDocuments, error: verifiedError } = await supabase
        .from('driver_documents')
        .select('type', { count: 'exact' })
        .eq('driver_id', id)
        .eq('is_verified', true);
        
      if (verifiedError) {
        if (process.env.NODE_ENV !== "production") {
      console.error('Error checking verified documents:', verifiedError);
        }
        // Continue anyway
      }
      
      // Get count of verified document types (distinct)
      const verifiedTypes = new Set(verifiedDocuments?.map(doc => doc.type) || []);
      const requiredCount = requiredDocsCount || 0;
      
      // If all required documents are verified, update driver status
      if (requiredCount > 0 && verifiedTypes.size >= requiredCount) {
        await supabase
          .from('drivers')
          .update({
            is_verified: true,
            verification_status: 'verified',
            verified_at: new Date().toISOString(),
            verified_by: session.user.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);
      }
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: `${verification_status}_driver_documents`,
        resource_type: 'driver',
        resource_id: id,
        details: {
          verification_status,
          document_count: updatedDocuments?.length || 0,
          document_ids: verify_all ? 'all' : document_ids,
          notes: verification_notes
        },
      });
    
    return NextResponse.json({ 
      success: true,
      documents: updatedDocuments,
      message: `Successfully ${verification_status} ${updatedDocuments?.length || 0} documents` 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error verifying driver documents:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 