'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, X, Loader2, ArrowRight } from 'lucide-react';
import { useCart } from '@/lib/CartContext';
import { Product } from '@/lib/types';
import { formatPrice, getProductPrimaryImage, handleProductImageError } from '@/lib/utils';

export default function Header() {
  const router = useRouter();
  const { cartCount, setIsCartOpen } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<Product[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [searching, setSearching] = useState(false);
  const [hasCustomLogo, setHasCustomLogo] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const [navCategories, setNavCategories] = useState<Array<{ name: string; href: string }>>([
    { name: 'Tech', href: '/category/tech' },
    { name: 'Food', href: '/category/food' },
    { name: 'Clothing', href: '/category/clothing' },
    { name: 'Kids', href: '/category/kids' },
    { name: 'Home', href: '/category/home' },
    { name: 'Other', href: '/category/other' },
  ]);

  useEffect(() => {
    // Check if custom logo exists in /public/logo/logo.png
    fetch('/api/logo', { method: 'HEAD', cache: 'no-store' })
      .then(res => {
        if (res.ok) {
          setHasCustomLogo(true);
        }
      })
      .catch(() => {
        setHasCustomLogo(false);
      });

    // Dynamically load configured featured categories for the header navigation bar
    fetch('/api/header-categories')
      .then(r => r.json())
      .then(data => {
        if (data && Array.isArray(data.header_categories) && data.header_categories.length > 0) {
          setNavCategories(data.header_categories.map((c: any) => ({ name: c.name, href: `/category/${c.slug}` })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  // Close search overlay on Escape key or clicking outside
  useEffect(() => {
    if (!isSearchOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchOpen]);

  // Debounced live product search suggestions
  useEffect(() => {
    const q = searchQuery.trim();
    if (!isSearchOpen || q.length < 2) {
      setLiveResults([]);
      setLiveTotal(0);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(() => {
      fetch(`/api/products?search=${encodeURIComponent(q)}&limit=6&summary=true&sortBy=relevance`, {
        signal: controller.signal,
      })
        .then(res => res.json())
        .then(data => {
          if (data && Array.isArray(data.products)) {
            setLiveResults(data.products);
            setLiveTotal(typeof data.total === 'number' ? data.total : data.products.length);
          }
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') {
            setLiveResults([]);
            setLiveTotal(0);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
          }
        });
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, isSearchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="w-full bg-white sticky top-0 z-40">
      {/* 1. Header Area: White background, Large Centered Logo, Right Icons */}
      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between">
        
        {/* Left balance spacer */}
        <div className="w-20 sm:w-28 flex items-center justify-start" />

        {/* Centered Large Logo (Displays logo.png if present, otherwise fallback text "DREGITAL") */}
        <div className="absolute left-1/2 -translate-x-1/2 text-center flex items-center justify-center">
          <Link href="/" className="inline-flex items-center justify-center">
            {hasCustomLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/api/logo"
                alt="Store Logo"
                className="h-8 sm:h-12 md:h-14 w-auto max-w-[180px] sm:max-w-[260px] md:max-w-[320px] object-contain select-none"
                onError={() => setHasCustomLogo(false)}
              />
            ) : (
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-black uppercase select-none">
                DREGITAL
              </h1>
            )}
          </Link>
        </div>

        {/* Right side: Shopping Bag and Search icons */}
        <div className="w-20 sm:w-28 flex items-center justify-end gap-3 sm:gap-4">
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-1.5 text-black hover:opacity-70 transition-opacity focus:outline-hidden"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.6]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-black text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="p-1.5 text-black hover:opacity-70 transition-opacity focus:outline-hidden"
            aria-label="Search"
          >
            <Search className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.6]" />
          </button>
        </div>
      </div>

      {/* Expandable Search Overlay if active */}
      {isSearchOpen && (
        <div ref={searchBoxRef} className="relative w-full bg-neutral-100 border-t border-b border-neutral-200 py-3 px-4 z-50">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-2">
              <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search products, categories, SKU or Bangla keywords..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white pl-9 pr-8 py-2 border border-neutral-300 rounded text-sm text-black placeholder:text-neutral-400 focus:outline-hidden focus:border-black"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="bg-black text-white px-4 py-2 text-xs font-bold uppercase rounded hover:bg-neutral-800 shrink-0"
                >
                  Search
                </button>
              </form>
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 text-neutral-500 hover:text-black"
                aria-label="Close search"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Instant Live Search Results Dropdown */}
            {searchQuery.trim().length >= 2 && (
              <div className="mt-2 bg-white border border-neutral-200 rounded-lg shadow-lg overflow-hidden">
                {searching ? (
                  <div className="p-4 flex items-center justify-center gap-2 text-xs text-neutral-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching catalog...</span>
                  </div>
                ) : liveResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-neutral-500">
                    No matching products found for &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-neutral-100 max-h-[60vh] overflow-y-auto">
                      {liveResults.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-center gap-3 p-2.5 sm:p-3 hover:bg-neutral-50 transition-colors"
                        >
                          <div className="w-11 h-11 rounded bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getProductPrimaryImage(p)}
                              alt={p.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                              onError={handleProductImageError}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-neutral-900 truncate">
                              {p.name}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                              {p.category?.name && (
                                <span className="truncate">{p.category.name}</span>
                              )}
                              {p.stock_quantity <= 0 && (
                                <span className="text-red-600 font-semibold">Out of Stock</span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs sm:text-sm font-bold text-black shrink-0">
                            {formatPrice(p.price)}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const q = searchQuery.trim();
                        setIsSearchOpen(false);
                        router.push(`/shop?search=${encodeURIComponent(q)}`);
                      }}
                      className="w-full bg-neutral-50 hover:bg-neutral-100 border-t border-neutral-200 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>View all {liveTotal} results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Navigation Bar: Full-width black horizontal bar directly below the header */}
      <nav className="w-full bg-black text-white py-2.5 px-2 sm:px-4 border-b border-neutral-900">
        <div className="max-w-7xl mx-auto overflow-x-auto no-scrollbar">
          <div className="flex items-center min-w-max mx-auto justify-start md:justify-center whitespace-nowrap text-xs sm:text-sm font-normal tracking-wide px-2">
            {navCategories.map((cat, index) => (
              <React.Fragment key={cat.name}>
                <Link
                  href={cat.href}
                  className="px-2.5 sm:px-3.5 py-1 hover:text-neutral-300 transition-colors"
                >
                  {cat.name}
                </Link>
                {index < navCategories.length - 1 && (
                  <span className="text-white/40 select-none mx-0.5 sm:mx-1">|</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
