import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const iconDimensions =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#0369A1" />
        <path
          d="M8.5 19.5C11.2 19.5 12.2 13.5 15 13.5C17.8 13.5 18.6 22.5 21.4 22.5C23.8 22.5 24.8 17.5 27.5 17.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 26C13.5 27.6 15.8 28.2 18 28.2C20.2 28.2 22.5 27.6 25 26"
          stroke="#5EEAD4"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-slate-900 ${textSize}`}>
          CampusWell <span className="text-teal-700">AI</span>
        </span>
      )}
    </span>
  );
};
