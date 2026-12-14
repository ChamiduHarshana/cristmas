import React from 'react';
import type { SceneType } from '../types/surprise';

export const ScenePreviewIllustration: React.FC<{ sceneType: SceneType }> = ({
  sceneType,
}) => {
  if (sceneType === 'tree') {
    return (
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-12 h-12 shrink-0"
        aria-hidden="true"
      >
        <path
          d="M40 10L43 17H50L44.5 21.5L46.5 28L40 24L33.5 28L35.5 21.5L30 17H37L40 10Z"
          fill="#D4AF37"
        />
        <path d="M40 22L54 41H26L40 22Z" fill="#135A40" stroke="#D4AF37" strokeWidth="1.2" />
        <path d="M40 34L59 55H21L40 34Z" fill="#0F4A34" stroke="#D4AF37" strokeWidth="1.2" />
        <path d="M40 46L63 66H17L40 46Z" fill="#0B3B29" stroke="#D4AF37" strokeWidth="1.2" />
        <rect x="36" y="66" width="8" height="7" rx="1" fill="#5A3825" />
        <circle cx="35" cy="40" r="2.2" fill="#B01B2E" />
        <circle cx="46" cy="49" r="2.2" fill="#D4AF37" />
        <circle cx="32" cy="59" r="2.2" fill="#D4AF37" />
        <circle cx="49" cy="60" r="2.2" fill="#B01B2E" />
      </svg>
    );
  }

  if (sceneType === 'gift') {
    return (
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-12 h-12 shrink-0"
        aria-hidden="true"
      >
        <rect
          x="18"
          y="33"
          width="44"
          height="34"
          rx="3"
          fill="#8F1626"
          stroke="#D4AF37"
          strokeWidth="1.3"
        />
        <rect
          x="15"
          y="25"
          width="50"
          height="10"
          rx="2"
          fill="#A81C2E"
          stroke="#D4AF37"
          strokeWidth="1.3"
        />
        <rect x="36" y="25" width="8" height="42" fill="#D4AF37" />
        <path
          d="M40 25C33 17 24 19 26 25H40ZM40 25C47 17 56 19 54 25H40Z"
          stroke="#D4AF37"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="18" r="3" fill="#D4AF37" />
        <circle cx="65" cy="20" r="3.5" fill="#166E50" stroke="#D4AF37" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-12 h-12 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="40"
        cy="36"
        r="24"
        fill="#0A281E"
        stroke="#D4AF37"
        strokeWidth="1.5"
      />
      <path d="M22 46C28 42 52 42 58 46C55 54 48 59 40 59C32 59 25 54 22 46Z" fill="#F6F1E7" />
      <rect x="29" y="36" width="14" height="10" fill="#8F1626" />
      <path d="M27 36L36 28L45 36H27Z" fill="#F6F1E7" />
      <rect x="34" y="39" width="4" height="4" fill="#FFD166" />
      <path d="M51 33L57 45H45L51 33Z" fill="#135A40" />
      <path
        d="M23 58H57L60 68H20L23 58Z"
        fill="#2C1810"
        stroke="#D4AF37"
        strokeWidth="1.3"
      />
      <circle cx="31" cy="23" r="1.5" fill="#F6F1E7" />
      <circle cx="48" cy="21" r="1.5" fill="#D4AF37" />
      <circle cx="53" cy="28" r="1.2" fill="#F6F1E7" />
    </svg>
  );
};
