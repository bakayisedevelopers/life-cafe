import React from 'react';
import logoImg from '../assets/images/life_cafe_logo_1785605784425.jpg';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'image' | 'svg' | 'icon';
  inverted?: boolean;
}

export const LifeCafeLogo: React.FC<LogoProps> = ({ 
  className = '', 
  size = 'md',
  variant = 'svg',
  inverted = false
}) => {
  const sizeClasses = {
    sm: 'h-7 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-12 w-auto',
    xl: 'h-16 w-auto'
  };

  if (variant === 'image') {
    return (
      <img 
        src={logoImg} 
        alt="Life Café Logo" 
        className={`${sizeClasses[size]} object-contain ${inverted ? 'invert brightness-200' : ''} ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  // Vector SVG representation of the official LiFE CAFÉ logo mark
  const fillColor = inverted ? '#FFFFFF' : '#000000';

  return (
    <svg 
      viewBox="0 0 320 360" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${sizeClasses[size]} ${className}`}
      aria-label="Life Café Logo"
    >
      {/* L: Left tall bar and bottom bar */}
      <rect x="20" y="20" width="28" height="230" fill={fillColor} />
      <rect x="20" y="222" width="230" height="28" fill={fillColor} />

      {/* i: Vertical bar and square dot */}
      <rect x="88" y="70" width="28" height="210" fill={fillColor} />
      <rect x="88" y="20" width="28" height="28" fill={fillColor} />

      {/* F: Top horizontal, vertical stem, middle bar */}
      <rect x="146" y="100" width="110" height="24" fill={fillColor} />
      <rect x="146" y="100" width="28" height="180" fill={fillColor} />
      <rect x="200" y="156" width="76" height="24" fill={fillColor} />

      {/* E: Bottom extending bar */}
      <rect x="200" y="270" width="105" height="24" fill={fillColor} />

      {/* CAFÉ text below E */}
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

export default LifeCafeLogo;
