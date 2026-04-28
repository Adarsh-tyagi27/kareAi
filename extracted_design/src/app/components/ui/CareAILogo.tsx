import React from "react";

export function CareAILogo({ className = "", size = 40 }: { className?: string; size?: number }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="blueGrad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="glowGrad" x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#93C5FD" />
          <stop offset="1" stopColor="#3B82F6" stopOpacity="0" />
        </linearGradient>
        <filter id="shadow" x="-10" y="-10" width="120" height="120" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#3B82F6" floodOpacity="0.3"/>
        </filter>
      </defs>
      <rect width="100" height="100" rx="28" fill="url(#blueGrad)" filter="url(#shadow)" />
      
      {/* Medical Cross core */}
      <path 
        d="M65 42H58V35C58 31.134 54.866 28 51 28H49C45.134 28 42 31.134 42 35V42H35C31.134 42 28 45.134 28 49V51C28 54.866 31.134 58 35 58H42V65C42 68.866 45.134 72 49 72H51C54.866 72 58 68.866 58 65V58H65C68.866 58 72 54.866 72 51V49C72 45.134 68.866 42 65 42Z" 
        fill="white" 
        fillOpacity="0.95" 
      />

      {/* AI node inner graphic */}
      <circle cx="50" cy="50" r="4" fill="#1D4ED8" />
      <path d="M50 46V36 M50 54V64 M46 50H36 M54 50H64" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="50" cy="35" r="2" fill="#1D4ED8" />
      <circle cx="50" cy="65" r="2" fill="#1D4ED8" />
      <circle cx="35" cy="50" r="2" fill="#1D4ED8" />
      <circle cx="65" cy="50" r="2" fill="#1D4ED8" />
      
      <circle cx="50" cy="50" r="14" stroke="#3B82F6" strokeWidth="2" strokeOpacity="0.2" />
    </svg>
  );
}
