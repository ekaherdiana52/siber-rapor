import React, { useState } from 'react';

interface SchoolLogoProps {
  className?: string;
  variant?: 'color' | 'monochrome' | 'light';
  src?: string;
}

const DEFAULT_LOGO_URL =
  'https://gjcgqphszpdgbouhguht.supabase.co/storage/v1/object/public/school-assets/Logo%20BIC.png';

export function SchoolLogo({
  className = 'w-10 h-10',
  variant = 'color',
  src = DEFAULT_LOGO_URL,
}: SchoolLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt="Lambang SMK Bhakti Insan Cendekia"
        onError={() => setImgError(true)}
        className={`${className} object-contain rounded-md ${
          variant === 'monochrome' ? 'grayscale contrast-125' : ''
        }`}
      />
    );
  }

  // Fallback SVG bawaan jika gambar gagal dimuat
  const shieldFill = variant === 'light' ? '#FFFFFF' : '#0F2D54';
  const shieldStroke = variant === 'light' ? '#38BDF8' : '#0284C7';
  const innerStroke = variant === 'light' ? '#0F2D54' : '#FFFFFF';
  const accentFill = variant === 'monochrome' ? '#0F2D54' : '#38BDF8';
  const bookFill = variant === 'light' ? '#0F2D54' : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lambang SMK Bhakti Insan Cendekia"
    >
      <path
        d="M32 4L56 12.5V30.5C56 44.8 45.8 55.9 32 60C18.2 55.9 8 44.8 8 30.5V12.5L32 4Z"
        fill={shieldFill}
        stroke={shieldStroke}
        strokeWidth="2.5"
      />
      <path
        d="M32 9L51 15.8V30.2C51 41.8 42.8 50.9 32 54.5C21.2 50.9 13 41.8 13 30.2V15.8L32 9Z"
        stroke={innerStroke}
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <path
        d="M19 36.5C19 35.4 19.9 34.5 21 34.5H30.5C31.3 34.5 32 35.2 32 36V44.5C30.3 43.4 28.1 42.8 25.5 42.8H21C19.9 42.8 19 41.9 19 40.8V36.5Z"
        fill={bookFill}
        fillOpacity="0.92"
      />
      <path
        d="M45 36.5C45 35.4 44.1 34.5 43 34.5H33.5C32.7 34.5 32 35.2 32 36V44.5C33.7 43.4 35.9 42.8 38.5 42.8H43C44.1 42.8 45 41.9 45 40.8V36.5Z"
        fill={bookFill}
        fillOpacity="0.92"
      />
      <path
        d="M22 29L29 22.5L34 26.5L42 18"
        stroke={accentFill}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M37 18H42V23"
        stroke={accentFill}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="16" r="2.2" fill={accentFill} />
    </svg>
  );
}
