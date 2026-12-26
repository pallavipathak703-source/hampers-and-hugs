import React, { useEffect, useState } from 'react';
import { apiUrl } from '../utils/api';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  Printer,
  ArrowRight,
  Gift,
  QrCode,
  Copy,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPrice } from '../utils/currency';
import { useConfig } from '../context/ConfigContext';
import { getWhatsAppOrderUrl, DEFAULT_WHATSAPP_DISPLAY } from '../utils/whatsapp';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const location = useLocation();
  const { settings, paymentConfig } = useConfig();
  const upiConfig = paymentConfig?.upi || { enabled: false, payeeName: '', upiId: '', qrImageUrl: '' };

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const handleCopyUpi = () => {
    if (!upiConfig.upiId) return;
    navigator.clipboard?.writeText(upiConfig.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  // Trigger celebration confetti
  useEffect(() => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#C5897A', '#601625', '#FAF0ED', '#D4AF37'],
    });
  }, []);

  // Fetch from server if not passed in location state
  useEffect(() => {
    if (!order && orderId) {
      const fetchOrder = async () => {
        try {
          const res = await fetch(apiUrl(`/api/orders/${orderId}`));
          if (res.ok) {
            const data = await res.json();
            setOrder(data.order);
          }
        } catch (e) {
          console.error('Failed to load order:', e);
        } finally {
          setLoading(false);
        }
      };

      fetchOrder();
    }
  }, [order, orderId]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center animate-pulse">
        <div className="w-16 h-16 bg-blush-100 rounded-full mx-auto mb-4" />
        <div className="h-6 w-1/3 bg-blush-100 rounded mx-auto mb-2" />
        <div className="h-4 w-1/2 bg-blush-100 rounded mx-auto" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="font-serif text-2xl font-bold text-burgundy-900 mb-2">Order Not Found</h2>
        <p className="text-xs text-stone-500 mb-6">Could not find an order with Reference ID: {orderId}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy-900 text-white text-xs font-semibold"
        >
          <span>Return Home</span>
        </Link>
      </div>
    );
  }

  const isWhatsAppOrder = order.paymentMethod === 'whatsapp';
  const isUpiOrder = order.paymentMethod === 'upi';
  const isPaymentPending = order.paymentStatus !== 'verified';
  const waUrl = getWhatsAppOrderUrl(order, settings?.whatsappNumber);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 animate-fadeIn">
      
      {/* Top Status Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush-200 shadow-soft text-center space-y-4 mb-8">
        
        {/* Status Icon */}
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm ${
          isUpiOrder && isPaymentPending ? 'bg-blush-100 text-burgundy-900' : 'bg-emerald-100 text-emerald-700'
        }`}>
          {isUpiOrder ? (
            <QrCode className="w-8 h-8" />
          ) : isWhatsAppOrder ? (
            <MessageCircle className="w-8 h-8 text-emerald-600" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          )}
        </div>

        {/* Status Headline */}
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-blush-700 block mb-1">
            Order Reference: {order.orderId}
          </span>
          <h1 className="font-serif text-3xl font-bold text-burgundy-950">
            {isUpiOrder
              ? isPaymentPending
                ? 'Order Saved — Payment Verification Pending'
                : 'Thank You! UPI Payment Verified'
              : isWhatsAppOrder
              ? 'Order Prepared & Ready to Confirm'
              : 'Thank You! Your Hamper is Confirmed'}
          </h1>
        </div>

        {/* Honest payment verification notice */}
        <div className={`p-4 rounded-2xl text-xs leading-relaxed max-w-xl mx-auto ${
          isWhatsAppOrder || (isUpiOrder && isPaymentPending)
            ? 'bg-amber-50/80 border border-amber-200 text-amber-900'
            : 'bg-emerald-50/80 border border-emerald-200 text-emerald-900'
        }`}>
          {isUpiOrder && isPaymentPending ? (
            <p>
              Your order <strong>{order.orderId}</strong> has been saved for <strong>{formatPrice(order.grandTotal)}</strong>.
              {order.utrNumber ? (
                <> We recorded your UTR reference <strong>{order.utrNumber}</strong>. </>
              ) : (
                <> Please scan the UPI QR code below to pay <strong>{formatPrice(order.grandTotal)}</strong>. </>
              )}
              Payment will show as <strong>Pending</strong> until verified by the store owner.
            </p>
          ) : isWhatsAppOrder ? (
            <p>
              <strong>Important Step:</strong> Your order details and bespoke hamper configurations have been securely saved with ID <strong>{order.orderId}</strong>. To confirm availability, finalize payment (via UPI / GPay / NetBanking), and dispatch your order, please click the green button below to connect with our WhatsApp gifting desk.
            </p>
          ) : (
            <p>
              Your order has been verified and sent to our packing studio. You will receive tracking updates on your phone at <strong>{order.customer?.phone}</strong>.
            </p>
          )}
        </div>

        {/* UPI QR Recap Block */}
        {isUpiOrder && isPaymentPending && upiConfig.enabled && upiConfig.upiId && (
          <div className="max-w-md mx-auto p-4 rounded-2xl bg-cream-50 border border-softgold-300/50 flex flex-col sm:flex-row items-center gap-4 text-left">
            {upiConfig.qrImageUrl && (
              <img
                src={upiConfig.qrImageUrl}
                alt="Store UPI QR code"
                className="w-36 rounded-xl border border-blush-200 shrink-0"
              />
            )}
            <div className="space-y-2 text-xs">
              {upiConfig.payeeName && (
                <p className="font-serif font-bold text-burgundy-950">{upiConfig.payeeName}</p>
              )}
              <div className="flex items-center gap-1.5">
                <code className="px-2 py-1 rounded bg-white border border-blush-200 font-mono text-[11px]">
                  {upiConfig.upiId}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="p-1.5 rounded bg-burgundy-900 text-white"
                  title="Copy UPI ID"
                >
                  {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[11px] text-stone-600">
                Amount: <strong className="text-burgundy-950">{formatPrice(order.grandTotal)}</strong>
              </p>
            </div>
          </div>
        )}

        {/* WhatsApp Action Button */}
        {(isWhatsAppOrder || (isUpiOrder && isPaymentPending) || order.orderId) && (
          <div className="pt-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm tracking-wide shadow-luxe hover:scale-105 active:scale-95 transition-all"
            >
              <MessageCircle className="w-5 h-5" />
              <span>
                {isUpiOrder
                  ? 'Share Payment Screenshot / UTR on WhatsApp'
                  : `Confirm Order on WhatsApp (${DEFAULT_WHATSAPP_DISPLAY})`}
              </span>
            </a>
            <span className="text-[11px] text-stone-400 block mt-2">
              Opens WhatsApp with your complete itemized hamper summary
            </span>
          </div>
        )}
      </div>

      {/* Printable Detailed Receipt */}
      <div id="printable-order-receipt" className="bg-white rounded-3xl p-6 sm:p-8 border border-blush-200 shadow-sm space-y-6">
        
        {/* Receipt Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-blush-100 gap-3">
          <div>
            <span className="font-serif text-xl font-bold text-burgundy-900">Hampers & Hugs</span>
            <p className="text-[10px] text-stone-400">“A little hamper, a lot of hugs.”</p>
          </div>
          <div className="text-right text-xs text-stone-500">
            <p>Date: {new Date(order.createdAt || Date.now()).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
            <p className="font-mono font-semibold text-burgundy-900">{order.orderId}</p>
          </div>
        </div>

        {/* Customer & Address Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-stone-700">
          <div>
            <h4 className="font-serif font-bold text-sm text-burgundy-900 mb-1.5">
              Customer Details
            </h4>
            <p className="font-semibold text-stone-900">{order.customer?.name}</p>
            <p>Phone: {order.customer?.phone}</p>
            {order.customer?.email && <p>Email: {order.customer.email}</p>}
          </div>

          <div>
            <h4 className="font-serif font-bold text-sm text-burgundy-900 mb-1.5">
              Delivery Address
            </h4>
            <p>{order.shippingAddress?.street}</p>
            <p>
              {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
            </p>
            {order.shippingAddress?.landmark && (
              <p className="text-stone-400">Landmark: {order.shippingAddress.landmark}</p>
            )}
          </div>

          {order.isGift && order.giftRecipient && (
            <div className="sm:col-span-2 p-4 rounded-xl bg-cream-50 border border-blush-100">
              <h4 className="font-serif font-bold text-xs text-burgundy-900 mb-1 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-blush-600" />
                <span>Gift Recipient & Note:</span>
              </h4>
              <p className="font-medium text-stone-800">
                To: {order.giftRecipient.name} {order.giftRecipient.phone && `(${order.giftRecipient.phone})`}
              </p>
              {order.giftRecipient.giftMessage && (
                <p className="italic font-serif text-stone-600 mt-1">
                  Card Message: "{order.giftRecipient.giftMessage}"
                </p>
              )}
            </div>
          )}
        </div>

        {/* Order Items Table */}
        <div className="pt-2">
          <h4 className="font-serif font-bold text-sm text-burgundy-900 mb-3">
            Ordered Items
          </h4>
          <div className="divide-y divide-blush-100 border-y border-blush-100 text-xs">
            {order.items?.map((item, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-stone-900">{item.name}</p>
                  <p className="text-[10px] text-stone-500">
                    {item.itemType === 'custom_hamper' ? 'Bespoke Custom Box' : 'Ready-Made Hamper'} • Qty: {item.quantity}
                  </p>
                </div>
                <span className="font-serif font-bold text-stone-900">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing Summary Table */}
        <div className="space-y-2 text-xs text-stone-600 pt-2">
          <div className="flex justify-between">
            <span>Items Subtotal:</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.packagingFee > 0 && (
            <div className="flex justify-between">
              <span>Keepsake Box & Packaging:</span>
              <span>{formatPrice(order.packagingFee)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Shipping & Handling:</span>
            <span>{order.shippingFee === 0 ? <strong className="text-emerald-700">₹0 (Included)</strong> : formatPrice(order.shippingFee)}</span>
          </div>
          <div className="pt-3 border-t border-blush-200 flex justify-between items-baseline font-bold text-burgundy-950">
            <span className="text-sm">Grand Total:</span>
            <span className="font-serif text-2xl text-burgundy-950">{formatPrice(order.grandTotal)}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-6 border-t border-blush-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blush-200 text-stone-700 hover:bg-blush-50 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print or Save Receipt</span>
          </button>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 font-bold text-burgundy-900 hover:underline"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
