import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowUpRight } from 'lucide-react';
import { formatPrice, calculateDiscountPercent } from '../utils/currency';
import { useCart } from '../context/CartContext';
import MediaPlaceholder from './MediaPlaceholder';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  const isPlaceholder = Boolean(product.isPlaceholderPrice || !product.price || Number(product.price) === 0);
  const realImage = product.images && product.images.length > 0 ? product.images[0] : null;
  const discount = !isPlaceholder
    ? calculateDiscountPercent(product.price, product.originalPrice)
    : 0;

  const iconForCategory = () => {
    if (product.icon) return product.icon;
    const cat = `${product.group || ''} ${product.category || ''}`.toLowerCase();
    if (cat.includes('heart') || cat.includes('anniversary') || cat.includes('couple')) return 'heart';
    if (cat.includes('pendant') || cat.includes('jewellery') || cat.includes('ring') || cat.includes('bracelet')) return 'gem';
    if (cat.includes('card') || cat.includes('note')) return 'card';
    if (cat.includes('box')) return 'box';
    if (cat.includes('star') || cat.includes('earring')) return 'sparkles';
    return 'gift';
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({
      itemType: product.isReadyMadeHamper ? 'ready_made' : 'ready_made',
      productId: product._id,
      name: product.name,
      price: Number(product.price) || 0,
      isPlaceholderPrice: isPlaceholder,
      image: realImage || '',
      quantity: 1,
    });
  };

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-softgold-300/35 hover:border-burgundy-300 overflow-hidden shadow-card hover:shadow-soft transition-all duration-300">
      {/* Image / Branded Photo Slot */}
      <Link
        to={`/product/${product.slug || product._id}`}
        className="relative block overflow-hidden"
      >
        <MediaPlaceholder
          src={realImage}
          alt={product.name}
          label={product.name}
          sublabel="Owner photo slot"
          icon={iconForCategory()}
          tone={product.tone || 'blush'}
          aspectClass="aspect-[4/5]"
          imgClassName="group-hover:scale-105"
        />

        {/* Minimal Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start z-10">
          {product.badge && (
            <span className="px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] uppercase rounded-full bg-white/95 text-burgundy-900 border border-softgold-300/50 backdrop-blur-sm">
              {product.badge}
            </span>
          )}
        </div>

        {discount > 0 && (
          <span className="absolute top-3 right-3 z-10 px-2.5 py-1 text-[10px] font-semibold rounded-full bg-burgundy-900 text-white">
            Save {discount}%
          </span>
        )}

        {/* Hover Pill */}
        <div className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-10">
          <span className="px-4 py-1.5 rounded-full bg-burgundy-900/95 text-white text-[11px] font-medium tracking-wide flex items-center gap-1 shadow-md whitespace-nowrap">
            <span>View Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </Link>

      {/* Details */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] font-medium text-softgold-700 uppercase tracking-[0.16em] truncate">
            {product.category}
          </span>
          {product.isDemo && (
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-softgold-100 text-softgold-700 shrink-0">
              Editable
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug || product._id}`}>
          <h3 className="font-serif text-base sm:text-lg font-semibold text-burgundy-950 group-hover:text-burgundy-700 transition-colors line-clamp-1 mb-1.5">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed mb-4 flex-grow">
          {product.description}
        </p>

        {/* Price & Action */}
        <div className="pt-3 border-t border-softgold-300/25 flex items-center justify-between gap-2 mt-auto">
          <div>
            {isPlaceholder ? (
              <>
                <span className="font-serif text-base font-semibold text-burgundy-900">
                  Price TBA
                </span>
                <span className="text-[10px] text-stone-400 block leading-tight">
                  Editable placeholder
                </span>
              </>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-lg font-semibold text-burgundy-950">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-stone-400 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-stone-400 block leading-tight">
                  Inclusive of taxes
                </span>
              </>
            )}
          </div>

          <button
            onClick={handleQuickAdd}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blush-100 hover:bg-burgundy-900 text-burgundy-900 hover:text-white border border-softgold-300/40 transition-colors shrink-0"
            title={isPlaceholder ? 'Add placeholder item to bag' : 'Add to bag'}
            aria-label={`Add ${product.name} to bag`}
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
