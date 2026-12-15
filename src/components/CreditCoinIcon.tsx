import { useId } from 'react';

export function CreditCoinIcon({ className = 'w-4 h-4' }: { className?: string }) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={`url(#${gradId})`}
        stroke="#F59E0B"
        strokeWidth="1.5"
      />
      <circle
        cx="12"
        cy="12"
        r="7.2"
        stroke="#FEF3C7"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeDasharray="2 1.5"
      />
      <path
        d="M12 7.5V12L14.8 13.8"
        stroke="#78350F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id={gradId}
          x1="3"
          y1="3"
          x2="21"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FDE68A" />
          <stop offset="0.5" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}
