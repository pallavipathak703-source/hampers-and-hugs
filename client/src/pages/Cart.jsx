import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Gift,
  Truck,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Box
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/currency';

export default function Cart() {
  const navigate = useNavigate();
  const {
    cart,
    itemCount,
    subtotal,
    shippingFee,
    grandTotal,
    isFreeShipping,
    freeShippingThreshold,
    amountNeededForFreeShipping,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  // Track expanded custom hampers to inspect contents
  const [expandedHamperIds, setExpandedHamperIds] = useState({});

  const toggleExpandHamper = (cartId) => {
    setExpandedHamperIds((prev) => ({
      ...prev,
      [cartId]: !prev[cartId],
    }));
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center animate-fadeIn">
        <div className="w-24 h-24 rounded-full bg-blush-100 flex items-center justify-center text-burgundy-900 mx-auto mb-6 shadow-soft">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <span className="text-xs uppercase font-bold tracking-widest text-blush-700 block mb-1">
          Your Hamper Bag is Empty
        </span>
        <h1 className="font-serif text-3xl font-bold text-burgundy-950 mb-3">
          No hugs wrapped yet!
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto mb-8 leading-relaxed">
          Explore our ready-made hampers or start building your own custom gift box with personalized trinkets and cards.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/build-hamper"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-burgundy-900 text-white font-semibold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-md transition-all"
          >
            <Sparkles className="w-4 h-4 text-rosegold-light" />
            <span>Build Your Own Hamper</span>
          </Link>
          <Link
            to="/shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-white text-burgundy-900 border border-blush-300 font-semibold text-xs tracking-wider uppercase hover:bg-blush-50 shadow-sm transition-all"
          >
            <span>Browse Ready Hampers</span>
          </Link>
        </div>
      </div>
    );
  }

  const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  // Separate packaging charges inside custom hampers so the summary is transparent
  const packagingCharges = cart.reduce((sum, item) => {
    if (item.itemType === 'custom_hamper' && item.customHamperDetails) {
      const box = Number(item.customHamperDetails.giftBox?.price) || 0;
      const card = Number(item.customHamperDetails.greetingCard?.price) || 0;
      return sum + (box + card) * (item.quantity || 1);
    }
    return sum;
  }, 0);
  const productsSubtotal = Math.max(0, subtotal - packagingCharges);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fadeIn">
      
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-blush-200 gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy-950">
            Shopping Bag
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            You have <strong className="text-burgundy-900">{itemCount}</strong> {itemCount === 1 ? 'item' : 'items'} in your gifting bag.
          </p>
        </div>

        <button
          onClick={clearCart}
          className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 self-start sm:self-auto"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Entire Bag</span>
        </button>
      </div>

      {/* Free Shipping Progress Indicator */}
      <div className="bg-cream-100/70 rounded-2xl p-4 border border-blush-200 mb-8 max-w-4xl">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-burgundy-900" />
            <span className="font-semibold text-stone-800">
              {isFreeShipping ? (
                <span className="text-emerald-700 font-bold">🎉 Congratulations! You have unlocked FREE Pan-India Delivery!</span>
              ) : (
                <span>Add <strong className="text-burgundy-900">{formatPrice(amountNeededForFreeShipping)}</strong> more to get FREE Delivery!</span>
              )}
            </span>
          </div>
          <span className="text-stone-500 font-semibold">{freeShippingProgress}%</span>
        </div>
        <div className="w-full h-2.5 bg-blush-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blush-400 to-burgundy-800 rounded-full transition-all duration-500"
            style={{ width: `${freeShippingProgress}%` }}
          />
        </div>
      </div>

      {/* Main Grid: Cart Items List + Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const isCustom = item.itemType === 'custom_hamper';
            const isExpanded = !!expandedHamperIds[item.cartId];
            const details = item.customHamperDetails;

            return (
              <div
                key={item.cartId}
                className="bg-white rounded-2xl p-5 border border-blush-200 shadow-sm transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  
                  {/* Item Image and Title */}
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={item.image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600'}
                      alt={item.name}
                      className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-blush-100"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {isCustom ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blush-100 text-burgundy-900 uppercase tracking-wide">
                            Bespoke Box
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-stone-100 text-stone-600 uppercase tracking-wide">
                            Ready-Made
                          </span>
                        )}
                        <span className="text-xs text-stone-400">• Free gift card</span>
                      </div>

                      <h3 className="font-serif font-bold text-base text-burgundy-950 mt-1 truncate">
                        {item.name}
                      </h3>

                      {/* Variants if ready-made */}
                      {item.selectedVariants && Object.keys(item.selectedVariants).length > 0 && (
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          {Object.entries(item.selectedVariants).map(([k, v]) => `${k}: ${v}`).join(', ')}
                        </p>
                      )}

                      <span className="font-serif text-lg font-bold text-burgundy-900 block mt-1">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                  </div>

                  {/* Quantity Controls & Remove */}
                  <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-blush-100">
                    <div className="flex items-center border border-blush-200 rounded-xl bg-white shadow-sm overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.cartId, item.quantity - 1)}
                        className="p-2 text-stone-600 hover:bg-blush-100 transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-xs font-bold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.cartId, item.quantity + 1)}
                        className="p-2 text-stone-600 hover:bg-blush-100 transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[70px]">
                      <span className="font-serif text-base font-bold text-burgundy-950 block">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.cartId)}
                      className="p-2 text-stone-400 hover:text-rose-600 transition-colors"
                      title="Remove from bag"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Custom Hamper Expandable Contents Accordion */}
                {isCustom && details && (
                  <div className="pt-3 border-t border-blush-100">
                    <button
                      onClick={() => toggleExpandHamper(item.cartId)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-burgundy-800 hover:underline"
                    >
                      <span>
                        {isExpanded ? 'Hide included hamper products' : `View ${details.selectedItems?.length || 0} customized items & note`}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 p-4 rounded-xl bg-cream-50 border border-blush-200 space-y-3 text-xs animate-fadeIn">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-600 border-b border-blush-200 pb-2">
                          <div>
                            <span className="font-semibold text-stone-700">Box Style:</span> {details.giftBox?.name}
                          </div>
                          <div>
                            <span className="font-semibold text-stone-700">Silk Ribbon:</span> {details.ribbon?.name}
                          </div>
                        </div>

                        <div>
                          <span className="font-semibold text-stone-700 block mb-1">
                            Included Items ({details.selectedItems?.length || 0}):
                          </span>
                          <ul className="space-y-1">
                            {details.selectedItems?.map((sub, i) => (
                              <li key={i} className="flex justify-between text-stone-600">
                                <span>• {sub.name} (x{sub.quantity})</span>
                                <span className="font-medium text-stone-800">{formatPrice(sub.price * sub.quantity)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {details.greetingCard?.cardMessage && (
                          <div className="pt-2 border-t border-blush-200">
                            <span className="font-semibold text-stone-700 block mb-0.5">Card Note:</span>
                            <p className="italic font-serif text-stone-600">
                              "{details.greetingCard.cardMessage}"
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add more gifts banner */}
          <div className="p-4 rounded-2xl bg-blush-50 border border-blush-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-burgundy-950 font-medium">
              <Gift className="w-4 h-4 text-blush-600" />
              <span>Want to add another bespoke box or ready-made hamper?</span>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/build-hamper" className="font-bold text-burgundy-900 hover:underline">
                Build Another
              </Link>
              <span>•</span>
              <Link to="/shop" className="font-bold text-burgundy-900 hover:underline">
                Shop More
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary Card */}
        <div className="lg:col-span-4 sticky top-28 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-soft space-y-5">
            <h2 className="font-serif font-bold text-xl text-burgundy-950 border-b border-blush-100 pb-3">
              Order Summary
            </h2>

            <div className="space-y-2.5 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Products Subtotal:</span>
                <span className="font-bold text-stone-900">{formatPrice(productsSubtotal)}</span>
              </div>

              <div className="flex justify-between">
                <span>Packaging Charges:</span>
                {packagingCharges > 0 ? (
                  <span className="font-semibold text-stone-900">{formatPrice(packagingCharges)}</span>
                ) : (
                  <span className="text-stone-500 font-medium">₹0 / Standard</span>
                )}
              </div>

              <div className="flex justify-between">
                <span>Personalised Gift Note:</span>
                <span className="text-emerald-700 font-semibold">Included</span>
              </div>

              <div className="flex justify-between">
                <span>Delivery Charges:</span>
                <span>{shippingFee === 0 ? <strong className="text-emerald-700 font-bold">FREE</strong> : formatPrice(shippingFee)}</span>
              </div>

              <div className="pt-3 border-t border-blush-200 flex justify-between items-baseline text-base font-bold text-burgundy-950">
                <span>Final Payable Amount:</span>
                <span className="font-serif text-2xl text-burgundy-950">{formatPrice(grandTotal)}</span>
              </div>
            </div>

            {/* Checkout Action Button */}
            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-4 rounded-2xl bg-burgundy-900 text-white font-bold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-luxe hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Trust Assurances */}
            <div className="pt-4 border-t border-blush-100 space-y-2 text-[11px] text-stone-500">
              <p className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Secure SSL Checkout & WhatsApp Order option</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Gift receipt provided (prices hidden for recipient)</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
