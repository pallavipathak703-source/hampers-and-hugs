import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Info, Sparkles, ArrowRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { apiUrl } from '../utils/api';
import { JEWELLERY_CATEGORIES, PLACEHOLDER_PRODUCTS } from '../data/catalog';

export default function Jewellery() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [apiProducts, setApiProducts] = useState([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(apiUrl('/api/products?limit=100'));
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        const items = (data.products || []).filter(
          (p) =>
            p.group === 'Jewellery' ||
            JEWELLERY_CATEGORIES.includes(p.category) ||
            ['Earrings', 'Rings', 'Pendant necklaces', 'Bracelets'].includes(p.builderCategory)
        );
        if (items.length > 0) setApiProducts(items);
      } catch {
        // Fallback to placeholder jewellery catalogue seamlessly
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const baseProducts = useMemo(() => {
    return apiProducts.length > 0
      ? apiProducts
      : PLACEHOLDER_PRODUCTS.filter((p) => p.group === 'Jewellery');
  }, [apiProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = baseProducts.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sortBy === 'price_desc') return [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [baseProducts, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fadeIn">
      {/* Editorial Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
          Delicate Keepsakes
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
          Jewellery Collection
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 mt-3 leading-relaxed">
          Explore our curated jewellery categories — pendants, charm bracelets, fashion rings, bow earrings, and pearl styles. Add pieces individually or combine them into a custom gift hamper.
        </p>
      </div>

      {/* Honest Personalisation & Placeholder Notice */}
      <div className="mb-8 p-4 rounded-2xl bg-softgold-50 border border-softgold-300/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-700">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-softgold-700 shrink-0 mt-0.5" />
          <p>
            <strong>Honest note:</strong> Real product photos and final INR prices can be updated in the Admin Dashboard. Engraving or personalisation is not available on every jewellery item.
          </p>
        </div>
        <Link
          to="/build-hamper"
          className="inline-flex items-center gap-1.5 font-semibold text-burgundy-900 hover:underline whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Add to Custom Hamper</span>
        </Link>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl p-4 border border-softgold-300/35 shadow-card mb-8 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-grow max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pendants, earrings, rings..."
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

        {/* Subcategory Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {['All', ...JEWELLERY_CATEGORIES].map((cat) => (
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
      <div className="text-xs text-stone-500 mb-5 flex items-center justify-between">
        <span>
          Showing <strong className="text-burgundy-900">{filteredProducts.length}</strong>{' '}
          {filteredProducts.length === 1 ? 'listing' : 'listings'}
        </span>
        {(selectedCategory !== 'All' || searchQuery) && (
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="text-burgundy-900 font-medium hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-softgold-300/35 p-12 text-center">
          <h3 className="font-serif text-xl font-semibold text-burgundy-950">
            No jewellery listings match your filter
          </h3>
          <p className="text-xs text-stone-500 mt-2 mb-5">
            Try clearing the search or browsing another subcategory.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-6 py-2.5 rounded-full bg-burgundy-900 text-white text-xs font-medium"
          >
            Show All Jewellery
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}

      {/* Bottom CTA */}
      <div className="mt-14 rounded-3xl bg-[#FAF0ED] border border-softgold-300/40 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-softgold-700 font-medium">
            Make it Extra Thoughtful
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-burgundy-950 mt-1">
            Pair jewellery inside a custom gift hamper
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1.5 max-w-xl">
            Add a gift box, ribbon, greeting card, and personalised note with live price calculation.
          </p>
        </div>
        <Link
          to="/build-hamper"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-burgundy-900 text-white text-xs sm:text-sm font-medium hover:bg-burgundy-800 whitespace-nowrap"
        >
          <span>Build Your Own Hamper</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

