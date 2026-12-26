import React from 'react';
import { Link } from 'react-router-dom';
import { Info, ArrowLeft } from 'lucide-react';
import { POLICY_CONTENT } from '../data/catalog';

export default function PolicyPage({ type = 'shipping' }) {
  const policy = POLICY_CONTENT[type] || POLICY_CONTENT.shipping;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 animate-fadeIn">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-burgundy-900 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Home</span>
      </Link>

      <div className="mb-8">
        <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
          {policy.eyebrow}
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
          {policy.title}
        </h1>
      </div>

      {policy.updatedNote && (
        <div className="mb-8 p-4 rounded-2xl bg-softgold-50 border border-softgold-300/50 text-xs text-stone-700 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-softgold-700 shrink-0 mt-0.5" />
          <span>{policy.updatedNote}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-softgold-300/35 shadow-card p-6 sm:p-10 space-y-7">
        {policy.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-burgundy-900">
              {section.heading}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{section.body}</p>
          </section>
        ))}

        <div className="pt-6 border-t border-softgold-300/30 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
          <span>Questions about this policy?</span>
          <Link to="/contact" className="font-semibold text-burgundy-900 hover:underline">
            Contact Hampers &amp; Hugs →
          </Link>
        </div>
      </div>
    </div>
  );
}

