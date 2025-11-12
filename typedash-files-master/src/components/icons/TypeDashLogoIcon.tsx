
import type { SVGProps } from 'react';
import React from 'react';

const TypeDashLogoIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => {
  const primaryColor = 'hsl(var(--primary))'; // Blue
  const accentColor = 'hsl(var(--accent))';   // Orange

  return (
    <svg
      viewBox="0 0 90 90" // Adjusted viewBox for the new, simpler logo
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="TypeDash Logo"
      {...props}
    >
      {/* T Shape */}
      <rect x="0" y="15" width="50" height="18" rx="4" fill={primaryColor} /> {/* Top bar */}
      <rect x="17" y="15" width="18" height="60" rx="4" fill={primaryColor} /> {/* Vertical stem */}

      {/* D Shape - more rounded */}
      <path
        d="M 42 15 L 42 75 C 77 75 87 55 87 45 C 87 35 77 15 42 15 Z" // Adjusted coordinates for new viewBox
        fill={accentColor}
      />
    </svg>
  );
};

export default TypeDashLogoIcon;
