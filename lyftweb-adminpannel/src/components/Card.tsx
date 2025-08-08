import React, { HTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'outline' | 'ghost';
  gradient?: boolean;
  hoverable?: boolean;
  elevated?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', gradient = false, hoverable = false, elevated = false, ...props }, ref) => {
    const variantClasses = {
      default: 'bg-white border-gray-100',
      primary: 'bg-primary-50 border-primary-100 text-primary-900',
      secondary: 'bg-gray-50 border-gray-200',
      outline: 'bg-transparent border-gray-200',
      ghost: 'bg-transparent border-transparent',
    };

    const gradientClass = gradient 
      ? 'bg-gradient-to-br from-white to-gray-50'
      : '';
    
    const hoverableClass = hoverable
      ? 'transition-all duration-300 hover:shadow-md hover:border-gray-300 hover:translate-y-[-2px]'
      : '';
    
    const elevatedClass = elevated
      ? 'shadow-md'
      : 'shadow-sm';

    return (
      <div
        ref={ref}
        className={clsx(
          'rounded-xl border',
          variantClasses[variant],
          gradientClass,
          hoverableClass,
          elevatedClass,
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, compact = false, ...props }, ref) => (
    <div
      ref={ref}
      className={clsx(
        'flex flex-col space-y-1.5 border-b border-gray-100', 
        compact ? 'p-4' : 'p-6',
        className
      )}
      {...props}
    />
  )
);
CardHeader.displayName = 'CardHeader';

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  size?: 'sm' | 'md' | 'lg';
}

export const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, size = 'md', ...props }, ref) => {
    const sizeClasses = {
      sm: 'text-base',
      md: 'text-lg',
      lg: 'text-xl',
    };

    return (
      <h3
        ref={ref}
        className={clsx(
          'font-semibold leading-none tracking-tight text-gray-900',
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
CardTitle.displayName = 'CardTitle';

export interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {}

export const CardDescription = React.forwardRef<HTMLParagraphElement, CardDescriptionProps>(
  ({ className, ...props }, ref) => (
    <p
      ref={ref}
      className={clsx('text-sm text-gray-600', className)}
      {...props}
    />
  )
);
CardDescription.displayName = 'CardDescription';

export interface CardContentProps extends HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export const CardContent = React.forwardRef<HTMLDivElement, CardContentProps>(
  ({ className, compact = false, ...props }, ref) => (
    <div 
      ref={ref} 
      className={clsx(
        compact ? 'p-4 pt-0' : 'p-6 pt-0', 
        className
      )} 
      {...props} 
    />
  )
);
CardContent.displayName = 'CardContent';

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  compact?: boolean;
}

export const CardFooter = React.forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, compact = false, ...props }, ref) => (
    <div
      ref={ref}
      className={clsx(
        'flex items-center border-t border-gray-100',
        compact ? 'p-4 pt-3' : 'p-6 pt-3',
        className
      )}
      {...props}
    />
  )
);
CardFooter.displayName = 'CardFooter';

// Additional modern card components
export interface CardBadgeProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
}

export const CardBadge = React.forwardRef<HTMLDivElement, CardBadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    const variantClasses = {
      default: 'bg-gray-100 text-gray-800',
      primary: 'bg-primary-100 text-primary-800',
      success: 'bg-green-100 text-green-800',
      warning: 'bg-amber-100 text-amber-800',
      danger: 'bg-red-100 text-red-800',
    };

    return (
      <div
        ref={ref}
        className={clsx(
          'inline-flex items-center rounded-full py-1 px-2 text-xs font-medium',
          variantClasses[variant],
          className
        )}
        {...props}
      />
    );
  }
);
CardBadge.displayName = 'CardBadge';

export interface CardIconProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const CardIcon = React.forwardRef<HTMLDivElement, CardIconProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variantClasses = {
      default: 'bg-gray-100 text-gray-600',
      primary: 'bg-primary-100 text-primary-600',
      success: 'bg-green-100 text-green-600',
      warning: 'bg-amber-100 text-amber-600',
      danger: 'bg-red-100 text-red-600',
    };

    const sizeClasses = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-12 h-12',
    };

    return (
      <div
        ref={ref}
        className={clsx(
          'flex items-center justify-center rounded-full',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
CardIcon.displayName = 'CardIcon'; 
