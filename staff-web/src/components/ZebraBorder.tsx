import React from 'react';

export const ZebraHeaderBorder: React.FC<{
  height?: string;
  className?: string;
}> = ({ height = '12px', className = '' }) => (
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
          id="adminZebraPattern"
          width="48"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <rect width="48" height="24" fill="#000000" />
          <polygon points="0,0 12,0 24,24 12,24" fill="#FFFFFF" />
          <polygon points="24,0 36,0 48,24 36,24" fill="#FFFFFF" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#adminZebraPattern)" />
    </svg>
  </div>
);
