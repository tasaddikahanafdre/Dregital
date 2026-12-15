'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, X, Loader2, ArrowRight, User } from 'lucide-react';
import { getSupabaseAuthBrowserClient } from '@/lib/supabase';
import { useCart } from '@/lib/CartContext';
import { Product } from '@/lib/types';
import { formatPrice, getProductPrimaryImage, handleProductImageError } from '@/lib/utils';

interface SearchIndexItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  stock_quantity: number;
  image_url: string;
  categoryName: string;
  parentCategoryName: string;
  _normName?: string;
  _compactName?: string;
  _normCore?: string;
  _compactCore?: string;
}

let cachedClientSearchIndex: SearchIndexItem[] | null = null;
let searchIndexInFlight: Promise<SearchIndexItem[]> | null = null;

function normStr(s: string): string {
  return s.toLowerCase().replace(/[-_.,/()&+:;'"!?]+/g, ' ').replace(/\s+/g, ' ').trim();
}

async function ensureClientSearchIndex(): Promise<SearchIndexItem[]> {
  if (cachedClientSearchIndex) return cachedClientSearchIndex;
  if (searchIndexInFlight) return searchIndexInFlight;

  searchIndexInFlight = fetch('/api/products/search-index')
    .then(r => r.json())
    .then(data => {
      const items: SearchIndexItem[] = Array.isArray(data?.items) ? data.items : [];
      for (const it of items) {
        it._normName = normStr(it.name);
        it._compactName = it._normName.replace(/\s+/g, '');
        it._normCore = normStr(`${it.name} ${it.categoryName} ${it.parentCategoryName} ${it.sku}`);
        it._compactCore = it._normCore.replace(/\s+/g, '');
      }
      cachedClientSearchIndex = items;
      return items;
    })
    .catch(() => [])
    .finally(() => {
      searchIndexInFlight = null;
    });

  return searchIndexInFlight;
}

function searchLocalIndex(items: SearchIndexItem[], query: string): { results: Product[]; total: number } {
  const rawQ = query.trim().toLowerCase();
  const normQ = normStr(query);
  const compactQ = normQ.replace(/\s+/g, '');
  const tokens = normQ.split(' ').filter(Boolean);

  const scored: { item: SearchIndexItem; score: number }[] = [];
  for (const it of items) {
    let score = 0;
    const skuLower = it.sku.toLowerCase();
    if (skuLower === rawQ) score += 1000;
    else if (skuLower.includes(rawQ)) score += 500;

    if (it._normName!.includes(normQ)) {
      score += 400;
      if (it._normName!.startsWith(normQ)) score += 220;
    } else if (compactQ.length >= 3 && it._compactName!.includes(compactQ)) {
      score += 260;
    }

    if (tokens.length > 0) {
      if (tokens.every(t => it._normName!.includes(t))) {
        score += 180;
      } else if (tokens.every(t => it._normCore!.includes(t)) || (compactQ.length >= 3 && it._compactCore!.includes(compactQ))) {
        score += 100;
      }
    }

    if (score > 0) {
      if (it.stock_quantity > 0) score += 15;
      scored.push({ item: it, score });
    }
  }

  if (scored.length === 0 && tokens.length > 1) {
    const minHits = Math.max(1, Math.ceil(tokens.length / 2));
    for (const it of items) {
      const hits = tokens.filter(t => it._normCore!.includes(t)).length;
      if (hits >= minHits) {
        scored.push({ item: it, score: hits * 30 + (it.stock_quantity > 0 ? 5 : 0) });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 6).map(({ item }) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    sku: item.sku,
    price: item.price,
    stock_quantity: item.stock_quantity,
    low_stock_threshold: 5,
    is_active: true,
    is_featured: false,
    is_bestseller: false,
    image_url: item.image_url,
    category: item.categoryName ? { id: '', name: item.categoryName, slug: '', display_order: 0, is_active: true, is_featured: false } : null,
  })) as Product[];

  return { results: top, total: scored.length };
}

export default function Header() {
  const router = useRouter();
  const { cartCount, setIsCartOpen } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<Product[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [searching, setSearching] = useState(false);
  const [hasCustomLogo, setHasCustomLogo] = useState<boolean>(false);
  const [isCustomerSignedIn, setIsCustomerSignedIn] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const prefetchedProductSlugsRef = useRef<Set<string>>(new Set());

  const prefetchProduct = (slug: string) => {
    if (!slug || prefetchedProductSlugsRef.current.has(slug)) return;
    prefetchedProductSlugsRef.current.add(slug);
    router.prefetch(`/product/${slug}`);
  };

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

    // Check optional customer auth session in cookies cleanly
    const supabase = getSupabaseAuthBrowserClient();
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        setIsCustomerSignedIn(Boolean(data?.session?.user));
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      ensureClientSearchIndex();
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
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

  // Instant client-side search when index is cached; fast API fallback while warming
  useEffect(() => {
    const q = searchQuery.trim();
    if (!isSearchOpen || q.length < 2) {
      setLiveResults([]);
      setLiveTotal(0);
      setSearching(false);
      return;
    }

    if (cachedClientSearchIndex) {
      const { results, total } = searchLocalIndex(cachedClientSearchIndex, q);
      setLiveResults(results);
      setLiveTotal(total);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    ensureClientSearchIndex().then((items) => {
      if (cancelled) return;
      if (items.length > 0) {
        const { results, total } = searchLocalIndex(items, q);
        setLiveResults(results);
        setLiveTotal(total);
      }
      setSearching(false);
    });

    return () => {
      cancelled = true;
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
        <div className="w-24 sm:w-36 flex items-center justify-start" />

        {/* Centered Large Logo (Displays logo.png if present, otherwise fallback text "DREGITAL") */}
        <div className="absolute left-1/2 -translate-x-1/2 text-center flex items-center justify-center">
          <Link href="/" className="inline-flex items-center justify-center">
            {hasCustomLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/api/logo"
                alt="Store Logo"
                className="h-8 sm:h-12 md:h-14 w-auto max-w-[165px] sm:max-w-[260px] md:max-w-[320px] object-contain select-none"
                onError={() => setHasCustomLogo(false)}
              />
            ) : (
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-black uppercase select-none">
                DREGITAL
              </h1>
            )}
          </Link>
        </div>

        {/* Right side: Account, Shopping Bag and Search icons */}
        <div className="w-24 sm:w-36 flex items-center justify-end gap-1.5 sm:gap-3">
          <Link
            href="/account"
            className="relative p-1.5 text-black hover:opacity-70 transition-opacity focus:outline-hidden"
            aria-label="Account & Orders"
            title={isCustomerSignedIn ? 'My Account & Orders' : 'Account / Sign In (Optional)'}
          >
            <User className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.7]" />
            {isCustomerSignedIn && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
            )}
          </Link>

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
            onMouseEnter={() => ensureClientSearchIndex()}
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
                          onMouseEnter={() => prefetchProduct(p.slug)}
                          onTouchStart={() => prefetchProduct(p.slug)}
                          onFocus={() => prefetchProduct(p.slug)}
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
