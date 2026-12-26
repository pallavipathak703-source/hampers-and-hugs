import React, { useState, useEffect } from 'react';
import { apiUrl } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  MessageCircle,
  Box,
  Gift,
  Heart,
  Palette,
  FileText,
  Search,
  Eye
} from 'lucide-react';
import BudgetMeter from '../components/BudgetMeter';
import MediaPlaceholder from '../components/MediaPlaceholder';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { formatPrice } from '../utils/currency';
import { PLACEHOLDER_PRODUCTS } from '../data/catalog';

export default function HamperBuilder() {
  const navigate = useNavigate();
  const { addToCart, showToast } = useCart();
  const { settings } = useConfig();

  // Multi-step State (1 through 6)
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Occasion
  const [occasion, setOccasion] = useState('Birthday');
  // Step 2: Recipient
  const [recipient, setRecipient] = useState('For Her');
  // Step 3: Budget Tier
  const [budgetTier, setBudgetTier] = useState(1499);
  const [isCustomBudget, setIsCustomBudget] = useState(false);
  const [customBudgetInput, setCustomBudgetInput] = useState('');

  // Step 4: Catalog & Selected Items
  const [catalogItems, setCatalogItems] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState('All');
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  // Map of selected items: { [productId]: { product, quantity } }
  const [selectedItemsMap, setSelectedItemsMap] = useState({});

  // Step 5: Packaging & Personalization
  const [selectedBox, setSelectedBox] = useState(null);
  const [selectedRibbon, setSelectedRibbon] = useState(null);
  const [cardMessage, setCardMessage] = useState('Wishing you all the joy, love, and sunshine in the world!');
  const [cardSenderName, setCardSenderName] = useState('');
  const [cardRecipientName, setCardRecipientName] = useState('');

  // Step 1 & 2 Options
  const occasionsList = [
    { name: 'Birthday', icon: '🎂', desc: 'Candles, sweetness & celebrations' },
    { name: 'Anniversary', icon: '💍', desc: 'Cherishing timeless love' },
    { name: 'Festival / Kanjak', icon: '🪔', desc: 'Blessings, dry fruits & traditions' },
    { name: 'Friendship', icon: '👯‍♀️', desc: 'Laughter, memories & tokens' },
    { name: 'Thank You', icon: '💌', desc: 'Heartfelt gratitude & warmth' },
    { name: 'Self-care', icon: '🧖‍♀️', desc: 'Pampering treats for myself' },
    { name: 'Just Because', icon: '💖', desc: 'A spontaneous sweet surprise' },
  ];

  const recipientsList = [
    { name: 'For Her', icon: '👩', desc: 'Sister, girlfriend, mother, wife' },
    { name: 'For Him', icon: '👨', desc: 'Brother, boyfriend, father, husband' },
    { name: 'Friend', icon: '✨', desc: 'Bestie, roomie, or colleague' },
    { name: 'Family', icon: '🏡', desc: 'Parents, in-laws, or relatives' },
    { name: 'Child', icon: '🧸', desc: 'Little explorer or baby girl' },
  ];

  const budgetTiersList = [299, 499, 999, 1499, 1999, 2499];

  const catalogCategories = [
    'All',
    'Heart Pendant',
    'Pendant Collection',
    'Charm Bracelets',
    'Fashion Rings',
    'Bow Earrings',
    'Star & Clover Earrings',
    'Pearl Bow Earrings',
    'Greeting Cards',
    'Decorative Accessories',
    'Personalised Notes',
  ];

  // Fetch builder catalog from backend API, falling back to editable placeholders
  useEffect(() => {
    const fetchCatalog = async () => {
      const fallbackItems = PLACEHOLDER_PRODUCTS.filter((p) => p.isBuilderItem);
      try {
        const res = await fetch(apiUrl('/api/products/builder/catalog'));
        if (res.ok) {
          const data = await res.json();
          if (data.items && data.items.length > 0) {
            setCatalogItems(data.items);
          } else {
            setCatalogItems(fallbackItems);
          }
        } else {
          setCatalogItems(fallbackItems);
        }
      } catch {
        setCatalogItems(fallbackItems);
      } finally {
        setLoadingCatalog(false);
      }
    };

    fetchCatalog();
  }, []);

  // Set default box and ribbon from settings when loaded
  useEffect(() => {
    if (settings?.packagingOptions?.length > 0 && !selectedBox) {
      const def = settings.packagingOptions.find((b) => b.isDefault) || settings.packagingOptions[0];
      setSelectedBox(def);
    }
    if (settings?.ribbonOptions?.length > 0 && !selectedRibbon) {
      const def = settings.ribbonOptions.find((r) => r.isDefault) || settings.ribbonOptions[0];
      setSelectedRibbon(def);
    }
  }, [settings, selectedBox, selectedRibbon]);

  // Selected items array
  const selectedItemsArray = Object.values(selectedItemsMap);

  // Calculations
  const itemsSubtotal = selectedItemsArray.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );
  const boxCost = selectedBox ? selectedBox.price : 0;
  const currentHamperTotal = itemsSubtotal + boxCost;
  const totalItemCount = selectedItemsArray.reduce((sum, entry) => sum + entry.quantity, 0);

  const freeShippingThreshold = settings?.freeShippingThreshold ?? 1499;
  const defaultShippingFee = settings?.defaultShippingFee ?? 100;
  const shippingFee = currentHamperTotal >= freeShippingThreshold ? 0 : defaultShippingFee;
  const grandTotal = currentHamperTotal + shippingFee;

  // Add item handler
  const handleAddItem = (product) => {
    setSelectedItemsMap((prev) => {
      const existing = prev[product._id];
      const newQty = existing ? existing.quantity + 1 : 1;
      return {
        ...prev,
        [product._id]: { product, quantity: newQty },
      };
    });
  };

  // Decrement item handler
  const handleDecrementItem = (productId) => {
    setSelectedItemsMap((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const updated = { ...prev };
        delete updated[productId];
        return updated;
      }
      return {
        ...prev,
        [productId]: { ...existing, quantity: existing.quantity - 1 },
      };
    });
  };

  // Remove item handler
  const handleRemoveItem = (productId) => {
    setSelectedItemsMap((prev) => {
      const updated = { ...prev };
      delete updated[productId];
      return updated;
    });
  };

  // Change Budget Handler (Ensures NO items are removed!)
  const handleSelectBudgetTier = (tier) => {
    setBudgetTier(tier);
    setIsCustomBudget(false);
  };

  const handleCustomBudgetSubmit = (e) => {
    e.preventDefault();
    const val = Number(customBudgetInput);
    if (val && val >= 100) {
      setBudgetTier(val);
      setIsCustomBudget(true);
    }
  };

  // Filter Catalog items for Step 4
  const filteredCatalog = catalogItems.filter((item) => {
    if (
      selectedCategoryTab !== 'All' &&
      item.category !== selectedCategoryTab &&
      item.builderCategory !== selectedCategoryTab
    ) {
      return false;
    }
    if (itemSearchQuery.trim()) {
      const q = itemSearchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Construct hamper payload
  const constructHamperPayload = () => {
    return {
      itemType: 'custom_hamper',
      name: `Bespoke ${occasion} Hamper (${recipient})`,
      price: currentHamperTotal,
      quantity: 1,
      image: selectedBox?.image || '',
      customHamperDetails: {
        occasion,
        recipient,
        budgetTier,
        giftBox: selectedBox,
        ribbon: selectedRibbon,
        greetingCard: {
          name: 'Personalised Greeting Card',
          price: 0,
          cardMessage,
          cardRecipientName,
          cardSenderName,
        },
        selectedItems: selectedItemsArray.map((e) => ({
          productId: e.product._id,
          name: e.product.name,
          price: e.product.price || 0,
          quantity: e.quantity,
          category: e.product.category || e.product.builderCategory,
          image: e.product.images?.[0] || '',
        })),
      },
    };
  };

  // Add to Bag action
  const handleAddHamperToBag = () => {
    if (totalItemCount === 0) {
      showToast('Please pick at least one product for your hamper!', 'error');
      setCurrentStep(4);
      return;
    }

    const payload = constructHamperPayload();
    addToCart(payload);
    navigate('/cart');
  };

  // Steps Navigator validation
  const canGoNext = () => {
    if (currentStep === 4 && totalItemCount === 0) return false;
    return true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      
      {/* Top Builder Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blush-100 border border-blush-300 text-burgundy-900 text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-blush-600" />
          <span>Interactive Hamper Studio</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-burgundy-950">
          Build Your Own Hamper
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 mt-2">
          Curate a bespoke gift box tailored to your exact taste and budget. Every box includes luxury tissue packaging, silk ribbons, and a complimentary handwritten message.
        </p>
      </div>

      {/* Wizard Progress Steps Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-blush-200 shadow-sm mb-8 overflow-x-auto no-scrollbar">
        <div className="flex items-center justify-between min-w-[620px] px-2">
          {[
            { step: 1, label: 'Occasion' },
            { step: 2, label: 'Recipient' },
            { step: 3, label: 'Budget' },
            { step: 4, label: 'Choose Items' },
            { step: 5, label: 'Packaging & Note' },
            { step: 6, label: 'Preview & Order' },
          ].map((s, idx) => (
            <React.Fragment key={s.step}>
              <button
                onClick={() => {
                  // Only allow jumping back or forward if valid
                  if (s.step < currentStep || totalItemCount > 0 || s.step <= 3) {
                    setCurrentStep(s.step);
                  }
                }}
                className={`flex items-center gap-2 group transition-all text-xs font-semibold ${
                  currentStep === s.step
                    ? 'text-burgundy-900 scale-105'
                    : currentStep > s.step
                    ? 'text-emerald-700'
                    : 'text-stone-400'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    currentStep === s.step
                      ? 'bg-burgundy-900 text-white shadow-md ring-4 ring-blush-200'
                      : currentStep > s.step
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {currentStep > s.step ? '✓' : s.step}
                </span>
                <span className="whitespace-nowrap">{s.label}</span>
              </button>

              {idx < 5 && (
                <div
                  className={`h-0.5 flex-grow mx-2 transition-all ${
                    currentStep > s.step ? 'bg-emerald-500' : 'bg-blush-200'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Persistent Budget Tracker (Steps 3, 4, 5, 6) */}
      {currentStep >= 3 && (
        <div className="mb-8 sticky top-24 z-30">
          <BudgetMeter
            targetBudget={budgetTier}
            currentTotal={currentHamperTotal}
            itemsCount={totalItemCount}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 1: CHOOSE OCCASION */}
      {/* ========================================================= */}
      {currentStep === 1 && (
        <div className="space-y-8 animate-fadeIn">
          <div className="text-center max-w-lg mx-auto">
            <h2 className="font-serif text-2xl font-bold text-burgundy-950">
              Step 1: What is the celebration?
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Select the reason for this token of warmth.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {occasionsList.map((occ) => (
              <button
                key={occ.name}
                onClick={() => setOccasion(occ.name)}
                className={`flex flex-col items-center p-5 rounded-2xl border text-center transition-all ${
                  occasion === occ.name
                    ? 'border-burgundy-900 bg-blush-100/70 shadow-soft scale-102 ring-2 ring-burgundy-800'
                    : 'border-blush-200 bg-white hover:border-blush-300 hover:bg-cream-50'
                }`}
              >
                <span className="text-3xl mb-2">{occ.icon}</span>
                <h3 className="font-serif font-bold text-sm text-burgundy-950 mb-1">{occ.name}</h3>
                <p className="text-[11px] text-stone-500 leading-tight">{occ.desc}</p>
                {occasion === occ.name && (
                  <CheckCircle2 className="w-4 h-4 text-burgundy-900 mt-3" />
                )}
              </button>
            ))}
          </div>

          <div className="flex justify-end max-w-4xl mx-auto pt-6">
            <button
              onClick={() => setCurrentStep(2)}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-burgundy-900 text-white font-semibold text-xs tracking-wider uppercase hover:bg-burgundy-800 transition-all shadow-md"
            >
              <span>Next: Choose Recipient</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 2: CHOOSE RECIPIENT */}
      {/* ========================================================= */}
      {currentStep === 2 && (
        <div className="space-y-8 animate-fadeIn">
          <div className="text-center max-w-lg mx-auto">
            <h2 className="font-serif text-2xl font-bold text-burgundy-950">
              Step 2: Who is this hamper for?
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              This helps us suggest appropriate packaging accents and ribbons.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-4xl mx-auto">
            {recipientsList.map((rec) => (
              <button
                key={rec.name}
                onClick={() => setRecipient(rec.name)}
                className={`flex flex-col items-center p-5 rounded-2xl border text-center transition-all ${
                  recipient === rec.name
                    ? 'border-burgundy-900 bg-blush-100/70 shadow-soft scale-102 ring-2 ring-burgundy-800'
                    : 'border-blush-200 bg-white hover:border-blush-300 hover:bg-cream-50'
                }`}
              >
                <span className="text-3xl mb-2">{rec.icon}</span>
                <h3 className="font-serif font-bold text-sm text-burgundy-950 mb-1">{rec.name}</h3>
                <p className="text-[11px] text-stone-500 leading-tight">{rec.desc}</p>
                {recipient === rec.name && (
                  <CheckCircle2 className="w-4 h-4 text-burgundy-900 mt-3" />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between max-w-4xl mx-auto pt-6">
            <button
              onClick={() => setCurrentStep(1)}
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl border border-blush-300 text-stone-700 text-xs font-semibold hover:bg-blush-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={() => setCurrentStep(3)}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-burgundy-900 text-white font-semibold text-xs tracking-wider uppercase hover:bg-burgundy-800 transition-all shadow-md"
            >
              <span>Next: Set Budget</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 3: SELECT BUDGET */}
      {/* ========================================================= */}
      {currentStep === 3 && (
        <div className="space-y-8 animate-fadeIn">
          <div className="text-center max-w-lg mx-auto">
            <h2 className="font-serif text-2xl font-bold text-burgundy-950">
              Step 3: Select your target budget
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Pick a budget tier or enter a custom amount. We will track your spending dynamically!
            </p>
          </div>

          {/* Preset Budget Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 max-w-4xl mx-auto">
            {budgetTiersList.map((tier) => (
              <button
                key={tier}
                onClick={() => handleSelectBudgetTier(tier)}
                className={`p-4 rounded-2xl border text-center transition-all ${
                  budgetTier === tier && !isCustomBudget
                    ? 'border-burgundy-900 bg-burgundy-900 text-white shadow-soft scale-105'
                    : 'border-blush-200 bg-white text-stone-800 hover:border-blush-300 hover:bg-blush-50'
                }`}
              >
                <span className="text-[10px] uppercase font-bold tracking-wider block opacity-80 mb-1">
                  Budget
                </span>
                <span className="font-serif text-lg sm:text-xl font-bold block">
                  {formatPrice(tier)}
                </span>
                <span className="text-[10px] opacity-70 block mt-1">
                  {tier < 500 ? 'Petite Gift' : tier < 1500 ? 'Popular Tier' : 'Luxury Selection'}
                </span>
              </button>
            ))}
          </div>

          {/* Custom Budget Input */}
          <div className="max-w-md mx-auto p-4 rounded-2xl bg-white border border-blush-200 shadow-sm text-center">
            <span className="text-xs font-semibold text-stone-600 block mb-2">
              Or enter a Custom Target Budget:
            </span>
            <form onSubmit={handleCustomBudgetSubmit} className="flex gap-2">
              <div className="relative flex-grow">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-serif font-bold text-stone-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="100"
                  step="50"
                  value={customBudgetInput}
                  onChange={(e) => setCustomBudgetInput(e.target.value)}
                  placeholder="e.g. 1750"
                  className="w-full pl-8 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-blush-200 focus:outline-none focus:ring-2 focus:ring-burgundy-800"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-burgundy-900 text-white text-xs font-semibold hover:bg-burgundy-800 transition-colors"
              >
                Apply
              </button>
            </form>
            {isCustomBudget && (
              <p className="text-[11px] text-emerald-600 font-semibold mt-2">
                ✓ Custom budget set to {formatPrice(budgetTier)}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between max-w-4xl mx-auto pt-6">
            <button
              onClick={() => setCurrentStep(2)}
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl border border-blush-300 text-stone-700 text-xs font-semibold hover:bg-blush-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={() => setCurrentStep(4)}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-burgundy-900 text-white font-semibold text-xs tracking-wider uppercase hover:bg-burgundy-800 transition-all shadow-md"
            >
              <span>Next: Pick Items</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 4: CHOOSE PRODUCTS FROM CATALOGUE */}
      {/* ========================================================= */}
      {currentStep === 4 && (
        <div className="space-y-6 animate-fadeIn">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-burgundy-950">
                Step 4: Handpick items for your {occasion} hamper
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Add your favorite earrings, chocolates, clothing, scarves, and tokens.
              </p>
            </div>

            {/* Item Search */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={itemSearchQuery}
                onChange={(e) => setItemSearchQuery(e.target.value)}
                placeholder="Search catalog items..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-blush-200 text-xs focus:outline-none focus:ring-2 focus:ring-burgundy-800 bg-white"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {catalogCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategoryTab(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategoryTab === cat
                    ? 'bg-burgundy-900 text-white shadow-sm'
                    : 'bg-white text-stone-700 hover:bg-blush-100 border border-blush-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Main 2-Column Layout: Catalog Grid + Pinned Hamper Basket */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Catalog Grid */}
            <div className="lg:col-span-8">
              {loadingCatalog ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="bg-white rounded-2xl h-60 border border-blush-200 animate-pulse p-3" />
                  ))}
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div className="bg-white p-10 rounded-2xl border border-blush-200 text-center">
                  <p className="text-xs text-stone-500">No items found in this category.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {filteredCatalog.map((item) => {
                    const selectedEntry = selectedItemsMap[item._id];
                    const qty = selectedEntry ? selectedEntry.quantity : 0;

                    return (
                      <div
                        key={item._id}
                        className={`bg-white rounded-2xl border p-3 flex flex-col justify-between transition-all ${
                          qty > 0
                            ? 'border-burgundy-900 ring-2 ring-blush-300 shadow-soft'
                            : 'border-blush-200 hover:border-blush-300 hover:shadow-sm'
                        }`}
                      >
                        {/* Image / Owner Photo Slot */}
                        <div className="relative rounded-xl overflow-hidden bg-blush-50 mb-2.5">
                          <MediaPlaceholder
                            src={item.images?.[0] || ''}
                            alt={item.name}
                            label={item.name}
                            icon={item.icon || 'gift'}
                            tone={item.tone || 'blush'}
                            aspectClass="aspect-square"
                            compact
                          />
                          {item.badge && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold rounded-md bg-burgundy-900/90 text-white z-10">
                              {item.badge}
                            </span>
                          )}
                          {qty > 0 && (
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-600 text-white shadow-md z-10">
                              x{qty} in hamper
                            </span>
                          )}
                        </div>

                        {/* Title & Category */}
                        <div>
                          <span className="text-[10px] text-blush-700 font-bold uppercase tracking-wider block">
                            {item.category || item.builderCategory}
                          </span>
                          <h4 className="font-serif font-bold text-xs text-stone-900 line-clamp-1 mb-1">
                            {item.name}
                          </h4>
                          <span className="font-serif text-sm font-bold text-burgundy-950">
                            {formatPrice(item.price, { isPlaceholder: item.isPlaceholderPrice || !item.price })}
                          </span>
                        </div>

                        {/* Quantity Counter Buttons */}
                        <div className="pt-2 mt-2 border-t border-blush-100 flex items-center justify-between">
                          {qty === 0 ? (
                            <button
                              onClick={() => handleAddItem(item)}
                              className="w-full py-1.5 rounded-xl bg-blush-100 hover:bg-burgundy-900 hover:text-white text-burgundy-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add to Box</span>
                            </button>
                          ) : (
                            <div className="w-full flex items-center justify-between bg-blush-50 rounded-xl p-1 border border-blush-200">
                              <button
                                onClick={() => handleDecrementItem(item._id)}
                                className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-stone-700 hover:bg-rose-50 hover:text-rose-600 shadow-sm transition-colors"
                                title="Decrease"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold text-burgundy-950">
                                {qty}
                              </span>
                              <button
                                onClick={() => handleAddItem(item)}
                                className="w-7 h-7 rounded-lg bg-burgundy-900 flex items-center justify-center text-white hover:bg-burgundy-800 shadow-sm transition-colors"
                                title="Increase"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pinned Right Hamper Basket Summary */}
            <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-blush-200 shadow-sm sticky top-48 space-y-4">
              <div className="flex items-center justify-between border-b border-blush-100 pb-3">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-burgundy-900" />
                  <h3 className="font-serif font-bold text-sm text-burgundy-900">
                    Your Hamper Basket
                  </h3>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blush-100 text-burgundy-900 font-bold">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              {selectedItemsArray.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-400">
                  <Box className="w-8 h-8 text-blush-300 mx-auto mb-2" />
                  <p>Your hamper box is empty.</p>
                  <p className="text-[11px] mt-1">Click "Add to Box" on any item to begin!</p>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1 text-xs">
                  {selectedItemsArray.map((entry) => (
                    <div
                      key={entry.product._id}
                      className="flex items-center justify-between p-2 rounded-xl bg-cream-50/70 border border-blush-100"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                          <MediaPlaceholder
                            src={entry.product.images?.[0] || ''}
                            alt={entry.product.name}
                            icon={entry.product.icon || 'gift'}
                            tone={entry.product.tone || 'blush'}
                            aspectClass="w-full h-full"
                            compact
                          />
                        </div>
                        <div className="truncate">
                          <p className="font-semibold text-stone-800 truncate">{entry.product.name}</p>
                          <p className="text-[10px] text-stone-500">
                            {formatPrice(entry.product.price, { isPlaceholder: entry.product.isPlaceholderPrice || !entry.product.price })} × {entry.quantity}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="font-serif font-bold text-burgundy-950">
                          {formatPrice(entry.product.price * entry.quantity)}
                        </span>
                        <button
                          onClick={() => handleRemoveItem(entry.product._id)}
                          className="text-stone-400 hover:text-rose-600 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Running Subtotal */}
              <div className="pt-3 border-t border-blush-100 space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Items Subtotal:</span>
                  <span className="font-bold text-stone-900">{formatPrice(itemsSubtotal)}</span>
                </div>
                {boxCost > 0 && (
                  <div className="flex justify-between text-stone-600">
                    <span>Keepsake Box:</span>
                    <span>{formatPrice(boxCost)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-burgundy-950 pt-1 border-t border-blush-100">
                  <span>Total Hamper Value:</span>
                  <span className="font-serif">{formatPrice(currentHamperTotal)}</span>
                </div>
              </div>

              {/* Continue Button */}
              <button
                disabled={totalItemCount === 0}
                onClick={() => setCurrentStep(5)}
                className={`w-full py-3.5 rounded-xl font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
                  totalItemCount > 0
                    ? 'bg-burgundy-900 text-white hover:bg-burgundy-800 shadow-md'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                }`}
              >
                <span>Next: Packaging & Note</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Back Button */}
          <div className="flex justify-start pt-4">
            <button
              onClick={() => setCurrentStep(3)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl border border-blush-300 text-stone-700 text-xs font-semibold hover:bg-blush-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Budget</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 5: PACKAGING, RIBBON & PERSONALISED GREETING CARD */}
      {/* ========================================================= */}
      {currentStep === 5 && (
        <div className="space-y-8 animate-fadeIn">
          
          <div className="text-center max-w-lg mx-auto">
            <h2 className="font-serif text-2xl font-bold text-burgundy-950">
              Step 5: Packaging & Personalization
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Select your keepsake box, silky ribbon swatch, and pen your personalized handwritten message.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left: Box & Ribbon Choice */}
            <div className="lg:col-span-7 space-y-8">
              
              {/* 1. Gift Box Styles */}
              <div className="space-y-3">
                <h3 className="font-serif font-bold text-base text-burgundy-900 flex items-center gap-2">
                  <Box className="w-4 h-4 text-blush-600" />
                  <span>Choose Your Rigid Keepsake Box</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(settings?.packagingOptions || []).map((box) => (
                    <div
                      key={box.id}
                      onClick={() => setSelectedBox(box)}
                      className={`p-3.5 rounded-2xl border cursor-pointer flex gap-3 transition-all ${
                        selectedBox?.id === box.id
                          ? 'border-burgundy-900 bg-blush-50 shadow-soft ring-2 ring-burgundy-800'
                          : 'border-blush-200 bg-white hover:border-blush-300'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                        <MediaPlaceholder
                          src={box.image || ''}
                          alt={box.name}
                          icon="box"
                          tone={box.tone || 'blush'}
                          aspectClass="w-full h-full"
                          compact
                        />
                      </div>
                      <div className="flex-grow">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-xs text-stone-900">{box.name}</h4>
                          <span className="font-serif font-bold text-xs text-burgundy-950">
                            {box.price === 0 ? 'Price TBA' : formatPrice(box.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                          {box.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Ribbon Color */}
              <div className="space-y-3">
                <h3 className="font-serif font-bold text-base text-burgundy-900 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-blush-600" />
                  <span>Choose Your Hand-Tied Silk Ribbon</span>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(settings?.ribbonOptions || []).map((ribbon) => (
                    <button
                      key={ribbon.id}
                      onClick={() => setSelectedRibbon(ribbon)}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all text-xs font-semibold ${
                        selectedRibbon?.id === ribbon.id
                          ? 'border-burgundy-900 bg-blush-100 shadow-sm ring-2 ring-burgundy-800 text-burgundy-950'
                          : 'border-blush-200 bg-white text-stone-700 hover:bg-blush-50'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-stone-300 shadow-inner"
                        style={{ backgroundColor: ribbon.colorHex || '#C5897A' }}
                      />
                      <span>{ribbon.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Personalized Message Form Inputs */}
              <div className="space-y-3 bg-white p-5 rounded-2xl border border-blush-200 shadow-sm">
                <h3 className="font-serif font-bold text-base text-burgundy-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blush-600" />
                  <span>Pen Your Message (Handwritten by Us!)</span>
                </h3>
                <p className="text-xs text-stone-500">
                  Our calligraphy artists transcribe this note onto thick 350 GSM cotton parchment.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                      Recipient's Name (Optional):
                    </label>
                    <input
                      type="text"
                      value={cardRecipientName}
                      onChange={(e) => setCardRecipientName(e.target.value)}
                      placeholder="e.g. Dearest Rhea"
                      className="w-full px-3 py-2 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                      Your Name / Sender (Optional):
                    </label>
                    <input
                      type="text"
                      value={cardSenderName}
                      onChange={(e) => setCardSenderName(e.target.value)}
                      placeholder="e.g. With love, Kabir"
                      className="w-full px-3 py-2 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                    Your Personal Message:
                  </label>
                  <textarea
                    rows={4}
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder="Write a sweet message from the heart..."
                    className="w-full p-3 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-stone-400 mt-1">
                    <span>Included at no additional charge with every hamper</span>
                    <span>{cardMessage.length} characters</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Handwriting Parchment Card Preview */}
            <div className="lg:col-span-5 sticky top-48 space-y-4">
              <span className="text-xs uppercase tracking-wider font-bold text-blush-700 block">
                Live Handwriting Preview
              </span>

              {/* The Aesthetic Handwritten Card Mockup */}
              <div className="relative p-7 sm:p-9 rounded-3xl bg-[#FFFDF7] border-2 border-[#EADFCB] shadow-luxe overflow-hidden font-handwriting text-stone-800">
                {/* Vintage Texture & Rose-Gold Corner Filigree */}
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-blush-200/50 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 right-4 flex items-center gap-1.5 opacity-80">
                  <span className="w-5 h-5 rounded-full bg-burgundy-900 text-white flex items-center justify-center text-[10px] shadow-sm font-sans">
                    🌸
                  </span>
                  <span className="text-[11px] font-sans font-serif text-burgundy-950 font-bold tracking-widest uppercase">
                    Hampers & Hugs
                  </span>
                </div>

                <div className="space-y-4 min-h-[220px] flex flex-col justify-between">
                  {cardRecipientName && (
                    <p className="text-2xl text-burgundy-950 font-bold">
                      {cardRecipientName},
                    </p>
                  )}

                  <p className="text-2xl text-stone-800 leading-relaxed italic">
                    "{cardMessage || 'Your message will appear here handwritten in calligraphy...'}"
                  </p>

                  {cardSenderName && (
                    <p className="text-2xl text-burgundy-950 font-bold text-right pt-2">
                      — {cardSenderName}
                    </p>
                  )}
                </div>
              </div>

              {/* Box & Ribbon selected tags */}
              <div className="p-4 rounded-2xl bg-white border border-blush-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-stone-500">Selected Box:</span>
                  <span className="font-bold text-stone-800">{selectedBox?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Selected Ribbon:</span>
                  <span className="font-bold text-stone-800">{selectedRibbon?.name}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setCurrentStep(4)}
                  className="px-5 py-3 rounded-xl border border-blush-300 text-stone-700 text-xs font-semibold hover:bg-blush-50"
                >
                  Back
                </button>
                <button
                  onClick={() => setCurrentStep(6)}
                  className="flex-grow py-3.5 rounded-xl bg-burgundy-900 text-white font-semibold text-xs tracking-wider uppercase hover:bg-burgundy-800 transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <span>Step 6: Live Final Review</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STEP 6: LIVE PREVIEW & PRICE BREAKDOWN */}
      {/* ========================================================= */}
      {currentStep === 6 && (
        <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto">
          
          <div className="text-center">
            <span className="text-xs uppercase tracking-wider font-bold text-blush-700">
              Almost Done!
            </span>
            <h2 className="font-serif text-3xl font-bold text-burgundy-950 mt-1">
              Review Your Bespoke Hamper
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Verify your contents, packaging, and handwritten card before ordering.
            </p>
          </div>

          {/* Master Hamper Review Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush-200 shadow-soft space-y-6">
            
            {/* Header Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-blush-200 gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-blush-700 block">
                  Bespoke Gift Box
                </span>
                <h3 className="font-serif text-2xl font-bold text-burgundy-950">
                  {occasion} Special Hamper • {recipient}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-blush-100 text-burgundy-900 text-xs font-bold">
                  {totalItemCount} Items Inside
                </span>
              </div>
            </div>

            {/* Packaging & Ribbon Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-cream-50 border border-blush-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                  <MediaPlaceholder
                    src={selectedBox?.image || ''}
                    alt={selectedBox?.name || 'Gift box'}
                    icon="box"
                    tone={selectedBox?.tone || 'blush'}
                    aspectClass="w-full h-full"
                    compact
                  />
                </div>
                <div className="text-xs">
                  <span className="text-stone-400 block text-[10px]">Gift Box:</span>
                  <span className="font-bold text-stone-800">{selectedBox?.name}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="w-12 h-12 rounded-xl shadow-inner border border-stone-200"
                  style={{ backgroundColor: selectedRibbon?.colorHex || '#C5897A' }}
                />
                <div className="text-xs">
                  <span className="text-stone-400 block text-[10px]">Tied Ribbon:</span>
                  <span className="font-bold text-stone-800">{selectedRibbon?.name}</span>
                </div>
              </div>
            </div>

            {/* Itemized Contents Table */}
            <div>
              <h4 className="font-serif font-bold text-sm text-burgundy-900 mb-3">
                Included Products:
              </h4>
              <div className="divide-y divide-blush-100 border-y border-blush-100">
                {selectedItemsArray.map((entry) => (
                  <div key={entry.product._id} className="py-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                        <MediaPlaceholder
                          src={entry.product.images?.[0] || ''}
                          alt={entry.product.name}
                          icon={entry.product.icon || 'gift'}
                          tone={entry.product.tone || 'blush'}
                          aspectClass="w-full h-full"
                          compact
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-stone-900">{entry.product.name}</p>
                        <p className="text-[10px] text-stone-500">
                          {entry.product.category || entry.product.builderCategory} • Qty: {entry.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-serif font-bold text-burgundy-950 text-sm">
                      {formatPrice(entry.product.price * entry.quantity, { isPlaceholder: entry.product.isPlaceholderPrice || !entry.product.price })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Handwritten Note Snippet */}
            <div className="p-4 rounded-2xl bg-[#FFFDF7] border border-[#EADFCB] text-xs">
              <span className="text-[10px] font-bold text-burgundy-900 uppercase tracking-wider block mb-1">
                Transcribed Card Message:
              </span>
              <p className="font-handwriting text-xl text-stone-800 italic">
                "{cardMessage}"
              </p>
            </div>

            {/* Full Price Breakdown */}
            <div className="pt-4 border-t border-blush-200 space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Products Subtotal ({totalItemCount} items):</span>
                <span>{formatPrice(itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Keepsake Box & Ribbon:</span>
                <span>{formatPrice(boxCost)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Calligraphy Card & Wrapping:</span>
                <span className="text-emerald-700 font-semibold">FREE</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Shipping:</span>
                <span>{shippingFee === 0 ? <strong className="text-emerald-700">FREE</strong> : formatPrice(shippingFee)}</span>
              </div>

              <div className="flex justify-between text-base font-bold text-burgundy-950 pt-3 border-t border-blush-200">
                <span>Grand Total:</span>
                <span className="font-serif text-2xl">{formatPrice(grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
            <button
              onClick={() => setCurrentStep(5)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3.5 rounded-2xl border border-blush-300 text-stone-700 text-xs font-semibold hover:bg-blush-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Edit Note</span>
            </button>

            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <button
                onClick={handleAddHamperToBag}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-burgundy-900 text-white font-bold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-luxe hover:scale-102 transition-all"
              >
                <ShoppingBag className="w-4 h-4 text-rosegold-light" />
                <span>Add Bespoke Hamper to Bag</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
