import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { FAQ_ITEMS } from '../data/catalog';

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);
  const categories = ['All', ...new Set(FAQ_ITEMS.map((item) => item.category))];
  const [selectedCategory, setSelectedCategory] = useState('All');

  const visibleItems =
    selectedCategory === 'All'
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === selectedCategory);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 animate-fadeIn">
      <div className="text-center mb-10">
        <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
          Help &amp; Guidance
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 mt-3 max-w-xl mx-auto">
          Everything you need to know about ordering, customising hampers, India-wide delivery, and care.
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setSelectedCategory(cat);
              setOpenIndex(0);
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              selectedCategory === cat
                ? 'bg-burgundy-900 text-white'
                : 'bg-white text-stone-700 border border-softgold-300/45 hover:bg-blush-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Accordion */}
      <div className="space-y-3">
        {visibleItems.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className="bg-white rounded-2xl border border-softgold-300/35 overflow-hidden shadow-card"
            >
              <button
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left"
                aria-expanded={isOpen}
              >
                <div>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-softgold-700 font-medium block mb-1">
                    {item.category}
                  </span>
                  <span className="font-serif text-sm sm:text-base font-semibold text-burgundy-950">
                    {item.q}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-burgundy-800 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-0 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-softgold-300/20">
                  <p className="pt-4">{item.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-3xl bg-[#FAF0ED] border border-softgold-300/35 p-7 text-center">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold text-burgundy-950">
          Still have a question?
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 mt-1.5 mb-5">
          Reach out for help with custom gift combinations, packaging options, or bulk gifting orders.
        </p>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy-900 text-white text-xs font-medium hover:bg-burgundy-800 transition-colors"
        >
          <span>Contact Us</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

