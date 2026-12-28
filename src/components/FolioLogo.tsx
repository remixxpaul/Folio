interface FolioLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  wordmarkClassName?: string;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: 'w-7 h-7 rounded-full',
  md: 'w-8 h-8 sm:w-9 sm:h-9 rounded-full',
  lg: 'w-11 h-11 rounded-full',
} as const;

export function FolioLogo({
  size = 'md',
  showWordmark = true,
  wordmarkClassName = 'text-[17px] sm:text-[21px]',
  subtitle,
}: FolioLogoProps) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <span
        className={`${SIZE_MAP[size]} relative inline-flex items-center justify-center shrink-0 shadow-xs overflow-hidden`}
        style={{
          background:
            'linear-gradient(145deg, var(--folio-accent, #B43B1A) 0%, var(--folio-accent-hover, #8C2D19) 100%)',
        }}
        aria-hidden="true"
      >
        {/* Minimalist woven arch & compass-node emblem representing local trust & connection */}
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[74%] h-[74%]"
        >
          {/* Outer open ring */}
          <path
            d="M16 5.5C10.2 5.5 5.5 10.2 5.5 16C5.5 21.8 10.2 26.5 16 26.5C21.8 26.5 26.5 21.8 26.5 16"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Interlocking arch knot */}
          <path
            d="M10.5 20.5L16 10.5L21.5 20.5"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Cross bridge */}
          <path
            d="M12.7 17.5H19.3"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Signal node */}
          <circle cx="24.5" cy="9.5" r="2.7" fill="var(--folio-glow, #F97316)" />
        </svg>
      </span>
      {showWordmark && (
        <span className="inline-flex flex-col leading-none text-left">
          <span
            className={`font-display font-bold tracking-tight text-[#181310] dark:text-[#FAF5EF] ${wordmarkClassName}`}
          >
            Folio
          </span>
          {subtitle && (
            <span className="text-[10px] font-medium text-[#6B5F57] dark:text-[#A0948B] mt-0.5">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
