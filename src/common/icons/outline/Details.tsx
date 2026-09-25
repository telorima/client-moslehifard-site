import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** A page of text: horizontal lines, the last one short. The viewer's "details" view. */
export function Details({ className, ...props }: SvgIcon) {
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
      <path strokeLinecap="round" strokeWidth="1.5" d="M5 6h14M5 10h14M5 14h14M5 18h8" />
    </svg>
  );
}
