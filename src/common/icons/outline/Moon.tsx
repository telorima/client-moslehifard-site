import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** The theme button on the light theme: press to switch TO dark. */
export function Moon({ className, ...props }: SvgIcon) {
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
        d="M20 13.7A8.25 8.25 0 1 1 10.3 4a6.75 6.75 0 0 0 9.7 9.7Z"
      />
    </svg>
  );
}
