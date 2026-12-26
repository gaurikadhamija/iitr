export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconDim = size === 'sm' ? 24 : size === 'lg' ? 36 : 28;
  const textClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="10" fill="#7A4F34" />
        <path
          d="M11 25C13.5 18.5 17 14 25 11"
          stroke="#F6F1E6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M16 25C18 20.5 21 17.5 25 16"
          stroke="#D6B08C"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="2 3"
        />
        <circle cx="25" cy="11" r="2.2" fill="#F6F1E6" />
      </svg>
      <span className={`font-display font-semibold tracking-tight text-espresso ${textClass}`}>
        DriveEase
      </span>
    </span>
  );
}
