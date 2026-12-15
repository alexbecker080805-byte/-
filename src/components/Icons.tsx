import React from 'react';
import type { TowerTypeId } from '../game/types';

export const BastionCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M32 4L54 13V31C54 45.5 44.5 55.8 32 60C19.5 55.8 10 45.5 10 31V13L32 4Z"
      fill="#1f2429"
      stroke="#d4a756"
      strokeWidth="2.5"
    />
    <path
      d="M21 22H26V26H29V22H35V26H38V22H43V32L39 36V47H25V36L21 32V22Z"
      fill="#2d343b"
      stroke="#e6c47e"
      strokeWidth="1.8"
    />
    <path d="M29 47V37C29 35.3 30.3 34 32 34C33.7 34 35 35.3 35 37V47H29Z" fill="#d4a756" />
    <path d="M32 10L35 16H29L32 10Z" fill="#d4a756" />
  </svg>
);

export const HeartShieldIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 21s-7-4.5-7-10.2C5 7.6 7.4 5.5 9.8 5.5c1.3 0 2.2.7 2.2.7s.9-.7 2.2-.7c2.4 0 4.8 2.1 4.8 5.3C19 16.5 12 21 12 21z"
      fill="#dc4c4c"
      stroke="#111417"
      strokeWidth="1.8"
    />
    <path d="M8.5 9.2c.4-.8 1.2-1.2 2-1.2" stroke="#fca5a5" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" fill="#d99f38" stroke="#111417" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="5.5" fill="#f3c563" stroke="#996819" strokeWidth="1.2" />
    <path d="M12 8.5V15.5M9.5 11H14.5" stroke="#7c510c" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const TowerIconSvg: React.FC<{ typeId: TowerTypeId; className?: string }> = ({
  typeId,
  className = 'w-7 h-7',
}) => {
  switch (typeId) {
    case 'crossbow':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 12C5 7.5 12 5 19 12" stroke="#d99b43" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5 12H19" stroke="#9ca3af" strokeWidth="1.3" />
          <path d="M12 5V19" stroke="#e5e7eb" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 4L9.5 8H14.5L12 4Z" fill="#d99b43" />
        </svg>
      );
    case 'mortar':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 17L13 7L17 10L10 20H6V17Z" fill="#8b949e" stroke="#111417" strokeWidth="1.5" />
          <circle cx="17.5" cy="6.5" r="2.5" fill="#d95b38" />
          <rect x="4" y="18" width="12" height="3" rx="1" fill="#c97340" />
        </svg>
      );
    case 'frost':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3L17 11L12 20L7 11L12 3Z" fill="#5ec8ff" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M12 5V18" stroke="#e0f2fe" strokeWidth="1.4" />
        </svg>
      );
    case 'tesla':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M13 3L7 13H12L11 21L17 11H12L13 3Z" fill="#56c2a8" stroke="#0f172a" strokeWidth="1.4" />
        </svg>
      );
    case 'rail':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill="#e0b94b" stroke="#111417" strokeWidth="1.5" />
          <path d="M12 2V6M12 18V22M2 12H6M18 12H22" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
