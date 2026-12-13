"use client";

export function PadlockIcon({
  size = 18,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 10V7.5C8 5.01472 10.0147 3 12.5 3H11.5C13.9853 3 16 5.01472 16 7.5V10"
        stroke="#d4d4d8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="5" y="10" width="14" height="11" rx="2.6" fill="#d4d4d8" />
      <circle cx="12" cy="14.6" r="1.75" fill="#3f3f46" />
      <rect x="11.15" y="15.3" width="1.7" height="3.1" rx="0.85" fill="#3f3f46" />
    </svg>
  );
}
