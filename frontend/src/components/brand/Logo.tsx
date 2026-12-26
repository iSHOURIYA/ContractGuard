import { cn } from '@/lib/cn';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { icon: 'h-6 w-6', text: 'text-[15px]' },
  md: { icon: 'h-7 w-7', text: 'text-[16px]' },
  lg: { icon: 'h-8 w-8', text: 'text-[18px]' },
};

/**
 * Original ContractGuard mark: a precision shield frame enclosing
 * geometric curly-brace brackets to represent verified API JSON contracts.
 */
export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  const styles = SIZE_MAP[size];
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(styles.icon, 'shrink-0')}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="6"
          fill="#1B202B"
          stroke="#2B3443"
          strokeWidth="1.25"
        />
        <path
          d="M14 5.5L21 8.5V14.2C21 18.2 17.9 21.3 14 22.7C10.1 21.3 7 18.2 7 14.2V8.5L14 5.5Z"
          stroke="#8B8CF6"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 11.2C11.4 11.2 11 11.6 11 12.4V13.1C11 13.7 10.6 14 10.1 14C10.6 14 11 14.3 11 14.9V15.6C11 16.4 11.4 16.8 12.2 16.8"
          stroke="#F1F4FA"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.8 11.2C16.6 11.2 17 11.6 17 12.4V13.1C17 13.7 17.4 14 17.9 14C17.4 14 17 14.3 17 14.9V15.6C17 16.4 16.6 16.8 15.8 16.8"
          stroke="#F1F4FA"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            'font-semibold tracking-[-0.02em] text-text-primary leading-none',
            styles.text,
          )}
        >
          ContractGuard
        </span>
      )}
    </span>
  );
}
