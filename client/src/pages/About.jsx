import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Heart, Gift, ShieldCheck, Box, ArrowRight } from 'lucide-react';
import editorialHero from '../assets/editorial-hero.jpg';
import editorialCustomGifting from '../assets/editorial-custom-gifting.jpg';
import { BRAND, FAQ_ITEMS } from '../data/catalog';

export default function About() {
  const values = [
    {
      title: 'Thoughtful Curation',
      desc: 'Every hamper and jewellery piece is paired intentionally so gifts feel cohesive, minimal, and personal.',
      icon: Gift,
    },
    {
      title: 'Keepsake Presentation',
      desc: 'Rigid gift boxes, soft ribbons, and careful layering turn the unboxing moment into part of the gift itself.',
      icon: Box,
    },
    {
      title: 'Warm Personal Notes',
      desc: 'Include a custom greeting message with your order. Selected packaging also supports tailored accents.',
      icon: Heart,
    },
    {
      title: 'Careful Pan-India Dispatch',
      desc: 'Delicate jewellery and hampers are cushioned securely for India-wide delivery across serviceable PIN codes.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 pb-20 animate-fadeIn">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#FAF0ED]/80 via-[#FFFDF9] to-white py-16 sm:py-24 border-b border-softgold-300/25 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <span className="text-[11px] uppercase tracking-[0.22em] font-medium text-softgold-700 block mb-3">
            About {BRAND.name}
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-burgundy-950 mb-4 leading-tight">
            “A little hamper, <br />
            <span className="italic text-burgundy-800 font-normal">a lot of hugs.”</span>
          </h1>
          <p className="text-stone-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Hampers &amp; Hugs is a minimal Indian gifting and jewellery brand created around a simple idea: the smallest thoughtful details often carry the biggest feelings.
          </p>
        </div>
      </section>

      {/* Brand Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[11px] font-medium text-softgold-700 tracking-[0.22em] uppercase">
              Our Philosophy
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950">
              Little things, thoughtfully put together
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              We bring together delicate everyday jewellery, curated ready-made hampers, and an interactive Build Your Own Hamper experience — making it effortless to put together something meaningful for birthdays, anniversaries, couples, and special occasions.
            </p>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Every product detail, price, and photo on this site is kept fully editable so the brand can grow transparently with real photography, honest personalisation eligibility, and verified customer stories.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/build-hamper"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-burgundy-900 text-white font-medium text-xs sm:text-sm hover:bg-burgundy-800 shadow-luxe transition-all"
              >
                <Sparkles className="w-4 h-4 text-softgold-200" />
                <span>Create Your Custom Gift</span>
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-burgundy-900 border border-softgold-300/60 text-xs sm:text-sm font-medium hover:bg-blush-50 transition-all"
              >
                <span>Explore Collection</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4 items-center">
            <div className="rounded-3xl overflow-hidden shadow-soft border-4 border-white aspect-[3/4]">
              <img
                src={editorialHero}
                alt="Hampers & Hugs blush gift box with burgundy velvet ribbon"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-3xl overflow-hidden shadow-soft border-4 border-white aspect-[4/3] mt-8">
              <img
                src={editorialCustomGifting}
                alt="Custom gift boxes, ribbons and wax seal stationery"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-[#FAF6EE]/75 py-16 border-y border-softgold-300/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[11px] uppercase font-medium tracking-[0.22em] text-softgold-700">
              What Guides Us
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy-950 mt-2">
              Our Gifting Principles
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map(({ title, desc, icon: Icon }) => (
              <div
                key={title}
                className="bg-white p-6 rounded-2xl border border-softgold-300/35 shadow-card space-y-3"
              >
                <div className="w-11 h-11 rounded-full bg-blush-100 text-burgundy-900 flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h3 className="font-serif font-semibold text-base text-burgundy-950">{title}</h3>
                <p className="text-xs text-stone-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick FAQ Preview */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <span className="text-[11px] uppercase font-medium tracking-[0.22em] text-softgold-700">
            Quick Answers
          </span>
          <h2 className="font-serif text-3xl font-semibold text-burgundy-950 mt-2">
            Common Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.slice(0, 4).map((f) => (
            <div
              key={f.q}
              className="p-5 sm:p-6 rounded-2xl bg-white border border-softgold-300/35 shadow-card space-y-1.5"
            >
              <h4 className="font-serif font-semibold text-sm sm:text-base text-burgundy-950">
                {f.q}
              </h4>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-8">
          <Link
            to="/faq"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-burgundy-900 hover:text-burgundy-700"
          >
            <span>View All FAQs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
