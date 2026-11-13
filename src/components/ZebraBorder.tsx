import React from 'react';

interface ZebraBorderProps {
  height?: number | string;
  className?: string;
  variant?: 'chevron' | 'stripes' | 'blocks';
}

/**
 * Signature Black & White Zebra Border Component
 * Recreates the iconic geometric black-and-white zebra / zip stripe framing 
 * from the official Life Café menus and table standees.
 */
export const ZebraHeaderBorder: React.FC<ZebraBorderProps> = ({ 
  height = '16px', 
  className = '',
  variant = 'chevron'
}) => {
  if (variant === 'chevron') {
    return (
      <div 
        className={`w-full overflow-hidden select-none ${className}`} 
        style={{ height }}
        aria-hidden="true"
      >
        <svg 
          className="w-full h-full block" 
          preserveAspectRatio="none" 
          viewBox="0 0 1200 24" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern 
              id="zebraChevronPattern" 
              width="48" 
              height="24" 
              patternUnits="userSpaceOnUse"
            >
              {/* Black background */}
              <rect width="48" height="24" fill="#000000" />
              {/* White chevron triangles */}
              <polygon points="0,0 12,0 24,24 12,24" fill="#FFFFFF" />
              <polygon points="24,0 36,0 48,24 36,24" fill="#FFFFFF" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#zebraChevronPattern)" />
        </svg>
      </div>
    );
  }

  return (
    <div 
      className={`w-full overflow-hidden select-none bg-black ${className}`} 
      style={{ height }}
      aria-hidden="true"
    >
      <div 
        className="w-full h-full"
        style={{
          backgroundImage: `repeating-linear-gradient(
            -45deg,
            #000000 0px,
            #000000 12px,
            #ffffff 12px,
            #ffffff 24px
          )`
        }}
      />
    </div>
  );
};

export const ZebraPageFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  return (
    <div className={`relative min-h-screen bg-black text-white p-2 sm:p-4 md:p-6 ${className}`}>
      {/* 4-Sided Zebra Stripe Border Frame around the content container */}
      <div className="relative rounded-2xl bg-zinc-950 border-2 border-white/20 overflow-hidden shadow-2xl">
        {/* Top Zebra Stripe */}
        <ZebraHeaderBorder height="20px" />

        <div className="relative px-3 sm:px-6 lg:px-8 py-6">
          {children}
        </div>

        {/* Bottom Zebra Stripe */}
        <ZebraHeaderBorder height="20px" />
      </div>
    </div>
  );
};

export const ZebraDivider: React.FC<{ label?: string }> = ({ label }) => {
  return (
    <div className="my-8 relative flex items-center justify-center">
      <div className="absolute inset-0 flex items-center">
        <ZebraHeaderBorder height="10px" />
      </div>
      {label && (
        <span className="relative z-10 bg-black text-white px-5 py-1.5 text-xs font-extrabold uppercase tracking-widest border border-white/40 rounded-full shadow-xl">
          {label}
        </span>
      )}
    </div>
  );
};

