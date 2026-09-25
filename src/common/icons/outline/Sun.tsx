import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** The theme button on the dark theme: press to switch TO light. */
export function Sun({ className, ...props }: SvgIcon) {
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
      <circle cx="12" cy="12" r="4.5" strokeWidth="1.5" />
      <path
        strokeLinecap="round"
        strokeWidth="1.5"
        d="M12 2.5v2.25M12 19.25v2.25M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.5 12h2.25M19.25 12h2.25M4.4 19.6l1.6-1.6M18 6l1.6-1.6"
      />
    </svg>
  );
}
