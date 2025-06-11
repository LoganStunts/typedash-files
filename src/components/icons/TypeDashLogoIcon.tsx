
import type { SVGProps } from 'react';
import React from 'react';

const TypeDashLogoIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => {
  // Using CSS variables for colors to respect theme changes if SVG is inlined
  // or if styles are applied via CSS.
  const primaryColor = 'hsl(var(--primary))';
  const accentColor = 'hsl(var(--accent))';
  const cardColor = 'hsl(var(--card))';
  const borderColor = 'hsl(var(--border))';

  return (
    <svg
      viewBox="0 0 170 100" // Adjusted for a reasonable aspect ratio
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="TypeDash Logo"
      {...props}
    >
      {/* Orange D shape - simplified curve on the right, straight on the left */}
      <path
        d="M80 5 C125 5 145 25 145 50 C145 75 125 95 80 95 L80 5 Z"
        fill={accentColor}
      />
      
      {/* Blue T shape - simplified */}
      {/* Dots/dashes for "speed" effect - as rounded rectangles */}
      <rect x="25" y="22" width="12" height="7" rx="3.5" fill={primaryColor} />
      <rect x="42" y="22" width="12" height="7" rx="3.5" fill={primaryColor} />
      <rect x="33" y="10" width="7" height="12" rx="3.5" fill={primaryColor} />
      
      {/* T - Vertical Bar */}
      <rect x="60" y="5" width="20" height="90" rx="6" fill={primaryColor} />
      {/* T - Horizontal Bar */}
      <rect x="30" y="5" width="70" height="20" rx="6" fill={primaryColor} />

      {/* Keycap - simplified 2D representation */}
      {/* Nudge keycap slightly to the right to better overlay on D */}
      <g transform="translate(10, 0)"> 
        <rect
          x="105" // Positioned over the D
          y="32.5"  // Vertically centered on D
          width="50"
          height="35"
          rx="7"
          fill={cardColor}
          stroke={borderColor}
          strokeWidth="1.5"
        />
        <text
          x="130" // Centered horizontally on keycap
          y="56"  // Adjusted for text baseline
          fontFamily="Inter, sans-serif"
          fontSize="18"
          fontWeight="bold"
          fill={primaryColor}
          textAnchor="middle"
        >
          T
        </text>
      </g>
    </svg>
  );
};

export default TypeDashLogoIcon;
