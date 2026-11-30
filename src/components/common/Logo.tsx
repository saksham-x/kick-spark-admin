import { cn } from '@/lib/utils';

interface LogoProps {
  variant?: 'light' | 'dark';
  iconOnly?: boolean;
  className?: string;
}

/** KickSpark brand mark: golden bolt, "Kick" (navy or white), "Spark" (amber), spaced "TECHNOLOGIES". */
export function Logo({ variant = 'dark', iconOnly = false, className }: LogoProps) {
  const kickColor = variant === 'dark' ? '#F8FAFC' : '#0B1120';
  const subColor = variant === 'dark' ? '#94A3B8' : '#475569';

  if (iconOnly) {
    return (
      <svg viewBox="0 0 40 48" className={cn('h-8 w-auto', className)} role="img" aria-label="KickSpark">
        <path d="M25.5 1 4 28h13.2L13.5 47 36 18.5H22.6L28.5 1z" fill="#F59E0B" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 236 56" className={cn('h-9 w-auto', className)} role="img" aria-label="KickSpark Technologies">
      <path d="M25.5 3 4 30h13.2L13.5 53 36 22.5H22.6L28.5 3z" fill="#F59E0B" />
      <text x="44" y="33" fontFamily="Manrope, Inter, system-ui, sans-serif" fontWeight="800" fontSize="30" letterSpacing="-0.5">
        <tspan fill={kickColor}>Kick</tspan>
        <tspan fill="#F59E0B">Spark</tspan>
      </text>
      <text x="45" y="50" fontFamily="Manrope, Inter, system-ui, sans-serif" fontWeight="700" fontSize="9.5" letterSpacing="5.6" fill={subColor}>
        TECHNOLOGIES
      </text>
    </svg>
  );
}
