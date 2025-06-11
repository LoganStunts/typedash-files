
import type { SVGProps } from 'react';
import React from 'react';

const TypeDashLogoIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => {
  const primaryColor = 'hsl(var(--primary))'; // Blue
  const accentColor = 'hsl(var(--accent))';   // Orange
  const cardColor = 'hsl(var(--card))';
  const borderColor = 'hsl(var(--border))';

  return (
    <svg
      viewBox="0 0 130 90" // Adjusted viewBox for better proportions
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="TypeDash Logo"
      {...props}
    >
      {/* Motion lines for T - simplified */}
      <rect x="8" y="34" width="12" height="5" rx="2.5" fill={primaryColor} />
      <rect x="23" y="34" width="12" height="5" rx="2.5" fill={primaryColor} />
      
      {/* T Shape */}
      <rect x="38" y="15" width="50" height="18" rx="4" fill={primaryColor} /> {/* Top bar */}
      <rect x="55" y="15" width="18" height="60" rx="4" fill={primaryColor} /> {/* Vertical stem */}

      {/* D Shape - more rounded */}
      {/* Using a path for D: M startX startY L startX endY Q controlX1 controlY1, endX1 endY1 Q controlX2 controlY2, endX2 endY2 Z */}
      <path
        d="M 80 15 L 80 75 C 115 75 125 55 125 45 C 125 35 115 15 80 15 Z"
        fill={accentColor}
      />
      
      {/* Keycap - overlapping D slightly, more centered on D's curve */}
      <g>
        <rect
          x="100" // Adjusted for better overlap
          y="30"  // Vertically centered on D's height
          width="28" // Made slightly smaller
          height="30"
          rx="5"
          fill={cardColor}
          stroke={borderColor}
          strokeWidth="1.5"
        />
        <text
          x="114" // Centered horizontally on new keycap width
          y="45"  // Centered vertically
          fontFamily="Inter, sans-serif"
          fontSize="14" // Slightly smaller text
          fontWeight="bold"
          fill={primaryColor} 
          textAnchor="middle"
          dominantBaseline="middle"
        >
          T
        </text>
      </g>
    </svg>
  );
};

export default TypeDashLogoIcon;
