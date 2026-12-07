import React from 'react';

interface DulcineaLogoProps {
  size?: number | string;
  className?: string;
  title?: string;
}

/**
 * Logotipo oficial de Dulcinea: Símbolo del Molino de Viento artesanal.
 * Mantiene la precisión vectorial, gradientes terracota y aspas doradas.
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
          <stop offset="0%" stopColor="#821B18" />
          <stop offset="100%" stopColor="#590907" />
        </linearGradient>
        <linearGradient id="dulcineaGoldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E8D2B5" />
          <stop offset="100%" stopColor="#CFAF86" />
        </linearGradient>
        <g id="dulcineaBladeGroup">
          <rect x="98" y="34" width="4" height="66" rx="2" fill="url(#dulcineaGoldGrad)" />
          <rect x="102" y="38" width="17" height="42" rx="3" fill="#F2E2CC" />
        </g>
      </defs>

      {/* Escudo redondeado con gradiente terracota */}
      <rect width="200" height="200" rx="46" fill="url(#dulcineaBgGrad)" />

      {/* Base del molino */}
      <path d="M76 172L87 114H113L124 172Z" fill="url(#dulcineaGoldGrad)" />

      {/* Cúpula del obrador */}
      <path d="M81 115Q84 96 100 86Q116 96 119 115Z" fill="#241412" />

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
      <circle cx="100" cy="100" r="7" fill="#241412" />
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
  theme = 'light',
  className = '',
  currencyCode,
}) => {
  const isDark = theme === 'dark';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <DulcineaLogoIcon size={iconSize} className="rounded-xl shadow-xs" />
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-serif font-bold text-lg tracking-tight leading-none truncate ${
              isDark ? 'text-white' : 'text-[#241412]'
            }`}
          >
            Dulcinea
          </span>
          {currencyCode && (
            <span
              className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-full ${
                isDark
                  ? 'bg-[#4A4C41] text-[#E8D2B5] border border-[#E8D2B5]/20'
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
              isDark ? 'text-[#E8D2B5]' : 'text-[#590907]'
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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='20' fill='%23E8D2B5'/%3E%3Ccircle cx='60' cy='60' r='28' fill='%23A5A798' opacity='0.35'/%3E%3Cpath d='M38 72 C38 56 82 56 82 72 Z' fill='%23590907'/%3E%3Crect x='34' y='72' width='52' height='10' rx='5' fill='%237A542E'/%3E%3Ccircle cx='60' cy='46' r='6' fill='%23CFAF86'/%3E%3C/svg%3E";

export default DulcineaLogoIcon;
