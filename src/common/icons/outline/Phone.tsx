import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** A telephone handset. A phone line on `/contact`. */
export function Phone({ className, ...props }: SvgIcon) {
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
        d="M8.2 3.5H5.6a1.9 1.9 0 0 0-1.9 2.05c.55 7.55 6.3 13.3 13.85 13.85a1.9 1.9 0 0 0 2.05-1.9v-2.6l-4.05-1.6-1.85 1.85a11.2 11.2 0 0 1-4.9-4.9L10.65 8.4 8.2 3.5z"
      />
    </svg>
  );
}
