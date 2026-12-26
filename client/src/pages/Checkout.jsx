import React, { useState } from 'react';
import { apiUrl } from '../utils/api';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  MessageCircle,
  CreditCard,
  Banknote,
  AlertCircle,
  ArrowLeft,
  Lock,
  Copy,
  Check,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { formatPrice } from '../utils/currency';
import { getWhatsAppOrderUrl } from '../utils/whatsapp';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, subtotal, shippingFee, grandTotal, clearCart } = useCart();
  const { settings, paymentConfig } = useConfig();

  // Form State
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
  });

  const [shippingAddress, setShippingAddress] = useState({
    street: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
  });

  const [isGift, setIsGift] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [giftRecipient, setGiftRecipient] = useState({
    name: '',
    phone: '',
    giftMessage: '',
  });

  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi', 'whatsapp', 'razorpay', 'cod'
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const upiConfig = paymentConfig?.upi || { enabled: false, payeeName: '', upiId: '', qrImageUrl: '' };

  const handleCopyUpi = () => {
    if (!upiConfig.upiId) return;
    navigator.clipboard?.writeText(upiConfig.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const upiDeepLink = upiConfig.upiId
    ? `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(
        upiConfig.payeeName || 'Hampers & Hugs'
      )}&am=${encodeURIComponent(String(grandTotal))}&cu=INR&tn=${encodeURIComponent('Hampers & Hugs Order')}`
    : '';

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="font-serif text-2xl font-bold text-burgundy-900 mb-2">Your Bag is Empty</h2>
        <p className="text-xs text-stone-500 mb-6">Please add items to your bag before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy-900 text-white text-xs font-semibold hover:bg-burgundy-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Hampers</span>
        </Link>
      </div>
    );
  }

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Form validation (Indian mobile, email, full address & 6-digit PIN code)
    const cleanedPhone = customer.phone.replace(/\D/g, '');
    const cleanedPin = shippingAddress.pincode.replace(/\D/g, '');
    if (!customer.name.trim() || cleanedPhone.length < 10) {
      setErrorMessage('Please enter your full name and a valid 10-digit mobile number.');
      return;
    }

    if (customer.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (
      !shippingAddress.street.trim() ||
      !shippingAddress.city.trim() ||
      !shippingAddress.state.trim() ||
      cleanedPin.length !== 6
    ) {
      setErrorMessage('Please enter your complete delivery address, city, state, and a valid 6-digit PIN code.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Submit order to backend for validation & unique orderId generation
      const combinedGiftMessage = giftMessage.trim() || giftRecipient.giftMessage.trim();
      const orderPayload = {
        customer: { ...customer, phone: cleanedPhone },
        shippingAddress: { ...shippingAddress, pincode: cleanedPin },
        isGift: isGift || Boolean(combinedGiftMessage),
        giftRecipient:
          isGift || combinedGiftMessage
            ? { ...giftRecipient, giftMessage: combinedGiftMessage }
            : {},
        items: cart,
        paymentMethod,
        utrNumber: paymentMethod === 'upi' ? utrNumber.trim() : '',
        customerNotes,
      };

      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to place order.');
      }

      const createdOrder = data.order;

      // Handle UPI QR Payment Method
      if (paymentMethod === 'upi') {
        const waUrl = getWhatsAppOrderUrl(createdOrder, settings?.whatsappNumber);
        clearCart();
        navigate(`/order-confirmation/${createdOrder.orderId}`, {
          state: { order: createdOrder, waUrl },
        });
        return;
      }

      // Handle WhatsApp Payment Method
      if (paymentMethod === 'whatsapp') {
        const waUrl = getWhatsAppOrderUrl(createdOrder, settings?.whatsappNumber);
        // Clear local cart
        clearCart();
        // Redirect to Confirmation Page with waUrl in state
        navigate(`/order-confirmation/${createdOrder.orderId}`, {
          state: { order: createdOrder, waUrl },
        });
        return;
      }

      // Handle Razorpay (if configured)
      if (paymentMethod === 'razorpay') {
        if (!paymentConfig?.razorpay?.enabled) {
          throw new Error('Online payments are currently disabled until Razorpay credentials are configured.');
        }

        // Scaffolded test mode flow:
        clearCart();
        navigate(`/order-confirmation/${createdOrder.orderId}`, {
          state: { order: createdOrder },
        });
        return;
      }

      // Handle COD
      if (paymentMethod === 'cod') {
        clearCart();
        navigate(`/order-confirmation/${createdOrder.orderId}`, {
          state: { order: createdOrder },
        });
      }
    } catch (err) {
      console.error('Order placement error:', err);
      setErrorMessage(err.message || 'Something went wrong while placing your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fadeIn">
      
      {/* Header */}
      <div className="max-w-3xl mb-8">
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-burgundy-900 transition-colors mb-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Bag</span>
        </Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy-950">
          Checkout & Delivery Details
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Review your gift details and enter shipping information.
        </p>
      </div>

      {errorMessage && (
        <div className="max-w-4xl p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 mb-6 animate-shake">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmitOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Columns: Forms */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* 1. Customer Information */}
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-blush-100 pb-3">
                <span className="w-6 h-6 rounded-full bg-burgundy-900 text-white flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <h3 className="font-serif font-bold text-base text-burgundy-950">
                  Your Contact Information
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    placeholder="e.g. Pallavi Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Email Address (Optional, for digital receipt)
                  </label>
                  <input
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                    placeholder="e.g. pallavi@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-blush-100 pb-3">
                <span className="w-6 h-6 rounded-full bg-burgundy-900 text-white flex items-center justify-center text-xs font-bold">
                  2
                </span>
                <h3 className="font-serif font-bold text-base text-burgundy-950">
                  Delivery Destination
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Flat / House No., Apartment, Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress.street}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                    placeholder="e.g. Flat 402, Lotus Greens, Sector 45"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress.city}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                      placeholder="e.g. New Delhi"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress.state}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                      placeholder="e.g. Delhi"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={shippingAddress.pincode}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, pincode: e.target.value })}
                      placeholder="e.g. 110001"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.landmark}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, landmark: e.target.value })}
                    placeholder="e.g. Near HDFC Bank"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 3. Gift Recipient Toggle */}
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGift}
                  onChange={(e) => setIsGift(e.target.checked)}
                  className="w-4 h-4 text-burgundy-900 rounded border-blush-300 focus:ring-burgundy-800"
                />
                <div>
                  <span className="font-serif font-bold text-sm text-burgundy-950 block">
                    🎁 This is a gift for someone else!
                  </span>
                  <span className="text-[11px] text-stone-500">
                    We will exclude pricing from the physical invoice and place their name on the keepsake box.
                  </span>
                </div>
              </label>

              {isGift && (
                <div className="pt-4 border-t border-blush-100 space-y-4 animate-fadeIn">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-stone-700 block mb-1">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        value={giftRecipient.name}
                        onChange={(e) => setGiftRecipient({ ...giftRecipient, name: e.target.value })}
                        placeholder="e.g. Ananya Sen"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-stone-700 block mb-1">
                        Recipient Phone (For courier coordination)
                      </label>
                      <input
                        type="tel"
                        value={giftRecipient.phone}
                        onChange={(e) => setGiftRecipient({ ...giftRecipient, phone: e.target.value })}
                        placeholder="e.g. 9811223344"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-stone-700 block mb-1">
                        Gift Message to Recipient (Included on Calligraphy Card)
                      </label>
                      <textarea
                        rows={3}
                        value={giftRecipient.giftMessage}
                        onChange={(e) => setGiftRecipient({ ...giftRecipient, giftMessage: e.target.value })}
                        placeholder="Happy Birthday Ananya! Wishing you all the love in the universe. Love, Pallavi"
                        className="w-full p-3 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. Payment Method Selection */}
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-blush-100 pb-3">
                <span className="w-6 h-6 rounded-full bg-burgundy-900 text-white flex items-center justify-center text-xs font-bold">
                  3
                </span>
                <h3 className="font-serif font-bold text-base text-burgundy-950">
                  Select Payment & Confirmation Method
                </h3>
              </div>

              <div className="space-y-3">
                {/* 0. Direct UPI QR Payment (Paytm / PhonePe / GPay / BHIM) */}
                <label
                  className={`block p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'upi'
                      ? 'border-burgundy-900 bg-blush-50/70 ring-2 ring-burgundy-800 shadow-sm'
                      : 'border-blush-200 bg-white hover:bg-blush-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="upi"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="mt-1 text-burgundy-900 focus:ring-burgundy-800"
                    />
                    <div className="flex-grow">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                          <QrCode className="w-4 h-4 text-burgundy-900" />
                          <span>Pay via UPI QR (Paytm / PhonePe / GPay / BHIM)</span>
                        </span>
                        <span className="text-[10px] uppercase font-bold text-burgundy-900 bg-blush-100 px-2 py-0.5 rounded-full">
                          Instant UPI
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                        Scan the QR code below or copy the UPI ID to pay <strong>{formatPrice(grandTotal)}</strong> directly. Our team will verify your payment before dispatch.
                      </p>

                      {paymentMethod === 'upi' && (
                        upiConfig.enabled && upiConfig.upiId ? (
                          <div
                            className="mt-4 p-4 rounded-2xl bg-white border border-softgold-300/50 flex flex-col sm:flex-row items-center gap-5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {upiConfig.qrImageUrl && (
                              <img
                                src={upiConfig.qrImageUrl}
                                alt="Store UPI QR code"
                                className="w-44 sm:w-48 rounded-2xl border border-blush-200 shadow-sm shrink-0"
                              />
                            )}
                            <div className="space-y-3 text-xs w-full">
                              {upiConfig.payeeName && (
                                <div>
                                  <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
                                    Payee Name
                                  </span>
                                  <p className="font-serif font-bold text-sm text-burgundy-950">
                                    {upiConfig.payeeName}
                                  </p>
                                </div>
                              )}

                              <div>
                                <span className="text-[10px] uppercase tracking-wider text-stone-400 block mb-1">
                                  UPI ID
                                </span>
                                <div className="flex items-center gap-2">
                                  <code className="px-2.5 py-1.5 rounded-lg bg-cream-50 border border-blush-200 font-mono text-xs text-stone-800 select-all">
                                    {upiConfig.upiId}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={handleCopyUpi}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-burgundy-900 text-white text-[11px] font-medium hover:bg-burgundy-800 transition-colors"
                                  >
                                    {copiedUpi ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>

                              {upiDeepLink && (
                                <a
                                  href={upiDeepLink}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition-colors"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Open UPI App ({formatPrice(grandTotal)})</span>
                                </a>
                              )}

                              <div>
                                <label className="text-[11px] font-semibold text-stone-700 block mb-1">
                                  UPI Transaction ID / UTR Number (Optional)
                                </label>
                                <input
                                  type="text"
                                  value={utrNumber}
                                  onChange={(e) => setUtrNumber(e.target.value)}
                                  placeholder="e.g. 12-digit UTR (after paying)"
                                  className="w-full px-3 py-2 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                                />
                                <span className="text-[10px] text-stone-400 mt-1 block">
                                  Payment status stays Pending until verified by the store owner.
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                            Direct UPI details are not configured in this environment yet. Set <code>ENABLE_UPI=true</code>, <code>UPI_ID</code>, <code>UPI_PAYEE_NAME</code>, and optional <code>UPI_QR_IMAGE_URL</code> in <code>server/.env</code>, or choose WhatsApp confirmation.
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </label>

                {/* 1. WhatsApp Ordering (Recommended & Always Available) */}
                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'whatsapp'
                      ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500 shadow-sm'
                      : 'border-blush-200 bg-white hover:bg-blush-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="whatsapp"
                    checked={paymentMethod === 'whatsapp'}
                    onChange={() => setPaymentMethod('whatsapp')}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div className="flex-grow">
                    <div className="flex items-center justify-between">
                      <span className="font-serif font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                        <MessageCircle className="w-4 h-4 text-emerald-600" />
                        <span>Direct WhatsApp Confirmation (Fastest & Personalized)</span>
                      </span>
                      <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                      Your order will be prepared with a unique Order ID. A pre-filled WhatsApp message will open to confirm details, address, and pay via UPI (GPay/PhonePe/Paytm) directly with our gifting concierge.
                    </p>
                  </div>
                </label>

                {/* 2. Razorpay (Online Payment / Test Mode) */}
                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'razorpay'
                      ? 'border-burgundy-900 bg-blush-50 ring-2 ring-burgundy-800 shadow-sm'
                      : 'border-blush-200 bg-white hover:bg-blush-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="mt-1 text-burgundy-900 focus:ring-burgundy-800"
                  />
                  <div className="flex-grow">
                    <div className="flex items-center justify-between">
                      <span className="font-serif font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-burgundy-800" />
                        <span>Online Payment (Razorpay Test Mode)</span>
                      </span>
                      {!paymentConfig?.razorpay?.enabled && (
                        <span className="text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md font-semibold">
                          Config Needed
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                      Pay via Credit/Debit Cards, NetBanking, or UPI. (Disabled by default until merchant keys are provided in server/.env).
                    </p>
                  </div>
                </label>

                {/* 3. Cash on Delivery (COD) */}
                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                    paymentConfig?.cod?.enabled
                      ? 'cursor-pointer hover:bg-blush-50'
                      : 'opacity-50 cursor-not-allowed bg-stone-50'
                  } ${
                    paymentMethod === 'cod' && paymentConfig?.cod?.enabled
                      ? 'border-burgundy-900 bg-blush-50 ring-2 ring-burgundy-800'
                      : 'border-blush-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    disabled={!paymentConfig?.cod?.enabled}
                    checked={paymentMethod === 'cod' && paymentConfig?.cod?.enabled}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 text-burgundy-900 focus:ring-burgundy-800"
                  />
                  <div className="flex-grow">
                    <div className="flex items-center justify-between">
                      <span className="font-serif font-bold text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                        <Banknote className="w-4 h-4 text-stone-600" />
                        <span>Cash on Delivery (COD)</span>
                      </span>
                      <span className="text-[10px] text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                        {paymentConfig?.cod?.enabled ? 'Available' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                      Custom gifting hampers are usually prepaid. COD is only enabled when explicitly configured.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Special Instructions / Gift Message */}
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Personalised Gift Message (Optional)
                </label>
                <textarea
                  rows={3}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Write a heartfelt note to include with your order..."
                  className="w-full p-3 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Order Notes / Delivery Preference (Optional)
                </label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Any packaging or delivery notes for our team..."
                  className="w-full p-3 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Order Review & Submit */}
          <div className="lg:col-span-5 sticky top-28 space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-soft space-y-5">
              <h3 className="font-serif font-bold text-xl text-burgundy-950 border-b border-blush-100 pb-3">
                Review Your Order
              </h3>

              {/* Items summary */}
              <div className="max-h-60 overflow-y-auto space-y-3 pr-1 text-xs divide-y divide-blush-100">
                {cart.map((item) => (
                  <div key={item.cartId} className="pt-2.5 first:pt-0 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.image || ''}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                      <div className="truncate">
                        <p className="font-semibold text-stone-900 truncate">{item.name}</p>
                        <p className="text-[10px] text-stone-400">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-serif font-bold text-stone-900 shrink-0 ml-2">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="pt-3 border-t border-blush-100 space-y-2 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Keepsake Box & Wrapping:</span>
                  <span className="text-emerald-700 font-semibold">Included</span>
                </div>
                <div className="flex justify-between">
                  <span>Handwritten Gift Card:</span>
                  <span className="text-emerald-700 font-semibold">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charges:</span>
                  <span>{shippingFee === 0 ? <strong className="text-emerald-700">FREE</strong> : formatPrice(shippingFee)}</span>
                </div>

                <div className="pt-3 border-t border-blush-200 flex justify-between items-baseline font-bold text-burgundy-950">
                  <span className="text-sm">Total to Pay:</span>
                  <span className="font-serif text-2xl">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-2xl bg-burgundy-900 text-white font-bold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-luxe hover:scale-[1.01] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <span>Processing Your Order...</span>
                ) : paymentMethod === 'upi' ? (
                  <>
                    <QrCode className="w-4 h-4 text-softgold-200" />
                    <span>Place Order ({formatPrice(grandTotal)})</span>
                  </>
                ) : paymentMethod === 'whatsapp' ? (
                  <>
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                    <span>Place Order & Open WhatsApp</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-rosegold-light" />
                    <span>Confirm & Pay {formatPrice(grandTotal)}</span>
                  </>
                )}
              </button>

              <div className="pt-3 border-t border-blush-100 text-center">
                <p className="text-[11px] text-stone-400 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>100% Guaranteed Safe & Secure Indian Gifting</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
