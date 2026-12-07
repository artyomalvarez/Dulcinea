import React from 'react';

interface DulcineaLogoProps {
  size?: number | string;
  className?: string;
  title?: string;
}

/**
 * Logotipo oficial de Dulcinea: Símbolo del Molino de Viento artesanal.
 * Estética oscura: escudo Deep Burgundy (#590907) sobre negro con borde Muted Sage Grey (#A5A798)
 * y aspas en Warm Cream Beige (#E8D2B5).
 */
export const DulcineaLogoIcon: React.FC<DulcineaLogoProps> = ({
  size = 40,
  className = '',
  title = 'Dulcinea Taller de Masas & Obrador',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id="dulcineaBgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6E0E0B" />
          <stop offset="55%" stopColor="#590907" />
          <stop offset="100%" stopColor="#1E0505" />
        </linearGradient>
        <linearGradient id="dulcineaCreamGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F4EDE3" />
          <stop offset="55%" stopColor="#E8D2B5" />
          <stop offset="100%" stopColor="#C8AA82" />
        </linearGradient>
        <g id="dulcineaBladeGroup">
          <rect x="98" y="34" width="4" height="66" rx="2" fill="url(#dulcineaCreamGrad)" />
          <rect x="102" y="38" width="17" height="42" rx="3" fill="#E8D2B5" />
        </g>
      </defs>

      {/* Escudo redondeado Deep Burgundy con aro Muted Sage Grey */}
      <rect width="200" height="200" rx="46" fill="url(#dulcineaBgGrad)" />
      <rect
        x="4"
        y="4"
        width="192"
        height="192"
        rx="42"
        fill="none"
        stroke="#A5A798"
        strokeOpacity="0.45"
        strokeWidth="3"
      />

      {/* Base del molino */}
      <path d="M76 172L87 114H113L124 172Z" fill="url(#dulcineaCreamGrad)" />

      {/* Cúpula del obrador */}
      <path d="M81 115Q84 96 100 86Q116 96 119 115Z" fill="#0B0B0D" />

      {/* Aspas en rotación a 45, 135, 225 y 315 grados */}
      <g transform="rotate(45 100 100)">
        <use href="#dulcineaBladeGroup" />
      </g>
      <g transform="rotate(135 100 100)">
        <use href="#dulcineaBladeGroup" />
      </g>
      <g transform="rotate(225 100 100)">
        <use href="#dulcineaBladeGroup" />
      </g>
      <g transform="rotate(315 100 100)">
        <use href="#dulcineaBladeGroup" />
      </g>

      {/* Eje central */}
      <circle cx="100" cy="100" r="7" fill="#0B0B0D" stroke="#E8D2B5" strokeWidth="2.5" />
    </svg>
  );
};

interface DulcineaBrandProps {
  iconSize?: number;
  showSubtitle?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
  currencyCode?: string;
}

/**
 * Brand Lockup oficial: Isotipo del Molino + "Dulcinea" + "TALLER DE MASAS & OBRADOR"
 */
export const DulcineaBrand: React.FC<DulcineaBrandProps> = ({
  iconSize = 36,
  showSubtitle = true,
  theme = 'dark',
  className = '',
  currencyCode,
}) => {
  const isDark = theme === 'dark';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <DulcineaLogoIcon size={iconSize} className="rounded-xl shadow-md" />
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-serif font-bold text-lg tracking-tight leading-none truncate ${
              isDark ? 'text-[#E8D2B5]' : 'text-[#241412]'
            }`}
          >
            Dulcinea
          </span>
          {currencyCode && (
            <span
              className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-full ${
                isDark
                  ? 'bg-[#1C1C20] text-[#E8D2B5] border border-[#A5A798]/30'
                  : 'bg-[#F0E2CE] text-[#7A542E] border border-[#E8D2B5]'
              }`}
            >
              {currencyCode}
            </span>
          )}
        </div>
        {showSubtitle && (
          <span
            className={`text-[9.5px] uppercase font-bold tracking-[0.16em] leading-tight mt-1 truncate ${
              isDark ? 'text-[#A5A798]' : 'text-[#590907]'
            }`}
          >
            Taller de Masas &amp; Obrador
          </span>
        )}
      </div>
    </div>
  );
};

export const PRODUCT_FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='20' fill='%231C1C20'/%3E%3Ccircle cx='60' cy='60' r='28' fill='%23590907' opacity='0.55'/%3E%3Cpath d='M38 72 C38 56 82 56 82 72 Z' fill='%23E8D2B5'/%3E%3Crect x='34' y='72' width='52' height='10' rx='5' fill='%23A5A798'/%3E%3Ccircle cx='60' cy='46' r='6' fill='%23E8D2B5'/%3E%3C/svg%3E";

export default DulcineaLogoIcon;
