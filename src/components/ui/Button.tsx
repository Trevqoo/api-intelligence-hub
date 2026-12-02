import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const VARIANT_CLASSES = {
  primary:
    'bg-[#155DFC] text-white hover:bg-[#114ED6] active:bg-[#0D3FB0] shadow-sm shadow-blue-600/15 border border-transparent',
  secondary:
    'bg-[#081A44] text-white hover:bg-[#0E2866] dark:bg-[#16D5F3] dark:text-[#081A44] dark:hover:bg-[#3CE0F8] border border-transparent',
  outline:
    'bg-white text-[#081A44] border border-slate-200 hover:bg-slate-50 hover:border-slate-300 dark:bg-[#0B1733] dark:text-[#F8FAFF] dark:border-[#1D315C] dark:hover:bg-[#102044]',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-100 hover:text-[#081A44] dark:text-slate-300 dark:hover:bg-[#102044] dark:hover:text-white border border-transparent',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 border border-transparent',
};

const SIZE_CLASSES = {
  xs: 'h-7 px-2.5 text-xs rounded-md gap-1.5',
  sm: 'h-8 px-3 text-xs font-medium rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm font-medium rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm font-semibold rounded-xl gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155DFC] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#050E24]',
          'disabled:pointer-events-none disabled:opacity-50',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
