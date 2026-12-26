import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  Truck,
  Sparkles,
  Plus,
  Minus,
  Box,
  Info,
  Gift,
} from 'lucide-react';
import { formatPrice, calculateDiscountPercent } from '../utils/currency';
import { useCart } from '../context/CartContext';
import MediaPlaceholder from '../components/MediaPlaceholder';
import { PLACEHOLDER_PRODUCTS } from '../data/catalog';
import { apiUrl } from '../utils/api';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState({});

  useEffect(() => {
    let active = true;
    const fetchProduct = async () => {
      setLoading(true);
      setActiveImageIndex(0);
      try {
        const res = await fetch(apiUrl(`/api/products/${slug}`));
        if (res.ok) {
          const data = await res.json();
          if (active && data.product) {
            setProduct(data.product);
            if (data.product.variants?.length > 0) {
              const init = {};
              data.product.variants.forEach((v) => {
                if (v.options?.length > 0) init[v.name] = v.options[0];
              });
              setSelectedVariants(init);
            }
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback cleanly to editable placeholder catalog
      }

      if (!active) return;
      const fallback = PLACEHOLDER_PRODUCTS.find(
        (p) => p.slug === slug || p._id === slug
      );
      setProduct(fallback || null);
      setLoading(false);
    };

    fetchProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="aspect-[4/5] bg-blush-100 rounded-3xl" />
          <div className="space-y-4">
            <div className="h-5 w-1/4 bg-blush-100 rounded" />
            <div className="h-10 w-3/4 bg-blush-100 rounded" />
            <div className="h-6 w-1/3 bg-blush-100 rounded" />
            <div className="h-24 bg-blush-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="font-serif text-2xl font-semibold text-burgundy-900 mb-2">
          Product Not Found
        </h2>
        <p className="text-xs text-stone-500 mb-6">
          This listing may have been updated or moved.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy-900 text-white text-xs font-medium hover:bg-burgundy-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shop All</span>
        </Link>
      </div>
    );
  }

  const isPlaceholder = Boolean(
    product.isPlaceholderPrice || !product.price || Number(product.price) === 0
  );
  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const activeImage = images[activeImageIndex] || null;
  const discount = !isPlaceholder
    ? calculateDiscountPercent(product.price, product.originalPrice)
    : 0;

  const handleAddToCart = () => {
    addToCart({
      itemType: 'ready_made',
      productId: product._id,
      name: product.name,
      price: Number(product.price) || 0,
      isPlaceholderPrice: isPlaceholder,
      image: images[0] || '',
      quantity,
      selectedVariants,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fadeIn">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-8">
        <Link to="/" className="hover:text-burgundy-900">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-burgundy-900">Shop All</Link>
        <span>/</span>
        <Link
          to={
            product.group === 'Jewellery'
              ? '/jewellery'
              : product.group === 'Gift Hampers'
              ? '/hampers'
              : '/shop'
          }
          className="hover:text-burgundy-900"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-burgundy-900 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Image / Photo Slot */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative rounded-3xl overflow-hidden border border-softgold-300/35 shadow-card bg-blush-50">
            <MediaPlaceholder
              src={activeImage}
              alt={product.name}
              label={product.name}
              sublabel="Owner product photo slot"
              icon={product.icon || 'gift'}
              tone={product.tone || 'blush'}
              aspectClass="aspect-[4/5]"
            />

            <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10">
              {product.badge && (
                <span className="px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] rounded-full bg-white/95 text-burgundy-900 border border-softgold-300/50">
                  {product.badge}
                </span>
              )}
              {product.isDemo && (
                <span className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider rounded-full bg-softgold-100 text-softgold-700 border border-softgold-300/60">
                  Editable Placeholder
                </span>
              )}
            </div>

            {discount > 0 && (
              <span className="absolute top-4 right-4 px-3 py-1 text-xs font-semibold rounded-full bg-burgundy-900 text-white">
                Save {discount}%
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    activeImageIndex === idx
                      ? 'border-burgundy-900 shadow-sm'
                      : 'border-blush-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Brand Assurances */}
          <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-cream-50 border border-softgold-300/30 text-center text-xs">
            <div className="space-y-1">
              <Box className="w-5 h-5 text-burgundy-800 mx-auto" strokeWidth={1.5} />
              <p className="font-medium text-stone-800">Gift Ready</p>
              <p className="text-[10px] text-stone-500">Protective packaging</p>
            </div>
            <div className="space-y-1 border-x border-softgold-300/30">
              <Sparkles className="w-5 h-5 text-softgold-600 mx-auto" strokeWidth={1.5} />
              <p className="font-medium text-stone-800">Gift Note</p>
              <p className="text-[10px] text-stone-500">Personalised message</p>
            </div>
            <div className="space-y-1">
              <Truck className="w-5 h-5 text-burgundy-800 mx-auto" strokeWidth={1.5} />
              <p className="font-medium text-stone-800">Pan-India</p>
              <p className="text-[10px] text-stone-500">Careful dispatch</p>
            </div>
          </div>
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <span className="text-[11px] font-medium text-softgold-700 tracking-[0.18em] uppercase">
              {product.group ? `${product.group} · ` : ''}
              {product.category}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950 mt-1.5">
              {product.name}
            </h1>
          </div>

          {/* Pricing Box */}
          <div className="p-5 rounded-2xl bg-white border border-softgold-300/35 shadow-card flex flex-wrap items-center justify-between gap-4">
            <div>
              {isPlaceholder ? (
                <>
                  <span className="font-serif text-2xl sm:text-3xl font-semibold text-burgundy-900">
                    Price TBA
                  </span>
                  <p className="text-xs text-stone-500 mt-1">
                    Editable placeholder — actual INR price to be updated in Admin Dashboard.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-baseline gap-3">
                    <span className="font-serif text-3xl font-semibold text-burgundy-950">
                      {formatPrice(product.price)}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-base text-stone-400 line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    Inclusive of taxes. Packaging &amp; delivery calculated at checkout.
                  </p>
                </>
              )}
            </div>

            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>In Stock ({product.stock})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-softgold-700 bg-softgold-50 px-3 py-1.5 rounded-full border border-softgold-300/50">
                <Info className="w-3.5 h-3.5" />
                <span>Stock to be updated</span>
              </span>
            )}
          </div>

          {/* Description */}
          <p className="text-sm text-stone-600 leading-relaxed">{product.description}</p>

          {/* Personalisation Honesty Notice */}
          <div className="p-4 rounded-2xl bg-blush-50/70 border border-softgold-300/30 text-xs text-stone-700 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-burgundy-800 shrink-0 mt-0.5" />
            <p>
              {product.personalisationNote
                ? product.personalisationNote
                : product.supportsPersonalisation
                ? 'Selected personalisation options may be available for this item. Please confirm during checkout or contact us.'
                : 'A personalised greeting card message can be added at checkout. Note: engraving or personalisation is not available on every jewellery item.'}
            </p>
          </div>

          {/* Variants */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3 pt-1">
              {product.variants.map((v) => (
                <div key={v.name} className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-700">
                    Select {v.name}:{' '}
                    <span className="text-burgundy-900">{selectedVariants[v.name]}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {v.options?.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setSelectedVariants({ ...selectedVariants, [v.name]: opt })}
                        className={`px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                          selectedVariants[v.name] === opt
                            ? 'bg-burgundy-900 text-white border-burgundy-900'
                            : 'bg-white text-stone-700 border-softgold-300/50 hover:bg-blush-50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Included items */}
          {product.itemsIncluded && product.itemsIncluded.length > 0 && (
            <div className="p-5 rounded-2xl bg-cream-50 border border-softgold-300/35 space-y-3">
              <h3 className="font-serif text-sm font-semibold text-burgundy-900 flex items-center gap-2">
                <Gift className="w-4 h-4 text-softgold-600" />
                <span>Inside This Hamper</span>
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-700">
                {product.itemsIncluded.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-burgundy-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-4 border-t border-softgold-300/30">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-stone-600">Quantity:</span>
              <div className="flex items-center border border-softgold-300/60 rounded-full bg-white overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2.5 text-stone-600 hover:bg-blush-100 transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-12 text-center text-xs font-bold text-burgundy-950">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-2.5 text-stone-600 hover:bg-blush-100 transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-white text-burgundy-900 hover:bg-blush-100 border border-burgundy-900 font-medium text-xs sm:text-sm transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                onClick={handleBuyNow}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-burgundy-900 text-white hover:bg-burgundy-800 font-medium text-xs sm:text-sm shadow-luxe transition-all"
              >
                <Sparkles className="w-4 h-4 text-softgold-200" />
                <span>Proceed to Checkout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
