import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** A map pin. An address line on `/contact`. */
export function MapPin({ className, ...props }: SvgIcon) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={cn('size-4 text-current', className)}
      {...props}
    >
      <path
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M12 21.25s-6.75-6.1-6.75-11.25a6.75 6.75 0 0 1 13.5 0c0 5.15-6.75 11.25-6.75 11.25z"
      />
      <circle cx="12" cy="10" r="2.4" strokeWidth="1.5" />
    </svg>
  );
}
