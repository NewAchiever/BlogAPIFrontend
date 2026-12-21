import React from 'react';

type MindLeafBadgeProps = {
  size?: "sm" | "md" | "lg";
};

export function MindLeafBadge({ size = 'md' }: MindLeafBadgeProps) {
  const dimensions = {
    sm: 'w-10 h-10 p-1.5 rounded-xl',
    md: 'w-16 h-16 p-2.5 rounded-2xl',
    lg: 'w-24 h-24 p-3.5 rounded-3xl',
  };  

  return (
    <div
      className={`inline-flex items-center justify-center bg-emerald-50/80 border-2 border-emerald-800 shadow-xs select-none ${dimensions[size]}`}
      aria-label="MindLeaf Monogram"
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://w3.org"
      >
        {/* Left Book Page forming the 'M' */}
        <path
          d="M10 14C10 12.8954 10.8954 12 12 12C19 12 25.5 14.5 30 18.5V48C25.5 44.5 19 42 12 42C10.8954 42 10 41.1046 10 40V14Z"
          fill="#FFFFFF"
          stroke="#065F46"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Outer Left Spine Accent */}
        <path
          d="M6 17V44.5L30 51"
          stroke="#065F46"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Right Leaf Forming Upper 'M' */}
        <path
          d="M30 20C34 14 42 11 50 11C50 22 46 33 34 40C32.5 40.8 31.2 41.4 30 41.8V20Z"
          fill="#065F46"
        />
        {/* Pen Nib Cutout */}
        <path d="M30 41.8L35 28L41 24L39 31L30 41.8Z" fill="#ECFDF5" />

        {/* Serif 'L' Tucked Bottom Right */}
        <text
          x="37"
          y="53"
          fill="#0F172A"
          fontFamily="Georgia, serif"
          fontWeight="bold"
          fontSize="21"
        >
          L
        </text>
      </svg>
    </div>
  );
}
