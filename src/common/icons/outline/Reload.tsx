import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/**
 * A circular arrow — "load this again" (prompt 31: the PDF viewer's and the video player's
 * reload buttons). The button carries the `aria-label`; the icon is decoration.
 */
export function Reload({ className, ...props }: SvgIcon) {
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
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"
      />
    </svg>
  );
}
