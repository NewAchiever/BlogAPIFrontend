import React from 'react';
import { Link } from 'react-router-dom';

export function MindLeafLogo({ showTagline = true, className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-3.5 group select-none ${className}`}
    >
      {/* Custom Book + Leaf/Nib SVG Icon */}
      <svg
        className="w-12 h-11 shrink-0 transition-transform duration-200 group-hover:scale-105"
        viewBox="0 0 64 56"
        fill="none"
        xmlns="http://w3.org"
      >
        {/* Outer Left Cover */}
        <path
          d="M6 12C6 10.8954 6.89543 10 8 10H11V43L32 49L53 43V10H56C57.1046 10 58 10.8954 58 12V45.5C58 46.4 57.4 47.2 56.5 47.4L32 54L7.5 47.4C6.6 47.2 6 46.4 6 45.5V12Z"
          fill="#065F46"
        />
        {/* Inner Left Page */}
        <path
          d="M12 7C12 5.89543 12.8954 5 14 5C21 5 27.5 7.5 32 11.5V47C27 43.5 20.5 41 14 41C12.8954 41 12 40.1046 12 39V7Z"
          fill="#ECFDF5"
          stroke="#065F46"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Right Page Shaped as Leaf */}
        <path
          d="M32 14C36 8 44 5 52 5C52 17 48 29 36 37C34.5 38 33.2 38.6 32 39V14Z"
          fill="#065F46"
        />
        {/* Fountain Pen Nib Cutout Inside Leaf */}
        <path
          d="M32 39L37 25L43 21L41 28L32 39Z"
          fill="#FFFFFF"
        />
        <circle cx="38.5" cy="26.5" r="1.4" fill="#065F46" />
      </svg>

      {/* Wordmark + Optional Tagline */}
      <div className="flex flex-col">
        <div className="text-3xl leading-none tracking-tight">
          <span className="font-sans font-bold text-slate-900">Mind</span>
          <span className="font-serif italic font-medium text-emerald-800 ml-0.5">
            Leaf
          </span>
        </div>

        {showTagline && (
          <span className="text-[11px] font-medium text-slate-500 tracking-wide mt-1">
            Reading &amp; Writing Blog
          </span>
        )}
      </div>
    </Link>
  );
}
