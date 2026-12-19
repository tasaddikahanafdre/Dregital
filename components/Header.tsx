'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, X, Loader2, ArrowRight, History, Sparkles, Tag, Plus } from 'lucide-react';
import { useCart } from '@/lib/CartContext';
import { Product } from '@/lib/types';
import { formatPrice, getProductPrimaryImage, handleProductImageError } from '@/lib/utils';
import {
  normalizeSearchStr,
  stemWord,
  scoreSearchCandidate,
  buildFuzzyTokenMap,
  SearchableFields,
} from '@/lib/search';

interface SearchIndexItem extends SearchableFields {
  id: string;
  name: string;
  slug: string;
  sku: string;
  model_number: string;
  price: number;
  original_price?: number | null;
  stock_quantity: number;
  image_url: string;
  categoryName: string;
  categorySlug: string;
  parentCategoryName: string;
  parentCategorySlug: string;
}

interface SearchCategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface CachedSearchBundle {
  items: SearchIndexItem[];
  categories: SearchCategoryItem[];
  vocab: Set<string>;
}

const RECENT_SEARCHES_KEY = 'dregital_recent_searches';
const POPULAR_SEARCHES = [
  'Smart Watch',
  'Earbuds',
  'LED Lamp',
  'Travel Bag',
  'Mini Fan',
  'Power Bank',
  'Vacuum Flask',
];

let cachedClientSearchBundle: CachedSearchBundle | null = null;
let searchIndexInFlight: Promise<CachedSearchBundle> | null = null;

async function ensureClientSearchIndex(): Promise<CachedSearchBundle> {
  if (cachedClientSearchBundle) return cachedClientSearchBundle;
  if (searchIndexInFlight) return searchIndexInFlight;

  searchIndexInFlight = fetch('/api/products/search-index')
    .then(r => r.json())
    .then(data => {
      const rawItems: any[] = Array.isArray(data?.items) ? data.items : [];
      const categories: SearchCategoryItem[] = Array.isArray(data?.categories) ? data.categories : [];
      const vocab = new Set<string>();

      const items: SearchIndexItem[] = rawItems.map(it => {
        const nameNorm = normalizeSearchStr(it.name || '');
        const coreNorm = normalizeSearchStr(
          `${it.name || ''} ${it.categoryName || ''} ${it.parentCategoryName || ''} ${it.sku || ''} ${it.model_number || ''}`
        );
        for (const w of coreNorm.split(' ').filter(Boolean)) {
          if (w.length >= 3) {
            vocab.add(w);
            vocab.add(stemWord(w));
          }
        }
        return {
          ...it,
          skuLower: (it.sku || '').toLowerCase(),
          modelLower: (it.model_number || '').toLowerCase(),
          nameLower: (it.name || '').toLowerCase(),
          nameNorm,
          nameCompact: nameNorm.replace(/\s+/g, ''),
          nameWords: new Set(nameNorm.split(' ').filter(Boolean)),
          coreNorm,
          coreCompact: coreNorm.replace(/\s+/g, ''),
          fullNorm: coreNorm,
        };
      });

      const bundle = { items, categories, vocab };
      cachedClientSearchBundle = bundle;
      return bundle;
    })
    .catch(() => ({ items: [], categories: [], vocab: new Set<string>() }))
    .finally(() => {
      searchIndexInFlight = null;
    });

  return searchIndexInFlight;
}

function searchLocalIndex(
  bundle: CachedSearchBundle,
  query: string
): {
  results: Product[];
  total: number;
  matchedCategories: SearchCategoryItem[];
  didYouMean: string | null;
} {
  const { items, categories, vocab } = bundle;
  const rawQ = query.trim().toLowerCase();
  const normQ = normalizeSearchStr(query);
  const compactQ = normQ.replace(/\s+/g, '');
  const tokens = normQ.split(' ').filter(Boolean);
  const { map: fuzzyMap, correctedQuery } = buildFuzzyTokenMap(tokens, vocab);

  // Match up to 3 relevant categories
  const matchedCategories = categories
    .filter(c => {
      const cname = normalizeSearchStr(c.name);
      return tokens.some(tok => {
        const fuzzy = fuzzyMap.get(tok);
        return cname.includes(tok) || cname.includes(stemWord(tok)) || (fuzzy ? cname.includes(fuzzy) : false);
      });
    })
    .slice(0, 3);

  const scored: { item: SearchIndexItem; score: number }[] = [];
  for (const it of items) {
    const { score } = scoreSearchCandidate(it, rawQ, normQ, compactQ, tokens, it.stock_quantity);
    if (score > 0) scored.push({ item: it, score });
  }

  let didYouMean: string | null = null;

  // Typo rescue pass
  if (scored.length === 0 && fuzzyMap.size > 0) {
    for (const it of items) {
      const { score } = scoreSearchCandidate(it, rawQ, normQ, compactQ, tokens, it.stock_quantity, fuzzyMap);
      if (score > 0) scored.push({ item: it, score });
    }
    if (scored.length > 0 && correctedQuery) {
      didYouMean = correctedQuery;
    }
  }

  // Multi-word partial fallback
  if (scored.length === 0 && tokens.length > 1) {
    const minHits = Math.max(1, Math.ceil(tokens.length / 2));
    for (const it of items) {
      const hits = tokens.filter(t => {
        const fw = fuzzyMap.get(t);
        return it.coreNorm.includes(t) || it.coreNorm.includes(stemWord(t)) || (fw ? it.coreNorm.includes(fw) : false);
      }).length;
      if (hits >= minHits) {
        scored.push({ item: it, score: hits * 30 + (it.stock_quantity > 0 ? 5 : 0) });
      }
    }
    if (scored.length > 0 && correctedQuery) {
      didYouMean = correctedQuery;
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 8).map(({ item }) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    sku: item.sku,
    price: item.price,
    original_price: item.original_price || null,
    stock_quantity: item.stock_quantity,
    low_stock_threshold: 5,
    is_active: true,
    is_featured: false,
    is_bestseller: false,
    image_url: item.image_url,
    category: item.categoryName
      ? { id: '', name: item.categoryName, slug: item.categorySlug || '', display_order: 0, is_active: true, is_featured: false }
      : null,
  })) as Product[];

  return { results: top, total: scored.length, matchedCategories, didYouMean };
}

function renderHighlightedTitle(text: string, query: string) {
  const tokens = Array.from(
    new Set(
      normalizeSearchStr(query)
        .split(' ')
        .flatMap(t => [t, stemWord(t)])
        .filter(t => t.length >= 2)
    )
  );
  if (tokens.length === 0) return text;
  const escaped = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="bg-amber-200/75 text-black px-0.5 rounded-xs font-bold">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function Header() {
  const router = useRouter();
  const { cartCount, setIsCartOpen, addToCart } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<Product[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [matchedCategories, setMatchedCategories] = useState<SearchCategoryItem[]>([]);
  const [didYouMean, setDidYouMean] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [hasCustomLogo, setHasCustomLogo] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const prefetchedProductSlugsRef = useRef<Set<string>>(new Set());

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2 || typeof window === 'undefined') return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {}
  };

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

    // Load saved recent searches from localStorage
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentSearches(parsed.slice(0, 6));
      }
    } catch {}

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
    setSelectedIdx(-1);
    if (!isSearchOpen || q.length < 2) {
      setLiveResults([]);
      setLiveTotal(0);
      setMatchedCategories([]);
      setDidYouMean(null);
      setSearching(false);
      return;
    }

    if (cachedClientSearchBundle) {
      const { results, total, matchedCategories: cats, didYouMean: dym } = searchLocalIndex(cachedClientSearchBundle, q);
      setLiveResults(results);
      setLiveTotal(total);
      setMatchedCategories(cats);
      setDidYouMean(dym);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    ensureClientSearchIndex().then((bundle) => {
      if (cancelled) return;
      if (bundle.items.length > 0) {
        const { results, total, matchedCategories: cats, didYouMean: dym } = searchLocalIndex(bundle, q);
        setLiveResults(results);
        setLiveTotal(total);
        setMatchedCategories(cats);
        setDidYouMean(dym);
      }
      setSearching(false);
    });

    return () => {
      cancelled = true;
    };
  }, [searchQuery, isSearchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIdx >= 0 && liveResults[selectedIdx]) {
      const target = liveResults[selectedIdx];
      saveRecentSearch(searchQuery.trim());
      setIsSearchOpen(false);
      router.push(`/product/${target.slug}`);
      return;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      saveRecentSearch(q);
      setIsSearchOpen(false);
      router.push(`/shop?search=${encodeURIComponent(q)}`);
    }
  };

  const handleSearchInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (liveResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx(prev => (prev + 1) % liveResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx(prev => (prev <= 0 ? liveResults.length - 1 : prev - 1));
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
                    onKeyDown={handleSearchInputKeyDown}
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

            {/* Quick Recent & Popular Suggestions when query is empty/short */}
            {searchQuery.trim().length < 2 && (
              <div className="mt-2 bg-white border border-neutral-200 rounded-lg shadow-lg p-3.5 space-y-3">
                {recentSearches.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                      <span className="flex items-center gap-1">
                        <History className="w-3 h-3" /> Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[10px] font-semibold text-neutral-400 hover:text-black"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setSearchQuery(term)}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-black hover:text-white rounded-full text-xs text-neutral-700 transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                    <Sparkles className="w-3 h-3" /> Popular Searches
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="px-2.5 py-1 border border-neutral-200 hover:border-black hover:bg-neutral-50 rounded-full text-xs text-neutral-800 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                    <Link
                      href="/deal/dregital-mega-sale"
                      onClick={() => setIsSearchOpen(false)}
                      className="px-2.5 py-1 bg-red-50 border border-red-200 text-red-700 hover:bg-red-600 hover:text-white rounded-full text-xs font-semibold transition-colors"
                    >
                      Mega Sale Deals
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Instant Live Search Results Dropdown */}
            {searchQuery.trim().length >= 2 && (
              <div className="mt-2 bg-white border border-neutral-200 rounded-lg shadow-lg overflow-hidden">
                {searching ? (
                  <div className="p-4 flex items-center justify-center gap-2 text-xs text-neutral-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching catalog...</span>
                  </div>
                ) : liveResults.length === 0 ? (
                  <div className="p-5 text-center space-y-3">
                    <p className="text-xs text-neutral-500">
                      No matching products found for &ldquo;{searchQuery.trim()}&rdquo;. Try one of these:
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {POPULAR_SEARCHES.slice(0, 5).map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setSearchQuery(term)}
                          className="px-2.5 py-1 bg-neutral-100 hover:bg-black hover:text-white rounded-full text-xs text-neutral-700 transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Fuzzy Correction & Matching Categories Bar */}
                    {(didYouMean || matchedCategories.length > 0) && (
                      <div className="px-3 py-2 bg-neutral-50 border-b border-neutral-200 space-y-1.5">
                        {didYouMean && (
                          <p className="text-[11px] text-neutral-600">
                            Showing closest matches for{' '}
                            <button
                              type="button"
                              onClick={() => setSearchQuery(didYouMean)}
                              className="font-bold text-black underline hover:no-underline cursor-pointer"
                            >
                              {didYouMean}
                            </button>
                          </p>
                        )}
                        {matchedCategories.length > 0 && (
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                              <Tag className="w-3 h-3" /> Categories:
                            </span>
                            {matchedCategories.map((cat) => (
                              <Link
                                key={cat.id}
                                href={`/category/${cat.slug}`}
                                onClick={() => setIsSearchOpen(false)}
                                className="px-2 py-0.5 bg-white border border-neutral-200 hover:border-black rounded text-[11px] font-semibold text-neutral-800 transition-colors"
                              >
                                {cat.name} →
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="divide-y divide-neutral-100 max-h-[60vh] overflow-y-auto">
                      {liveResults.map((p, idx) => {
                        const isHighlighted = idx === selectedIdx;
                        const hasDiscount = Boolean(p.original_price && p.original_price > p.price);
                        const discountPct = hasDiscount
                          ? Math.round(((p.original_price! - p.price) / p.original_price!) * 100)
                          : 0;
                        return (
                          <div
                            key={p.id}
                            className={`flex items-center gap-2.5 p-2.5 sm:p-3 transition-colors ${
                              isHighlighted ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                            }`}
                          >
                            <Link
                              href={`/product/${p.slug}`}
                              onMouseEnter={() => {
                                setSelectedIdx(idx);
                                prefetchProduct(p.slug);
                              }}
                              onTouchStart={() => prefetchProduct(p.slug)}
                              onFocus={() => prefetchProduct(p.slug)}
                              onClick={() => {
                                saveRecentSearch(searchQuery.trim());
                                setIsSearchOpen(false);
                              }}
                              className="flex items-center gap-3 flex-1 min-w-0"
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
                                  {renderHighlightedTitle(p.name, didYouMean || searchQuery)}
                                </p>
                                <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                                  {p.category?.name && (
                                    <span className="truncate">{p.category.name}</span>
                                  )}
                                  {discountPct > 0 && (
                                    <span className="px-1.5 py-0.2 bg-red-50 text-red-600 font-bold rounded text-[10px]">
                                      -{discountPct}%
                                    </span>
                                  )}
                                  {p.stock_quantity <= 0 && (
                                    <span className="text-red-600 font-semibold">Out of Stock</span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs sm:text-sm font-bold text-black block">
                                  {formatPrice(p.price)}
                                </span>
                                {hasDiscount && (
                                  <span className="text-[10px] text-neutral-400 line-through block leading-none">
                                    {formatPrice(p.original_price!)}
                                  </span>
                                )}
                              </div>
                            </Link>

                            {p.stock_quantity > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  addToCart(p, 1);
                                }}
                                title="Quick Add to Bag"
                                aria-label={`Add ${p.name} to bag`}
                                className="p-2 rounded-lg border border-neutral-200 hover:border-black hover:bg-black hover:text-white text-neutral-700 transition-colors shrink-0 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const q = (didYouMean || searchQuery).trim();
                        saveRecentSearch(q);
                        setIsSearchOpen(false);
                        router.push(`/shop?search=${encodeURIComponent(q)}`);
                      }}
                      className="w-full bg-neutral-50 hover:bg-neutral-100 border-t border-neutral-200 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>View all {liveTotal} results for &ldquo;{(didYouMean || searchQuery).trim()}&rdquo;</span>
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
