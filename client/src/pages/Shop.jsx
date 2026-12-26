import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Gift, Sparkles } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { apiUrl } from '../utils/api';
import {
  CATEGORY_GROUPS,
  JEWELLERY_CATEGORIES,
  HAMPER_CATEGORIES,
  ACCESSORY_CATEGORIES,
  PLACEHOLDER_PRODUCTS,
} from '../data/catalog';

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialGroup = searchParams.get('group') || 'All';
  const initialCategory = searchParams.get('category') || 'All';

  const [apiProducts, setApiProducts] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(initialGroup);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Keep state synced when navigating via footer/header links with query params
  useEffect(() => {
    setSelectedGroup(searchParams.get('group') || 'All');
    setSelectedCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const fetchCatalog = async () => {
      try {
        const res = await fetch(apiUrl('/api/products?limit=100'));
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.products && data.products.length > 0) {
          setApiProducts(data.products);
        }
      } catch {
        // Offline / Phase 1 preview uses editable placeholder catalog
      }
    };
    fetchCatalog();
    return () => {
      active = false;
    };
  }, []);

  const baseProducts = useMemo(() => {
    return apiProducts.length > 0 ? apiProducts : PLACEHOLDER_PRODUCTS;
  }, [apiProducts]);

  const subcategoriesForGroup = useMemo(() => {
    if (selectedGroup === 'Jewellery') return JEWELLERY_CATEGORIES;
    if (selectedGroup === 'Gift Hampers') return HAMPER_CATEGORIES;
    if (selectedGroup === 'Gift Accessories') return ACCESSORY_CATEGORIES;
    return [
      ...JEWELLERY_CATEGORIES,
      ...HAMPER_CATEGORIES,
      ...ACCESSORY_CATEGORIES,
    ];
  }, [selectedGroup]);

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = baseProducts.filter((item) => {
      if (selectedGroup !== 'All') {
        const matchesGroup =
          item.group === selectedGroup ||
          (selectedGroup === 'Gift Hampers' && item.isReadyMadeHamper) ||
          (selectedGroup === 'Jewellery' && JEWELLERY_CATEGORIES.includes(item.category)) ||
          (selectedGroup === 'Gift Accessories' && ACCESSORY_CATEGORIES.includes(item.category));
        if (!matchesGroup) return false;
      }
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (sortBy === 'price_desc') return [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [baseProducts, selectedGroup, selectedCategory, searchQuery, sortBy]);

  const updateParams = (group, category) => {
    const next = new URLSearchParams();
    if (group && group !== 'All') next.set('group', group);
    if (category && category !== 'All') next.set('category', category);
    setSearchParams(next);
  };

  const handleGroupSelect = (group) => {
    setSelectedGroup(group);
    setSelectedCategory('All');
    updateParams(group, 'All');
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    updateParams(selectedGroup, category);
  };

  const clearAllFilters = () => {
    setSelectedGroup('All');
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('default');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fadeIn">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
          Complete Collection
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
          Shop All
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 mt-3 leading-relaxed">
          Browse jewellery, ready-made gift hampers, and gift accessories. All placeholder items are ready for real owner photographs and confirmed INR pricing via the Admin Dashboard.
        </p>
      </div>

      {/* Group Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        {['All', ...CATEGORY_GROUPS.map((g) => g.name)].map((group) => (
          <button
            key={group}
            onClick={() => handleGroupSelect(group)}
            className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
              selectedGroup === group
                ? 'bg-burgundy-900 text-white shadow-sm'
                : 'bg-white text-stone-700 border border-softgold-300/45 hover:bg-blush-50'
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      {/* Search & Controls */}
      <div className="bg-white rounded-2xl p-4 border border-softgold-300/35 shadow-card mb-8 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-grow max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, categories, or occasions..."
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

          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              onClick={() => setMobileFilterOpen((o) => !o)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-softgold-300/50 text-xs font-medium text-burgundy-900 bg-blush-50"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Categories</span>
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-stone-500 hidden sm:inline whitespace-nowrap">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-softgold-300/50 text-xs font-medium text-stone-800 bg-white focus:outline-none focus:ring-2 focus:ring-burgundy-800/30"
              >
                <option value="default">Featured Order</option>
                <option value="name">Name: A to Z</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Subcategory Pills */}
        <div
          className={`${
            mobileFilterOpen ? 'flex' : 'hidden lg:flex'
          } flex-wrap lg:flex-nowrap items-center gap-2 overflow-x-auto pb-1 no-scrollbar`}
        >
          {['All', ...subcategoriesForGroup].map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategorySelect(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-burgundy-900 text-white'
                  : 'bg-blush-50 text-stone-700 hover:bg-blush-100 border border-softgold-300/25'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-stone-500 mb-6">
        <span>
          Showing <strong className="text-burgundy-900">{displayedProducts.length}</strong>{' '}
          {displayedProducts.length === 1 ? 'item' : 'items'}
        </span>
        {(selectedGroup !== 'All' || selectedCategory !== 'All' || searchQuery) && (
          <button
            onClick={clearAllFilters}
            className="text-burgundy-900 font-medium hover:underline inline-flex items-center gap-1"
          >
            <span>Clear filters</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Grid */}
      {displayedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-softgold-300/35 p-12 text-center">
          <Gift className="w-12 h-12 text-blush-400 mx-auto mb-3" strokeWidth={1.5} />
          <h3 className="font-serif text-xl font-semibold text-burgundy-950">
            No items match your filters
          </h3>
          <p className="text-xs text-stone-500 mt-2 max-w-sm mx-auto mb-6">
            Try resetting your search or explore our custom hamper studio to mix your own gift box.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={clearAllFilters}
              className="px-6 py-2.5 rounded-full bg-burgundy-900 text-white text-xs font-medium"
            >
              Reset Filters
            </button>
            <Link
              to="/build-hamper"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-blush-100 text-burgundy-900 text-xs font-medium border border-softgold-300/40"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Build a Hamper</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
