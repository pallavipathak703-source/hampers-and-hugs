import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Sparkles, Truck, Mail, MessageCircle } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { getWhatsAppInquiryUrl, DEFAULT_WHATSAPP_DISPLAY } from '../utils/whatsapp';
import { BRAND } from '../data/catalog';

function InstagramIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function Footer() {
  const { settings } = useConfig();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  return (
    <footer className="bg-[#FAF4F0] border-t border-softgold-300/35 text-stone-800 pt-16 pb-10">
      {/* Subtle Brand Pillars */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Gift,
              title: 'Curated with Care',
              desc: 'Thoughtful gifting combinations & delicate jewellery.',
            },
            {
              icon: Sparkles,
              title: 'Build Your Own Hamper',
              desc: 'Create a custom box around your occasion & budget.',
            },
            {
              icon: Truck,
              title: 'India-Wide Delivery',
              desc: 'Carefully cushioned parcels shipped across India.',
            },
            {
              icon: Mail,
              title: 'Personalised Notes',
              desc: 'Add heartfelt messages & greeting cards to your order.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 p-5 rounded-2xl bg-white/80 border border-softgold-300/30"
            >
              <div className="w-10 h-10 rounded-full bg-blush-100 flex items-center justify-center text-burgundy-900 shrink-0">
                <Icon className="w-4 h-4" strokeWidth={1.6} />
              </div>
              <div>
                <h4 className="font-serif font-semibold text-sm text-burgundy-900">{title}</h4>
                <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <span className="font-serif text-2xl font-semibold text-burgundy-900">
                {BRAND.name}
              </span>
              <p className="font-serif italic text-sm text-softgold-700 mt-1">
                “{BRAND.tagline}”
              </p>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm">
              Minimal, thoughtful gifting and jewellery crafted to celebrate meaningful moments across India — from delicate pendants and earrings to bespoke gift hampers.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-softgold-300/50 text-xs font-medium text-burgundy-900 hover:bg-blush-100 transition-colors"
                aria-label="Instagram"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
                <span>{BRAND.instagramHandle}</span>
              </a>
              <a
                href={getWhatsAppInquiryUrl(settings?.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-softgold-300/50 text-xs font-medium text-emerald-800 hover:bg-emerald-50 transition-colors"
                aria-label="WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>

            {/* Newsletter */}
            <div className="pt-2 max-w-sm">
              <h5 className="text-[11px] font-semibold text-burgundy-900 uppercase tracking-[0.16em] mb-2">
                Stay in Touch
              </h5>
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-softgold-300/60 bg-white focus:outline-none focus:ring-2 focus:ring-burgundy-800/30"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-burgundy-900 text-white text-xs font-medium hover:bg-burgundy-800 transition-colors shrink-0"
                >
                  Join
                </button>
              </form>
              {subscribed && (
                <p className="text-xs text-emerald-700 mt-1.5">
                  Thank you for subscribing — preview confirmation only until email service is connected.
                </p>
              )}
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2">
            <h5 className="text-[11px] font-semibold text-burgundy-900 uppercase tracking-[0.16em] mb-4">
              Collections
            </h5>
            <ul className="space-y-2.5 text-xs text-stone-600">
              <li><Link to="/shop" className="hover:text-burgundy-900 transition-colors">Shop All</Link></li>
              <li><Link to="/jewellery" className="hover:text-burgundy-900 transition-colors">Jewellery</Link></li>
              <li><Link to="/hampers" className="hover:text-burgundy-900 transition-colors">Gift Hampers</Link></li>
              <li><Link to="/shop?group=Gift%20Accessories" className="hover:text-burgundy-900 transition-colors">Gift Accessories</Link></li>
              <li><Link to="/build-hamper" className="hover:text-burgundy-900 font-medium text-burgundy-900 transition-colors">Build Your Own Hamper</Link></li>
            </ul>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-3">
            <h5 className="text-[11px] font-semibold text-burgundy-900 uppercase tracking-[0.16em] mb-4">
              Customer Care
            </h5>
            <ul className="space-y-2.5 text-xs text-stone-600">
              <li><Link to="/about" className="hover:text-burgundy-900 transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-burgundy-900 transition-colors">Contact Us &amp; Bulk Gifting</Link></li>
              <li><Link to="/faq" className="hover:text-burgundy-900 transition-colors">FAQ</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-burgundy-900 transition-colors">Shipping Policy</Link></li>
              <li><Link to="/return-refund-policy" className="hover:text-burgundy-900 transition-colors">Return &amp; Refund Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-burgundy-900 transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-3">
            <h5 className="text-[11px] font-semibold text-burgundy-900 uppercase tracking-[0.16em] mb-4">
              Get in Touch
            </h5>
            <p className="text-xs text-stone-600 leading-relaxed mb-4">
              Enquiring about a personalised gift combination, event bulk order, or custom packaging? We are happy to assist.
            </p>
            <div className="text-xs text-stone-600 space-y-1.5">
              <p>Email: {settings?.supportEmail || BRAND.supportEmail}</p>
              <p>
                WhatsApp:{' '}
                {settings?.whatsappNumber
                  ? `+${settings.whatsappNumber}`
                  : DEFAULT_WHATSAPP_DISPLAY}
              </p>
              <p>Hours: {BRAND.hours}</p>
              <p className="text-stone-500 pt-1">{BRAND.location}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-softgold-300/30">
              <Link
                to="/admin/login"
                className="text-[11px] font-medium text-stone-500 hover:text-burgundy-900 transition-colors"
              >
                Admin Dashboard →
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-6 border-t border-softgold-300/30 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-500 gap-3">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/shipping-policy" className="hover:text-burgundy-900">Shipping Policy</Link>
            <span>·</span>
            <Link to="/return-refund-policy" className="hover:text-burgundy-900">Returns &amp; Refunds</Link>
            <span>·</span>
            <Link to="/privacy-policy" className="hover:text-burgundy-900">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
