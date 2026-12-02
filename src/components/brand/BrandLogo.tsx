import React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  variant?: 'horizontal' | 'mark' | 'compact' | 'mono';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
  className?: string;
}

const MARK_SIZES = {
  xs: 20,
  sm: 28,
  md: 34,
  lg: 44,
  xl: 64,
};

const TEXT_SIZES = {
  xs: 'text-sm',
  sm: 'text-[15px]',
  md: 'text-lg',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

export function BrandMarkSvg({
  size = 34,
  mono = false,
  inverted = false,
  className,
}: {
  size?: number;
  mono?: boolean;
  inverted?: boolean;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, '');
  const monoFill = inverted ? '#F8FAFF' : '#081A44';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="API Intelligence Hub Logo Mark"
      className={cn('shrink-0', className)}
    >
      {!mono && (
        <defs>
          <linearGradient id={`ribA-${uid}`} x1="8" y1="50" x2="54" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#155DFC' : '#081A44'} />
            <stop offset="55%" stopColor={inverted ? '#087CFF' : '#155DFC'} />
            <stop offset="100%" stopColor={inverted ? '#16D5F3' : '#087CFF'} />
          </linearGradient>
          <linearGradient id={`ribB-${uid}`} x1="56" y1="18" x2="14" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#16D5F3" />
            <stop offset="52%" stopColor={inverted ? '#38BDF8' : '#087CFF'} />
            <stop offset="100%" stopColor="#155DFC" />
          </linearGradient>
          <linearGradient id={`bars-${uid}`} x1="20" y1="46" x2="44" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#3B82F6' : '#081A44'} />
            <stop offset="50%" stopColor="#155DFC" />
            <stop offset="100%" stopColor="#16D5F3" />
          </linearGradient>
          <linearGradient id={`flow-${uid}`} x1="20" y1="31" x2="43" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#38BDF8' : '#155DFC'} />
            <stop offset="100%" stopColor="#16D5F3" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M11.8 44.2 L9.5 42.9 A5.5 5.5 0 0 1 6.75 38.1 L6.75 23.6 A5.5 5.5 0 0 1 9.5 18.8 L29.25 7.4 A5.5 5.5 0 0 1 34.75 7.4 L49.4 15.85"
        stroke={mono ? monoFill : `url(#ribA-${uid})`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M54.6 20.6 A5.5 5.5 0 0 1 57.25 25.3 L57.25 40.4 A5.5 5.5 0 0 1 54.5 45.2 L34.75 56.6 A5.5 5.5 0 0 1 29.25 56.6 L16.2 49.05"
        stroke={mono ? monoFill : `url(#ribB-${uid})`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="20.4" y="37.2" width="4.8" height="9.4" rx="2.4" fill={mono ? monoFill : inverted ? '#3B82F6' : '#155DFC'} />
      <rect x="29.6" y="31.8" width="4.8" height="14.8" rx="2.4" fill={mono ? monoFill : '#087CFF'} />
      <rect x="38.8" y="26.4" width="4.8" height="20.2" rx="2.4" fill={mono ? monoFill : inverted ? '#16D5F3' : `url(#bars-${uid})`} />
      <path
        d="M22.2 31.2 C26.4 30, 28.6 26.4, 32 25 C35.4 23.6, 38 21.8, 41.2 19.6"
        stroke={mono ? monoFill : `url(#flow-${uid})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="22.2" cy="31.2" r="2.55" fill={mono ? monoFill : inverted ? '#38BDF8' : '#155DFC'} />
      <circle cx="32" cy="25" r="2.85" fill={mono ? monoFill : inverted ? '#16D5F3' : '#087CFF'} />
      {!mono && <circle cx="32" cy="25" r="1.1" fill={inverted ? '#081A44' : '#F8FAFF'} />}
      <circle cx="41.2" cy="19.6" r="2.55" fill={mono ? monoFill : inverted ? '#F8FAFF' : '#16D5F3'} />
    </svg>
  );
}

export function BrandLogo({ variant = 'horizontal', size = 'md', inverted = false, className }: BrandLogoProps) {
  const px = MARK_SIZES[size];

  if (variant === 'mark') {
    return <BrandMarkSvg size={px} inverted={inverted} className={className} />;
  }

  if (variant === 'mono') {
    return (
      <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
        <BrandMarkSvg size={px} mono inverted={inverted} />
        <span
          className={cn(
            'tracking-tight leading-none whitespace-nowrap',
            TEXT_SIZES[size],
            inverted ? 'text-[#F8FAFF]' : 'text-[#081A44] dark:text-[#F8FAFF]'
          )}
        >
          <strong className="font-bold">API</strong>{' '}
          <span className="font-medium opacity-90">Intelligence Hub</span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="dark:hidden">
        <BrandMarkSvg size={px} inverted={inverted} />
      </span>
      <span className="hidden dark:inline-flex">
        <BrandMarkSvg size={px} inverted={true} />
      </span>
      <span className={cn('tracking-tight leading-none whitespace-nowrap', TEXT_SIZES[size])}>
        <strong
          className={cn(
            'font-bold tracking-[-0.02em]',
            inverted ? 'text-[#F8FAFF]' : 'text-[#081A44] dark:text-[#F8FAFF]'
          )}
        >
          API
        </strong>{' '}
        <span
          className={cn(
            'font-medium tracking-[-0.01em]',
            inverted ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'
          )}
        >
          {variant === 'compact' ? 'Hub' : 'Intelligence Hub'}
        </span>
      </span>
    </span>
  );
}
