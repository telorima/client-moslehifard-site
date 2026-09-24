import { cn } from '@/common/lib/utils';
import type { SvgIcon } from '@/common/types/svg';

/** Nine squares, three by three. The viewer's "all photographs" view. */
export function Grid({ className, ...props }: SvgIcon) {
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
        d="M3.5 3.5h3v3h-3zM10.5 3.5h3v3h-3zM17.5 3.5h3v3h-3zM3.5 10.5h3v3h-3zM10.5 10.5h3v3h-3zM17.5 10.5h3v3h-3zM3.5 17.5h3v3h-3zM10.5 17.5h3v3h-3zM17.5 17.5h3v3h-3z"
      />
    </svg>
  );
}
