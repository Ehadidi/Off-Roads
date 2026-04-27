import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/app/lib/utils';

const buttonVariants = cva(
  'rounded-lg font-medium transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 justify-center',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white hover:bg-primary-hover',
        secondary: 'bg-gray-200 text-gray-700 hover:bg-gray-300',
        dark: 'bg-secondary text-white hover:bg-secondary-hover',
        danger: 'bg-red-100 text-red-700 hover:bg-red-200',
        success: 'bg-green-100 text-green-700 hover:bg-green-200',
        warning: 'bg-amber-100 text-amber-700 hover:bg-amber-200',
        outline: 'bg-white border-2 border-primary text-primary hover:bg-primary hover:text-white',
      },
      size: {
        sm: 'px-3 py-1 text-[12px]',
        md: 'px-4 py-2 text-[13px]',
        lg: 'px-6 py-2.5 text-[14px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  icon?: string;
  loading?: boolean;
}

function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        buttonVariants({ variant, size }),
        (disabled || loading) && 'opacity-50 cursor-not-allowed',
        className
      )}
      {...props}
    >
      {loading && (
        <i className="ri-loader-4-line animate-spin text-lg w-4 h-4 flex items-center justify-center"></i>
      )}
      {!loading && icon && <i className={`${icon} text-lg w-4 h-4 flex items-center justify-center`}></i>}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
export default Button;
