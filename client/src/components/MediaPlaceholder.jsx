import React, { useState } from 'react';
import {
  Gem,
  Gift,
  Heart,
  Sparkles,
  Box,
  Mail,
  Star,
  Image as ImageIcon,
} from 'lucide-react';

const ICON_MAP = {
  gem: Gem,
  gift: Gift,
  heart: Heart,
  sparkles: Sparkles,
  box: Box,
  card: Mail,
  star: Star,
  image: ImageIcon,
};

/**
 * Renders an actual product/owner photo when provided, or an elegant branded
 * placeholder slot so unrelated stock imagery is never misrepresented as real products.
 */
export default function MediaPlaceholder({
  src,
  alt = 'Hampers & Hugs item',
  label,
  sublabel = 'Owner photo slot',
  icon = 'gift',
  aspectClass = 'aspect-[4/5]',
  className = '',
  imgClassName = '',
  tone = 'blush',
  compact = false,
}) {
  const [imgError, setImgError] = useState(false);
  const Icon = ICON_MAP[icon] || Gift;

  const hasValidImage = Boolean(src) && !imgError;

  if (hasValidImage) {
    return (
      <div className={`relative overflow-hidden bg-blush-50 ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover object-center transition-transform duration-700 ${imgClassName}`}
        />
      </div>
    );
  }

  const toneClasses = {
    blush: 'from-[#FAF0ED] via-[#FDF8F7] to-[#F5ECDA] text-burgundy-800',
    cream: 'from-[#FAF6EE] via-[#FFFDF9] to-[#F5DDD7] text-burgundy-800',
    burgundy: 'from-[#5B1A28] via-[#480E1B] to-[#6B2130] text-softgold-200',
    gold: 'from-[#FBF7EF] via-[#F5ECDA] to-[#FAF0ED] text-softgold-700',
  };

  const borderTone =
    tone === 'burgundy' ? 'border-softgold-300/30' : 'border-softgold-300/40';

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center text-center bg-gradient-to-br ${
        toneClasses[tone] || toneClasses.blush
      } ${aspectClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      {/* Subtle architectural inner frame */}
      <div
        className={`absolute inset-2.5 sm:inset-3 border ${borderTone} rounded-xl pointer-events-none`}
      />

      {/* Soft ambient radial highlight */}
      <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-white/40 blur-2xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-28 h-28 rounded-full bg-softgold-200/25 blur-2xl pointer-events-none" />

      <div className="relative z-10 px-4 flex flex-col items-center">
        <div
          className={`${
            compact ? 'w-9 h-9 mb-2' : 'w-12 h-12 sm:w-14 sm:h-14 mb-3'
          } rounded-full flex items-center justify-center border ${
            tone === 'burgundy'
              ? 'border-softgold-200/40 bg-white/10 text-softgold-200'
              : 'border-softgold-400/35 bg-white/75 text-burgundy-800 shadow-sm'
          }`}
        >
          <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5 sm:w-6 sm:h-6'} strokeWidth={1.5} />
        </div>

        {label && (
          <p
            className={`font-serif ${
              compact ? 'text-xs' : 'text-sm sm:text-base'
            } font-medium leading-snug max-w-[180px] ${
              tone === 'burgundy' ? 'text-cream-100' : 'text-burgundy-900'
            }`}
          >
            {label}
          </p>
        )}

        {sublabel && !compact && (
          <span
            className={`mt-1.5 text-[10px] tracking-[0.18em] uppercase font-medium ${
              tone === 'burgundy' ? 'text-softgold-200/80' : 'text-softgold-700'
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

