import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getGlobalDispatchConfig, 
  updateGlobalDispatchConfig,
  getUserDispatchSettings,
  saveUserDispatchSettings,
  DispatchConfigData
} from '../../../../services/dispatchSettingsService';

// Get dispatch configuration
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Authorize the request
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user role has permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    const isAdminOrDispatcher = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!isAdminOrDispatcher) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Get global dispatch configuration
    const { data: globalConfig, error: globalConfigError } = await getGlobalDispatchConfig();
    
    if (globalConfigError) {
      return NextResponse.json(
        { error: 'Failed to fetch global dispatch configuration', details: globalConfigError },
        { status: 500 }
      );
    }
    
    // Get user-specific settings if available
    const { data: userSettings, error: userSettingsError } = await getUserDispatchSettings(session.user.id);
    
    // Combine global and user settings in the response
    return NextResponse.json({
      global: globalConfig,
      user: userSettings
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Dispatch config fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// Update dispatch configuration
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get parameters from request
    const { 
      global_config, 
      user_settings, 
      scope = 'user' // 'user' or 'global'
    } = await request.json();
    
    // Authorize the request
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user role has permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    // Allow dispatchers to update user settings, but only admins can update global config
    const isAdmin = userData?.role && ['admin', 'super_admin'].includes(userData.role);
    const isDispatcher = userData?.role === 'dispatcher';
    
    if (scope === 'global' && !isAdmin) {
      return NextResponse.json({ 
        error: 'Only admins can update global dispatch configuration'
      }, { status: 403 });
    }
    
    if (!isAdmin && !isDispatcher) {
      return NextResponse.json({ 
        error: 'Insufficient permissions'
      }, { status: 403 });
    }
    
    // Handle global config updates (admin only)
    let globalUpdateResult: { success: boolean; error: string | null } = { success: true, error: null };
    if (scope === 'global' && global_config && isAdmin) {
      globalUpdateResult = await updateGlobalDispatchConfig(global_config);
      
      if (!globalUpdateResult.success) {
        return NextResponse.json({
          error: 'Failed to update global dispatch configuration',
          details: globalUpdateResult.error
        }, { status: 500 });
      }
    }
    
    // Handle user settings updates
    let userUpdateResult: { success: boolean; error: string | null } = { success: true, error: null };
    if (user_settings) {
      userUpdateResult = await saveUserDispatchSettings(session.user.id, user_settings);
      
      if (!userUpdateResult.success) {
        return NextResponse.json({
          error: 'Failed to update user dispatch settings',
          details: userUpdateResult.error
        }, { status: 500 });
      }
    }
    
    // Return updated configuration
    const { data: updatedGlobalConfig } = await getGlobalDispatchConfig();
    const { data: updatedUserSettings } = await getUserDispatchSettings(session.user.id);
    
    return NextResponse.json({
      success: true,
      global: updatedGlobalConfig,
      user: updatedUserSettings
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Dispatch config update error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
