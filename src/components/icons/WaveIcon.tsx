
import type { SVGProps } from 'react';
import React from 'react';

const WaveIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M2 12c.5.5 1.5 1 3 0" />
    <path d="M5 12c.5-.5 1.5-1 3 0" />
    <path d="M8 12c.5.5 1.5 1 3 0" />
    <path d="M11 12c.5-.5 1.5-1 3 0" />
    <path d="M14 12c.5.5 1.5 1 3 0" />
    <path d="M17 12c.5-.5 1.5-1 3 0" />
    <path d="M20 12c.5.5 1.5 1 3 0" />
  </svg>
);

export default WaveIcon;
