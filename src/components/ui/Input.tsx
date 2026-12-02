import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const BASE_INPUT =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#081A44] placeholder:text-slate-400 transition-colors ' +
  'focus:border-[#155DFC] focus:outline-none focus:ring-2 focus:ring-[#155DFC]/20 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 ' +
  'dark:border-[#1D315C] dark:bg-[#0B1733] dark:text-[#F8FAFF] dark:placeholder:text-slate-500 dark:focus:border-[#16D5F3]';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id || autoId;
    return (
      <div className="space-y-1.5">
        {label ? (
          <label htmlFor={inputId} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
        ) : null}
        <input ref={ref} id={inputId} className={cn(BASE_INPUT, error && 'border-rose-500', className)} {...props} />
        {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
        {!error && hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const autoId = React.useId();
    const areaId = id || autoId;
    return (
      <div className="space-y-1.5">
        {label ? (
          <label htmlFor={areaId} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
        ) : null}
        <textarea ref={ref} id={areaId} className={cn(BASE_INPUT, 'min-h-[88px]', error && 'border-rose-500', className)} {...props} />
        {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, children, ...props }, ref) => {
    const autoId = React.useId();
    const selectId = id || autoId;
    return (
      <div className="space-y-1.5">
        {label ? (
          <label htmlFor={selectId} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
        ) : null}
        <select ref={ref} id={selectId} className={cn(BASE_INPUT, 'cursor-pointer', error && 'border-rose-500', className)} {...props}>
          {children}
        </select>
        {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
      </div>
    );
  }
);
Select.displayName = 'Select';

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(BASE_INPUT, 'pl-9 pr-8')}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
