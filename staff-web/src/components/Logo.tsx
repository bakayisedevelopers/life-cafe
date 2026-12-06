import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const LifeCafeLogo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  inverted = false,
}) => {
  const sizeClasses = {
    sm: 'h-7 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-12 w-auto',
  };

  const fillColor = inverted ? '#FFFFFF' : '#000000';

  return (
    <svg
      viewBox="0 0 320 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${sizeClasses[size]} ${className}`}
      aria-label="Life Café Logo"
    >
      <rect x="20" y="20" width="28" height="230" fill={fillColor} />
      <rect x="20" y="222" width="230" height="28" fill={fillColor} />
      <rect x="88" y="70" width="28" height="210" fill={fillColor} />
      <rect x="88" y="20" width="28" height="28" fill={fillColor} />
      <rect x="146" y="100" width="110" height="24" fill={fillColor} />
      <rect x="146" y="100" width="28" height="180" fill={fillColor} />
      <rect x="200" y="156" width="76" height="24" fill={fillColor} />
      <rect x="200" y="270" width="105" height="24" fill={fillColor} />
      <text
        x="198"
        y="335"
        fill={fillColor}
        fontSize="34"
        fontWeight="400"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="6"
      >
        CAFÉ
      </text>
    </svg>
  );
};
