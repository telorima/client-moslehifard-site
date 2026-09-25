import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** A rounded square, a lens and a viewfinder dot. The Instagram line on `/contact`. */
export function Instagram({ className, ...props }: SvgIcon) {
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
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.75" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="3.9" strokeWidth="1.5" />
      <circle cx="17.1" cy="6.9" r="0.4" strokeWidth="1.5" />
    </svg>
  );
}
