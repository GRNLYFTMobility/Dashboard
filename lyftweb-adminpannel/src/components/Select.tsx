import React from 'react';

interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onValueChange?: (value: string) => void;
  options?: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({
  id,
  name,
  label,
  value,
  onChange,
  onValueChange,
  options = [],
  placeholder,
  error,
  required = false,
  disabled = false,
  className = '',
  children,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (onChange) {
      onChange(e);
    }
    if (onValueChange) {
      onValueChange(e.target.value);
    }
  };

  return (
    <div className="w-full">
      {label && (
        <label 
          htmlFor={id} 
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <select
        id={id}
        name={name}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className={`block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
          error ? 'border-red-500' : ''
        } ${disabled ? 'bg-gray-100 text-gray-500' : ''} ${className}`}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options && options.length > 0 && options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
};

// Add primitive components to support shadcn/ui style usage
export interface SelectTriggerProps {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export const SelectTrigger: React.FC<SelectTriggerProps> = ({ id, className, children }) => (
  <div id={id} className={`relative ${className}`}>
    {children}
  </div>
);

export interface SelectValueProps {
  className?: string;
  placeholder?: string;
  children?: React.ReactNode;
}

export const SelectValue: React.FC<SelectValueProps> = ({ className, placeholder, children }) => (
  <span className={className}>{children || placeholder}</span>
);

export interface SelectContentProps {
  className?: string;
  children?: React.ReactNode;
}

export const SelectContent: React.FC<SelectContentProps> = ({ className, children }) => (
  <div className={`absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg ${className}`}>
    {children}
  </div>
);

export interface SelectItemProps {
  value: string;
  className?: string;
  children?: React.ReactNode;
}

export const SelectItem: React.FC<SelectItemProps> = ({ value, className, children }) => (
  <div className={`px-3 py-2 hover:bg-gray-100 cursor-pointer ${className}`} data-value={value}>
    {children}
  </div>
); 
