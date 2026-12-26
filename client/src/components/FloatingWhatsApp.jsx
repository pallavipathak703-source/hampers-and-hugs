import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { getWhatsAppInquiryUrl } from '../utils/whatsapp';

export default function FloatingWhatsApp() {
  const { settings } = useConfig();
  const [showTooltip, setShowTooltip] = useState(true);

  const whatsappUrl = getWhatsAppInquiryUrl(
    settings?.whatsappNumber,
    "Hello Hampers & Hugs! 🌸 I would like to know more about your gift hampers."
  );

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-end gap-3 group">
      {/* Floating Prompt Speech Bubble */}
      {showTooltip && (
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-blush-200 text-xs text-burgundy-900 animate-fadeIn">
          <span className="font-medium">Need gifting help? Chat with us!</span>
          <button
            onClick={(e) => {
              e.preventDefault();
              setShowTooltip(false);
            }}
            className="text-stone-400 hover:text-stone-600 ml-1"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating WhatsApp Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Hampers and Hugs on WhatsApp"
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-luxe hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300"
      >
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 rounded-full border-2 border-white animate-ping" />
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 rounded-full border-2 border-white" />
        <MessageCircle className="w-7 h-7" />
      </a>
    </div>
  );
}
