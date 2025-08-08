/**
 * LYFT India Admin Panel Theme System
 * 
 * This file contains all color definitions and theme tokens.
 * To change the application's color scheme, only this file needs to be updated.
 */

// Color palette tokens - Raw color values
export const colors = {
  // Primary brand colors
  primary: {
    50: '#FFF7ED',
    100: '#FFEDD5',
    200: '#FED7AA',
    300: '#FDBA74',
    400: '#FB923C',
    500: '#F97316', // Primary base color
    600: '#EA580C',
    700: '#C2410C',
    800: '#9A3412',
    900: '#7C2D12',
  },
  
  // Neutrals
  neutral: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },
  
  // Accents/Supporting colors
  accent: {
    50: '#E0F2FE',
    100: '#BAE6FD',
    200: '#7DD3FC',
    300: '#38BDF8',
    400: '#0EA5E9',
    500: '#0284C7',
    600: '#0369A1',
    700: '#075985',
    800: '#0C4A6E',
    900: '#082F49',
  },
  
  // Semantic colors for status
  success: {
    light: '#D1FAE5',
    main: '#10B981',
    dark: '#065F46',
  },
  warning: {
    light: '#FEF3C7',
    main: '#F59E0B',
    dark: '#B45309',
  },
  error: {
    light: '#FEE2E2',
    main: '#EF4444',
    dark: '#B91C1C',
  },
  info: {
    light: '#DBEAFE',
    main: '#3B82F6',
    dark: '#1E40AF',
  },
  
  // Core colors
  white: '#FFFFFF',
  black: '#000000',
};

// Semantic theme tokens - Reference the color tokens above
export const theme = {
  // Background colors
  background: {
    primary: colors.white,
    secondary: colors.neutral[50],
    tertiary: colors.neutral[100],
  },
  
  // Text colors
  text: {
    primary: colors.neutral[900],
    secondary: colors.neutral[600],
    tertiary: colors.neutral[500],
    disabled: colors.neutral[400],
    inverse: colors.white,
  },
  
  // Border colors
  border: {
    light: colors.neutral[200],
    default: colors.neutral[300],
    dark: colors.neutral[400],
  },
  
  // Brand specific elements
  brand: {
    primary: colors.primary[500],
    primaryHover: colors.primary[600],
    primaryActive: colors.primary[700],
    primaryLight: colors.primary[100],
    secondary: colors.black,
    accent: colors.accent[500],
  },
  
  // UI component specific
  button: {
    primary: {
      background: colors.primary[500],
      hover: colors.primary[600],
      active: colors.primary[700],
      text: colors.white,
    },
    secondary: {
      background: colors.black,
      hover: colors.neutral[800],
      active: colors.neutral[700],
      text: colors.white,
    },
    outline: {
      background: 'transparent',
      hover: colors.primary[50],
      active: colors.primary[100],
      text: colors.black,
      border: colors.neutral[300],
    },
    ghost: {
      background: 'transparent',
      hover: colors.neutral[100],
      active: colors.neutral[200],
      text: colors.neutral[700],
    },
  },
  
  // Card and container styling
  card: {
    background: colors.white,
    border: colors.neutral[200],
    shadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  
  // Status indicators
  status: {
    success: colors.success.main,
    warning: colors.warning.main,
    error: colors.error.main,
    info: colors.info.main,
  },
  
  // Chart and visual elements colors
  chart: {
    primary: colors.primary[500],
    secondary: colors.black,
    tertiary: colors.accent[500],
    quaternary: colors.primary[300],
  },
};

// Export a function to access theme values in components
export const getThemeValue = (path: string): string => {
  const parts = path.split('.');
  let result: any = theme;
  
  for (const part of parts) {
    if (result[part] === undefined) {
      process.env.NODE_ENV !== "production" && console.warn(`Theme path "${path}" is not valid`);
      return '';
    }
    result = result[part];
  }
  
  return result;
}; 
