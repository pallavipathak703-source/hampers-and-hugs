import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag, Menu, X, ShieldCheck, User, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { BRAND } from '../data/catalog';

function BrandMark() {
  return (
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-softgold-400/60 bg-blush-50 text-burgundy-900 font-serif text-xs font-semibold tracking-tight shrink-0">
      H&amp;H
    </span>
  );
}

export default function Navbar() {
  const { itemCount } = useCart();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Jewellery', path: '/jewellery' },
    { name: 'Gift Hampers', path: '/hampers' },
    { name: 'Shop All', path: '/shop' },
    { name: 'Build a Hamper', path: '/build-hamper', highlight: true },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFFDF9]/95 backdrop-blur-md border-b border-softgold-300/30 transition-all duration-300">
      {/* Refined Announcement Bar */}
      <div className="bg-burgundy-900 text-cream-100 text-[11px] sm:text-xs py-2 px-4 text-center tracking-[0.12em] uppercase font-normal">
        <span>
          India-Wide Delivery &nbsp;·&nbsp; Custom Gift Hampers &amp; Jewellery &nbsp;·&nbsp; Personalised Notes Available
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Mobile Menu Toggle */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="p-2 rounded-xl text-burgundy-900 hover:bg-blush-100 transition-colors focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <BrandMark />
            <div className="flex flex-col leading-none">
              <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-burgundy-900 group-hover:text-burgundy-700 transition-colors">
                {BRAND.name}
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-[0.16em] uppercase text-softgold-700 mt-1">
                {BRAND.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5" aria-label="Primary">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  link.highlight
                    ? `inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium tracking-wide transition-all ml-1 ${
                        isActive
                          ? 'bg-burgundy-900 text-white shadow-sm'
                          : 'bg-blush-100 text-burgundy-900 hover:bg-burgundy-900 hover:text-white border border-softgold-300/60'
                      }`
                    : `px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'text-burgundy-900 font-semibold underline decoration-softgold-500 decoration-1 underline-offset-8'
                          : 'text-stone-700 hover:text-burgundy-900'
                      }`
                }
              >
                {link.highlight && <Sparkles className="w-3.5 h-3.5" />}
                <span>{link.name}</span>
              </NavLink>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-blush-50 text-burgundy-900 border border-softgold-300/60 hover:bg-blush-100 transition-colors"
                title="Admin Dashboard"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy-800" />
                <span>Admin</span>
              </Link>
            ) : (
              <Link
                to="/admin/login"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-stone-600 hover:text-burgundy-900 hover:bg-blush-100 transition-colors"
                title="Admin Login"
                aria-label="Admin login"
              >
                <User className="w-4 h-4" />
              </Link>
            )}

            <Link
              to="/cart"
              className="relative flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-softgold-300/60 text-burgundy-900 hover:bg-blush-50 transition-all group"
              aria-label={`Shopping bag with ${itemCount} items`}
            >
              <ShoppingBag className="w-4 h-4 text-burgundy-900 group-hover:scale-105 transition-transform" />
              <span className="hidden sm:inline text-xs font-medium tracking-wide">Bag</span>
              <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-semibold text-white bg-burgundy-900 rounded-full">
                {itemCount}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-softgold-300/30 bg-[#FFFDF9] px-4 pt-3 pb-6 space-y-1.5 shadow-lg animate-fadeIn">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                link.highlight
                  ? `flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-sm mt-2 ${
                      isActive
                        ? 'bg-burgundy-900 text-white'
                        : 'bg-blush-100 text-burgundy-900 border border-softgold-300/60'
                    }`
                  : `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-blush-50 text-burgundy-900 font-semibold'
                        : 'text-stone-700 hover:bg-blush-50'
                    }`
              }
            >
              {link.highlight && <Sparkles className="w-4 h-4" />}
              <span>{link.name}</span>
            </NavLink>
          ))}

          <div className="pt-3 mt-3 border-t border-softgold-300/30 flex items-center justify-between px-2">
            <Link
              to="/faq"
              onClick={() => setMobileMenuOpen(false)}
              className="text-xs text-stone-600 hover:text-burgundy-900 py-1.5"
            >
              FAQ &amp; Policies
            </Link>
            <Link
              to={isAuthenticated ? '/admin' : '/admin/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="text-xs text-stone-600 hover:text-burgundy-900 py-1.5 flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Admin Dashboard' : 'Admin Portal'}</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
