import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function NotificationToast() {
  const { toastMessage } = useCart();

  if (!toastMessage) return null;

  const isSuccess = toastMessage.type === 'success';
  const isError = toastMessage.type === 'error';

  return (
    <div className="fixed bottom-24 right-6 z-50 max-w-sm w-full animate-slideUp">
      <div
        className={`flex items-center gap-3 p-4 rounded-2xl shadow-xl backdrop-blur-md border ${
          isSuccess
            ? 'bg-burgundy-900/95 text-cream-50 border-burgundy-700'
            : isError
            ? 'bg-rose-900/95 text-white border-rose-700'
            : 'bg-stone-900/95 text-white border-stone-700'
        }`}
      >
        <div className="shrink-0">
          {isSuccess ? (
            <CheckCircle2 className="w-5 h-5 text-rosegold-light" />
          ) : isError ? (
            <AlertCircle className="w-5 h-5 text-rose-300" />
          ) : (
            <Info className="w-5 h-5 text-blush-200" />
          )}
        </div>
        <p className="text-xs sm:text-sm font-medium flex-grow leading-tight">
          {toastMessage.message}
        </p>
      </div>
    </div>
  );
}
