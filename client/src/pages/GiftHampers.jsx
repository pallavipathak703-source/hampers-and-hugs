import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Sparkles, ArrowRight, Gift } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { apiUrl } from '../utils/api';
import { HAMPER_CATEGORIES, PLACEHOLDER_PRODUCTS } from '../data/catalog';

export default function GiftHampers() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [apiHampers, setApiHampers] = useState([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(apiUrl('/api/products?type=ready_made&limit=100'));
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.products && data.products.length > 0) {
          setApiHampers(data.products);
        }
      } catch {
        // Fallback seamlessly to editable placeholder hampers
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const baseHampers = useMemo(() => {
    return apiHampers.length > 0
      ? apiHampers
      : PLACEHOLDER_PRODUCTS.filter((p) => p.group === 'Gift Hampers');
  }, [apiHampers]);

  const filteredHampers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = baseHampers.filter((h) => {
      if (selectedCategory !== 'All' && h.category !== selectedCategory) return false;
      if (q) {
        return (
          h.name.toLowerCase().includes(q) ||
          h.category.toLowerCase().includes(q) ||
          (h.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sortBy === 'price_desc') return [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [baseHampers, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fadeIn">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
          Ready-Made Gifting
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
          Gift Hampers
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 mt-3 leading-relaxed">
          Browse birthday, anniversary, couple, jewellery, personalised, and special occasion hampers — or build your own from scratch around your preferred budget.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-softgold-300/35 shadow-card mb-8 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-grow max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hampers by occasion or title..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-softgold-300/50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-burgundy-800/30 bg-cream-50/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 whitespace-nowrap">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-softgold-300/50 bg-white text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-burgundy-800/30"
            >
              <option value="default">Featured Order</option>
              <option value="name">Name: A to Z</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {['All', ...HAMPER_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-burgundy-900 text-white'
                  : 'bg-blush-50 text-stone-700 hover:bg-blush-100 border border-softgold-300/30'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {filteredHampers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-softgold-300/35 p-12 text-center">
          <Gift className="w-10 h-10 text-blush-400 mx-auto mb-3" strokeWidth={1.5} />
          <h3 className="font-serif text-xl font-semibold text-burgundy-950">
            No hampers match your filter
          </h3>
          <p className="text-xs text-stone-500 mt-2 mb-5">
            Reset your filters or customise your own hamper from scratch.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="px-6 py-2.5 rounded-full bg-burgundy-900 text-white text-xs font-medium"
            >
              Show All Hampers
            </button>
            <Link
              to="/build-hamper"
              className="px-6 py-2.5 rounded-full bg-blush-100 text-burgundy-900 text-xs font-medium border border-softgold-300/40"
            >
              Build Your Own Hamper
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {filteredHampers.map((hamper) => (
            <ProductCard key={hamper._id} product={hamper} />
          ))}
        </div>
      )}

      {/* Custom Builder Callout */}
      <div className="mt-14 rounded-3xl bg-burgundy-900 text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-softgold-200 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Made to Your Budget</span>
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            Want a personalised hamper combination?
          </h2>
          <p className="text-xs sm:text-sm text-cream-200 mt-1.5 max-w-xl">
            Pick your gift box, add multiple products, enter a custom message, and see your live total update automatically.
          </p>
        </div>
        <Link
          to="/build-hamper"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-cream-50 text-burgundy-950 text-xs sm:text-sm font-semibold hover:bg-softgold-100 whitespace-nowrap"
        >
          <span>Create Your Custom Gift</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

