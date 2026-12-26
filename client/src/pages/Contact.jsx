import React, { useState, useEffect } from 'react';
import { apiUrl } from '../utils/api';
import { useSearchParams } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { getWhatsAppInquiryUrl, DEFAULT_WHATSAPP_DISPLAY } from '../utils/whatsapp';

export default function Contact() {
  const { settings } = useConfig();
  const [searchParams] = useSearchParams();
  const initialInquiry = searchParams.get('inquiry') || 'Bespoke Inquiry';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: initialInquiry,
    budget: '',
    quantity: '',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitNote, setSubmitNote] = useState('');

  useEffect(() => {
    const q = searchParams.get('inquiry');
    if (q) setFormData((prev) => ({ ...prev, subject: q }));
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitNote('');

    try {
      const res = await fetch(apiUrl('/api/custom-requests'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setSubmitNote('Thank you! Your customisation enquiry has been saved and will appear in the Admin Dashboard.');
      } else {
        setSubmitNote('Thank you! Your message has been received (preview mode — connect MongoDB to store enquiries in Admin).');
      }
    } catch {
      setSubmitNote('Thank you! Your message has been received (preview mode — connect backend to store enquiries in Admin).');
    } finally {
      setSubmitted(true);
      setSubmitting(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: 'Bespoke Inquiry',
        budget: '',
        quantity: '',
        message: '',
      });
      setTimeout(() => setSubmitted(false), 7000);
    }
  };

  const whatsappInquiryUrl = getWhatsAppInquiryUrl(
    settings?.whatsappNumber,
    "Hello Hampers & Hugs Team! 🌸 I would like to inquire about placing a custom gift hamper order."
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fadeIn">
      
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-bold tracking-widest text-blush-700 block mb-1">
          We Would Love to Hear from You
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-burgundy-950">
          Get in Touch
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-2">
          Have questions about an ongoing order, bulk corporate gifting, or customizing a unique box? We are here to help.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: Direct Contact Info */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* WhatsApp Direct Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-soft space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-serif font-bold text-lg">Instant WhatsApp Assistance</h3>
            <p className="text-xs text-emerald-100 leading-relaxed">
              For real-time product recommendations, urgent dispatch requests, or photo updates of your gift box before packing.
            </p>
            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-800 text-xs font-bold hover:bg-cream-100 transition-colors shadow-sm"
            >
              <span>Chat with Us on WhatsApp</span>
            </a>
          </div>

          {/* Details */}
          <div className="bg-white rounded-3xl p-6 border border-blush-200 shadow-sm space-y-5 text-xs text-stone-600">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blush-100 text-burgundy-900 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-900">Phone & WhatsApp</h4>
                <p className="text-stone-500 mt-0.5">
                  {settings?.whatsappNumber ? `+${settings.whatsappNumber}` : DEFAULT_WHATSAPP_DISPLAY}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blush-100 text-burgundy-900 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-900">Email Inquiries</h4>
                <p className="text-stone-500 mt-0.5">{settings?.supportEmail || 'hello@hampersandhugs.com'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blush-100 text-burgundy-900 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-900">Studio Operating Hours</h4>
                <p className="text-stone-500 mt-0.5">Monday to Saturday: 10:00 AM – 7:00 PM IST</p>
                <p className="text-stone-400 text-[10px]">Sunday: Reserved for packing Monday dispatches</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blush-100 text-burgundy-900 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-900">Headquarters Studio</h4>
                <p className="text-stone-500 mt-0.5">India · Pan-India Delivery</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-blush-200 shadow-soft">
          <h2 className="font-serif font-bold text-2xl text-burgundy-950 mb-1">
            Send us a message
          </h2>
          <p className="text-xs text-stone-500 mb-6">
            Fill out the form below and our team will get back to you within 4 business hours.
          </p>

          {submitted && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 mb-6 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{submitNote || 'Thank you! Your message has been received.'}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Radhika Kapoor"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-stone-700 block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. radhika@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-stone-700 block mb-1">Inquiry Type</label>
                <select
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none bg-white"
                >
                  <option value="Bespoke Inquiry">Custom Hamper Inquiry</option>
                  <option value="Bulk Corporate Gifting">Bulk Corporate Gifting</option>
                  <option value="Wedding / Festive Favors">Wedding & Festive Favors</option>
                  <option value="Existing Order Status">Existing Order Status</option>
                  <option value="Other">Other Query</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-stone-700 block mb-1">How can we help? *</label>
                <textarea
                  rows={4}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us about the occasion, quantity, or specific gift products you are looking for..."
                  className="w-full p-3 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-burgundy-900 text-white font-medium text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-md transition-all disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
