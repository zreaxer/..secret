interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'compact';
  showTagline?: boolean;
  layout?: 'horizontal' | 'stacked';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({
  variant = 'light',
  showTagline = true,
  layout = 'horizontal',
  size = 'md',
}: BrandLogoProps) {
  const isDark = variant === 'dark';
  const isCompact = variant === 'compact';
  const isStacked = layout === 'stacked';

  const iconClass = isCompact
    ? 'h-8 w-8 shrink-0'
    : size === 'lg'
      ? 'h-14 w-14 sm:h-16 sm:w-16 shrink-0'
      : 'h-11 w-11 shrink-0';

  const titleClass = isCompact
    ? 'text-[17px] sm:text-lg'
    : size === 'lg'
      ? 'text-2xl sm:text-[31px]'
      : 'text-xl sm:text-[23px]';

  const taglineClass =
    size === 'lg' ? 'text-[16px] sm:text-[18px]' : 'text-[14px] sm:text-[15px]';

  return (
    <span
      className={`inline-flex select-none ${
        isStacked
          ? 'flex-col items-center text-center gap-1.5'
          : 'items-center gap-2.5 sm:gap-3.5'
      }`}
    >
      <svg
        viewBox="0 0 56 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={iconClass}
      >
        {/* Warm coral sprout rising from inside the cart */}
        <path
          d="M28 24C29.5 14 35.5 6.5 46 3.5C44.5 13 38.5 18.5 29.5 19.5"
          fill={isDark ? '#F5936F' : '#E67247'}
        />
        <path
          d="M27.5 24.5C29.2 15.5 34.2 10 42 7"
          stroke={isDark ? '#FFD2BF' : '#FFFFFF'}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Seed diamond inside basket */}
        <path
          d="M22.5 22.5L28 30L33.5 22.5L28 20L22.5 22.5Z"
          fill={isDark ? '#F8B094' : '#EE9674'}
        />

        {/* Teal shopping cart frame */}
        <path
          d="M5 9.5H12.2L17.4 30.8C17.9 32.8 19.7 34.2 21.8 34.2H42.2C44.1 34.2 45.8 32.9 46.3 31L49.5 18.5C49.9 17 48.8 15.5 47.2 15.5H14.5"
          stroke={isDark ? '#FFFFFF' : '#0E8570'}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 25.5H45.2"
          stroke={isDark ? '#A7F3D0' : '#0E8570'}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Ringed wheels */}
        <circle
          cx="22"
          cy="40.5"
          r="3.2"
          fill={isDark ? '#F5936F' : '#E67247'}
          stroke={isDark ? '#FFFFFF' : '#0E8570'}
          strokeWidth="2.2"
        />
        <circle
          cx="40"
          cy="40.5"
          r="3.2"
          fill={isDark ? '#7BE028' : '#138F75'}
          stroke={isDark ? '#FFFFFF' : '#0E8570'}
          strokeWidth="2.2"
        />
      </svg>

      <span className={`flex flex-col leading-none ${isStacked ? 'items-center' : ''}`}>
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${titleClass} ${
            isDark ? 'text-white' : 'text-[#11212B]'
          }`}
        >
          Bu Hafta{' '}
          <span className={isDark ? 'text-[#7BE028]' : 'text-[#138F75]'}>
            Ne Yesem?
          </span>
        </span>
        {showTagline && !isCompact && (
          <span className={`mt-1 flex flex-col ${isStacked ? 'items-center' : 'items-start'}`}>
            <span
              className={`font-handwriting font-bold tracking-normal whitespace-nowrap leading-none ${taglineClass} ${
                isDark ? 'text-white/90' : 'text-[#2C3E44]'
              }`}
            >
              Akıllı Alışverişin Adresi
            </span>
            <svg
              viewBox="0 0 160 10"
              className={`mt-1 h-2 ${size === 'lg' ? 'w-36' : 'w-28'}`}
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 7.5C45 2.5 105 2 157 6.5"
                stroke={isDark ? '#F5936F' : '#E67247'}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
        )}
      </span>
    </span>
  );
}
