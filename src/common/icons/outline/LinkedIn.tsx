import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/**
 * A rounded square holding "in": a dot, a stem and an arch. The LinkedIn line on `/contact`
 * (prompt 38), in `Instagram`'s 24-unit, 1.5-stroke outline.
 */
export function LinkedIn({ className, ...props }: SvgIcon) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      className={cn('size-4 text-current', className)}
      {...props}
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" strokeWidth="1.5" />
      <circle cx="8.25" cy="7.75" r="0.4" strokeWidth="1.5" />
      <path d="M8.25 10.75v5.75" strokeWidth="1.5" />
      <path
        d="M11.75 16.5v-5.75m0 2.75c0-1.6 1.05-2.75 2.4-2.75s2.35 1.15 2.35 2.75v3"
        strokeWidth="1.5"
      />
    </svg>
  );
}
