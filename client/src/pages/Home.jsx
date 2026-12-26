import React, { useState, useEffect } from 'react';
import { apiUrl } from '../utils/api';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Check,
  Mail,
  Info,
} from 'lucide-react';

function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}
import editorialHero from '../assets/editorial-hero.jpg';
import editorialCustomGifting from '../assets/editorial-custom-gifting.jpg';
import MediaPlaceholder from '../components/MediaPlaceholder';
import ProductCard from '../components/ProductCard';
import {
  BRAND,
  CATEGORY_GROUPS,
  PLACEHOLDER_PRODUCTS,
  CUSTOMISATION_SERVICES,
  SAMPLE_TESTIMONIALS,
  INSTAGRAM_SLOTS,
} from '../data/catalog';

export default function Home() {
  const [liveHampers, setLiveHampers] = useState([]);
  const [liveJewellery, setLiveJewellery] = useState([]);
  const [usingLiveData, setUsingLiveData] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      try {
        const res = await fetch(apiUrl('/api/products?limit=40'));
        if (!res.ok) return;
        const data = await res.json();
        const products = data.products || [];
        if (!active || products.length === 0) return;

        // Only replace placeholder catalog with live API data if database actually returned items
        const hampers = products.filter((p) => p.isReadyMadeHamper);
        const jewellery = products.filter(
          (p) =>
            p.group === 'Jewellery' ||
            String(p.category || '').toLowerCase().includes('jewellery') ||
            ['Earrings', 'Rings', 'Pendant necklaces', 'Bracelets'].includes(p.builderCategory)
        );
        if (hampers.length > 0) setLiveHampers(hampers);
        if (jewellery.length > 0) setLiveJewellery(jewellery);
        setUsingLiveData(true);
      } catch {
        // Offline / Phase 1 preview mode seamlessly uses editable placeholder catalog
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const jewelleryShowcase =
    usingLiveData && liveJewellery.length > 0
      ? liveJewellery.slice(0, 8)
      : PLACEHOLDER_PRODUCTS.filter((p) => p.group === 'Jewellery').slice(0, 8);

  const hamperShowcase =
    usingLiveData && liveHampers.length > 0
      ? liveHampers.slice(0, 6)
      : PLACEHOLDER_PRODUCTS.filter((p) => p.group === 'Gift Hampers').slice(0, 6);

  return (
    <div className="overflow-x-clip">
      {/* ======================================================= */}
      {/* 1. HERO SECTION                                         */}
      {/* ======================================================= */}
      <section className="relative bg-gradient-to-b from-[#FAF0ED]/70 via-[#FFFDF9] to-[#FFFDF9] border-b border-softgold-300/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Editorial Copy */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left animate-fadeIn">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 border border-softgold-300/50 text-[11px] uppercase tracking-[0.2em] text-burgundy-800 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-softgold-500" />
                <span>{BRAND.tagline}</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl xl:text-[64px] font-semibold tracking-tight text-burgundy-950 leading-[1.08]">
                Little Things.
                <br />
                <span className="italic font-normal text-burgundy-800">Big Feelings.</span>
              </h1>

              <p className="text-sm sm:text-base text-stone-600 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Thoughtfully curated gift hampers and delicate everyday jewellery designed for heartfelt Indian gifting. Explore ready-made boxes or craft your own keepsake gift tailored to the occasion and your budget.
              </p>

              {/* Required Primary & Secondary CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  to="/shop"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-burgundy-900 hover:bg-burgundy-800 text-white text-sm font-medium tracking-wide shadow-luxe transition-all hover:-translate-y-0.5 group"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/build-hamper"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-blush-100 text-burgundy-900 text-sm font-medium border border-softgold-300/70 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-softgold-600" />
                  <span>Create Your Custom Gift</span>
                </Link>
              </div>

              {/* Honest Brand Highlights (no fake sales counts or fabricated ratings) */}
              <div className="pt-6 mt-4 border-t border-softgold-300/30 grid grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0 text-left">
                <div>
                  <p className="font-serif text-sm sm:text-base font-semibold text-burgundy-950">
                    Pan-India
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">Careful delivery</p>
                </div>
                <div className="border-l border-softgold-300/30 pl-4">
                  <p className="font-serif text-sm sm:text-base font-semibold text-burgundy-950">
                    INR (₹)
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">Transparent totals</p>
                </div>
                <div className="border-l border-softgold-300/30 pl-4">
                  <p className="font-serif text-sm sm:text-base font-semibold text-burgundy-950">
                    Custom Boxes
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">Built to your budget</p>
                </div>
              </div>
            </div>

            {/* Editorial Hero Imagery */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-md lg:max-w-[500px]">
                {/* Soft offset frame accent */}
                <div className="hidden sm:block absolute -inset-3 rounded-[2rem] border border-softgold-300/40 pointer-events-none" />

                <div className="relative rounded-[1.75rem] overflow-hidden shadow-luxe border-4 border-white bg-blush-100 aspect-[3/4]">
                  <img
                    src={editorialHero}
                    alt="Hampers & Hugs blush keepsake gift box with burgundy velvet ribbon and wax-sealed cotton card"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-burgundy-950/75 via-burgundy-950/20 to-transparent p-6 sm:p-7 text-white">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-softgold-200 font-medium block">
                      Curated Gifting &amp; Jewellery
                    </span>
                    <p className="font-serif text-xl sm:text-2xl font-normal mt-1">
                      Wrapped with warmth, sealed with care.
                    </p>
                  </div>
                </div>

                {/* Minimal Editorial Caption Tag */}
                <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 -left-6 bg-white/95 backdrop-blur-md px-5 py-3.5 rounded-2xl shadow-soft border border-softgold-300/45">
                  <div className="w-9 h-9 rounded-full bg-blush-100 text-burgundy-900 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" strokeWidth={1.6} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-burgundy-950">Personalised Notes</p>
                    <p className="text-[11px] text-stone-500">Add a heartfelt card message</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================= */}
      {/* 2. FEATURED CATEGORIES                                  */}
      {/* ======================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
            Discover the Edit
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-burgundy-950 mt-2">
            Featured Categories
          </h2>
          <p className="text-sm text-stone-600 mt-3 leading-relaxed">
            Explore our three core collections — designed to shine individually or come together inside a custom hamper.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {CATEGORY_GROUPS.map((group) => (
            <Link
              key={group.id}
              to={group.path}
              className="group flex flex-col bg-white rounded-3xl overflow-hidden border border-softgold-300/35 hover:border-burgundy-300 shadow-card hover:shadow-soft transition-all duration-300"
            >
              <MediaPlaceholder
                label={group.name}
                sublabel={`${group.subcategories.length} subcategories`}
                icon={group.icon}
                tone={group.tone}
                aspectClass="aspect-[4/3]"
              />
              <div className="p-6 flex flex-col flex-grow">
                <h3 className="font-serif text-2xl font-semibold text-burgundy-950 group-hover:text-burgundy-700 transition-colors">
                  {group.name}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed flex-grow">
                  {group.tagline}
                </p>

                {/* Subcategory Chips */}
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {group.subcategories.slice(0, 4).map((sub) => (
                    <span
                      key={sub}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-cream-100 text-stone-600 border border-softgold-300/30"
                    >
                      {sub}
                    </span>
                  ))}
                  {group.subcategories.length > 4 && (
                    <span className="text-[10px] px-2.5 py-1 rounded-full bg-blush-50 text-burgundy-800">
                      +{group.subcategories.length - 4} more
                    </span>
                  )}
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-burgundy-900 group-hover:gap-2.5 transition-all">
                  <span>Browse {group.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ======================================================= */}
      {/* 3. BEST-SELLING JEWELLERY                               */}
      {/* ======================================================= */}
      <section className="bg-[#FAF6EE]/65 border-y border-softgold-300/25 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
                Delicate Keepsakes
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950 mt-2">
                Best-Selling Jewellery
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-2 max-w-xl">
                Featured jewellery categories awaiting owner photography and final INR pricing — ready to update seamlessly via the Admin Dashboard.
              </p>
            </div>

            <Link
              to="/jewellery"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-burgundy-900 hover:text-burgundy-700 whitespace-nowrap"
            >
              <span>View All Jewellery</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {jewelleryShowcase.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>

          <p className="mt-8 text-[11px] text-stone-500 flex items-center justify-center sm:justify-start gap-2">
            <Info className="w-3.5 h-3.5 text-softgold-600 shrink-0" />
            <span>
              Jewellery slots display editable placeholders until real owner photos and confirmed prices are uploaded. Not all jewellery items support engraving or personalisation.
            </span>
          </p>
        </div>
      </section>

      {/* ======================================================= */}
      {/* 4. READY-MADE HAMPERS                                   */}
      {/* ======================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
              Effortless Celebrations
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950 mt-2">
              Ready-Made Hampers
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 max-w-xl">
              Curated gift boxes for birthdays, anniversaries, couples, jewellery lovers, and special occasions.
            </p>
          </div>

          <Link
            to="/hampers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-burgundy-900 hover:text-burgundy-700 whitespace-nowrap"
          >
            <span>Explore All Hampers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {hamperShowcase.map((hamper) => (
            <ProductCard key={hamper._id} product={hamper} />
          ))}
        </div>
      </section>

      {/* ======================================================= */}
      {/* 5. CUSTOM GIFTING & BUILD YOUR OWN HAMPER               */}
      {/* ======================================================= */}
      <section className="bg-burgundy-900 text-cream-50 py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blush-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-softgold-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Image Side */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden border border-softgold-300/25 shadow-2xl aspect-[4/3]">
                <img
                  src={editorialCustomGifting}
                  alt="Custom gift boxes, burgundy and gold satin ribbons, wax seal envelope and cotton stationery"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4 text-center">
                {[
                  { step: '01', label: 'Pick Box & Budget' },
                  { step: '02', label: 'Add Your Picks' },
                  { step: '03', label: 'Note & Preview' },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="rounded-2xl bg-white/5 border border-white/10 py-3 px-2"
                  >
                    <span className="font-serif text-sm text-softgold-300 block">{s.step}</span>
                    <span className="text-[11px] text-cream-200">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Content Side */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-softgold-200 font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Custom Gifting Studio</span>
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold mt-2 leading-tight text-white">
                  Build Your Own Hamper
                </h2>
                <p className="text-sm text-cream-200/90 mt-3 max-w-2xl leading-relaxed">
                  Select your gift box, handpick available jewellery and accessories, adjust quantities, add a greeting card with your personal message, choose the occasion and budget, and preview your hamper with live INR pricing.
                </p>
              </div>

              {/* 6 Customisation Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {CUSTOMISATION_SERVICES.map((service) => (
                  <div
                    key={service.title}
                    className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-softgold-300 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-serif text-sm font-medium text-white">
                          {service.title}
                        </h3>
                        <p className="text-[11px] text-cream-200/80 mt-1 leading-relaxed">
                          {service.description}
                        </p>
                        <span className="inline-block mt-1.5 text-[10px] tracking-wider uppercase text-softgold-200/90">
                          {service.availability}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3.5 pt-2">
                <Link
                  to="/build-hamper"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-cream-50 hover:bg-softgold-100 text-burgundy-950 text-sm font-semibold transition-all"
                >
                  <span>Create Your Custom Gift</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact?inquiry=Bulk%20Corporate%20Gifting"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-all"
                >
                  <span>Enquire for Bulk Gifting</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================= */}
      {/* 6. TESTIMONIALS (CLEARLY LABELLED SAMPLE CONTENT)       */}
      {/* ======================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-softgold-100 text-softgold-700 border border-softgold-300/50 text-[10px] uppercase tracking-[0.18em] font-semibold mb-3">
            <Info className="w-3 h-3" />
            <span>Sample Content — Replace with Verified Reviews</span>
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950">
            Customer Notes
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-2">
            These clearly labelled preview cards show where verified customer feedback will appear after launch. No fabricated reviews or ratings are displayed.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((sample) => (
            <div
              key={sample.id}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-dashed border-softgold-400/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-softgold-700 bg-softgold-50 px-2.5 py-1 rounded-full">
                    {sample.label}
                  </span>
                  <span className="text-[10px] text-stone-400">{sample.occasion}</span>
                </div>
                <p className="font-serif italic text-sm sm:text-base text-stone-600 leading-relaxed">
                  “{sample.quote}”
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-softgold-300/25 flex items-center justify-between text-xs">
                <span className="font-medium text-burgundy-900">{sample.author}</span>
                <span className="text-stone-400">{sample.location}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================= */}
      {/* 7. INSTAGRAM SECTION                                    */}
      {/* ======================================================= */}
      <section className="bg-[#FAF0ED]/60 border-t border-softgold-300/25 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700">
                Follow Along
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950 mt-2">
                {BRAND.instagramHandle}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1.5">
                Preview slots reserved for real Instagram posts, unboxing reels, and new jewellery drops.
              </p>
            </div>
            <a
              href={BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-softgold-300/60 text-xs font-medium text-burgundy-900 hover:bg-burgundy-900 hover:text-white transition-colors self-start sm:self-auto"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>Follow on Instagram</span>
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {INSTAGRAM_SLOTS.map((slot) => (
              <a
                key={slot.id}
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-2xl overflow-hidden border border-softgold-300/35 hover:border-burgundy-300 transition-all"
              >
                <MediaPlaceholder
                  label={slot.label}
                  icon={slot.icon}
                  tone={slot.tone}
                  aspectClass="aspect-square"
                  compact
                />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
