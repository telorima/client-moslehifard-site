import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** An envelope. The email line on `/contact`. */
export function Mail({ className, ...props }: SvgIcon) {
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
      <rect x="3.5" y="5.5" width="17" height="13" rx="1" strokeWidth="1.5" />
      <path strokeLinejoin="round" strokeWidth="1.5" d="M3.75 6.25L12 12.75l8.25-6.5" />
    </svg>
  );
}
