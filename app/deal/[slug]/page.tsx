'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import {
  Flame,
  ShoppingBag,
  ChevronRight,
  Check,
  ArrowLeft,
  AlertCircle,
  Search,
  Truck,
  X,
  Loader2,
} from 'lucide-react';
import { useCart } from '@/lib/CartContext';
import { formatPrice, getProductPrimaryImage, handleProductImageError } from '@/lib/utils';
import { DealPage, Product } from '@/lib/types';
import DealProductModal, { DealModalItem } from '@/components/DealProductModal';

interface ResolvedDealProduct {
  product_id: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  deal_price: number;
  original_price: number;
  savings: number;
  discount_percent: number;
  discount_badge: string;
  product: Product;
}

interface DealCategoryChip {
  id: string;
  name: string;
  slug: string;
}

interface DealPageData extends DealPage {
  total_deal_products?: number;
  total_products?: number;
  has_more?: boolean;
  categories?: DealCategoryChip[];
  resolved_products: ResolvedDealProduct[];
}

const PAGE_SIZE = 35;

export default function StorefrontDealPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { addToCart, dealItemsCount, dealsUntilFreeDhakaDelivery } = useCart();

  const [deal, setDeal] = useState<DealPageData | null>(null);
  const [products, setProducts] = useState<ResolvedDealProduct[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [categories, setCategories] = useState<DealCategoryChip[]>([]);

  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [selectedDealItem, setSelectedDealItem] = useState<DealModalItem | null>(null);

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  const fetchDealSlice = useCallback(
    async (offsetVal: number, append: boolean, searchVal: string, categoryVal: string) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        const qs = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offsetVal),
        });
        if (searchVal) qs.set('search', searchVal);
        if (categoryVal) qs.set('category', categoryVal);

        const res = await fetch(`/api/deals/${slug}?${qs.toString()}`);
        if (!res.ok) throw new Error('Deal not found or inactive');
        const data: DealPageData = await res.json();
        if ((data as any).error) throw new Error((data as any).error);

        setDeal(data);
        setTotalProducts(data.total_products ?? data.resolved_products?.length ?? 0);
        setHasMore(Boolean(data.has_more));
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
        setProducts((prev) =>
          append ? [...prev, ...(data.resolved_products || [])] : (data.resolved_products || [])
        );
      } catch (err: any) {
        if (!append) {
          setError(err.message || 'Deal page not found');
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    fetchDealSlice(0, false, activeSearch, activeCategory);
  }, [fetchDealSlice, activeSearch, activeCategory]);

  // Debounce search input slightly for smooth typing
  useEffect(() => {
    const t = setTimeout(() => {
      setActiveSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Live countdown timer calculation
  useEffect(() => {
    if (!deal?.end_date) return;

    const timer = setInterval(() => {
      const difference = +new Date(deal.end_date!) - +new Date();
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      } else {
        setTimeLeft(null);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [deal?.end_date]);

  const handleAddDealItem = (dp: ResolvedDealProduct) => {
    addToCart(
      dp.product,
      1,
      null,
      undefined,
      {
        deal_id: deal!.id,
        deal_slug: deal!.slug,
        deal_title: deal!.title,
        deal_price: dp.deal_price,
        original_price: dp.original_price,
        discount_text: dp.discount_badge,
      }
    );

    setAddedIds((prev) => ({ ...prev, [dp.product_id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [dp.product_id]: false }));
    }, 2000);
  };

  if (loading && !deal) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Loading Deal Showcase...</p>
        </div>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="min-h-screen bg-white max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center mx-auto text-neutral-400">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-black uppercase tracking-tight">Deal Not Available</h1>
        <p className="text-xs text-neutral-500 leading-relaxed">
          This promotional campaign may have ended or the URL has changed. Explore our full catalog for more genuine tech and lifestyle essentials.
        </p>
        <div className="pt-2">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-black text-white text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue to Store</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-black pb-20">
      {/* 1. Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 text-xs text-neutral-400 flex items-center gap-2 border-b border-neutral-100">
        <Link href="/" className="hover:text-black uppercase tracking-wider">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-neutral-500 uppercase tracking-wider">Deals</span>
        <ChevronRight className="w-3 h-3" />
        <span className="text-black font-semibold uppercase tracking-wider">{deal.title}</span>
      </div>

      {/* 2. Hero Promotional Deal Banner */}
      <div className="w-full bg-black text-white py-10 sm:py-16 px-4 relative overflow-hidden">
        <div className="max-w-5xl mx-auto text-center space-y-4 relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-black uppercase tracking-widest shadow-md">
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>{deal.badge_text || 'EXCLUSIVE PROMOTIONAL DEAL'}</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white max-w-3xl mx-auto">
            {deal.title}
          </h1>

          {/* Subtitle / Description */}
          {deal.subtitle && (
            <p className="text-sm sm:text-base text-neutral-300 font-medium max-w-2xl mx-auto">
              {deal.subtitle}
            </p>
          )}

          {deal.description && (
            <p className="text-xs text-neutral-400 font-light max-w-2xl mx-auto leading-relaxed">
              {deal.description}
            </p>
          )}

          {/* Free Dhaka Delivery Deal Callout */}
          <div className="pt-1 flex justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-950/90 border border-emerald-700/70 text-emerald-200 text-xs font-semibold">
              <Truck className="w-4 h-4 text-emerald-400 shrink-0" />
              {dealItemsCount >= 3 ? (
                <span>FREE Dhaka Delivery Unlocked ({dealItemsCount} deal items in bag)!</span>
              ) : dealItemsCount > 0 ? (
                <span>
                  Buy <strong>3+ Deal Products</strong> = <strong>FREE Delivery in Dhaka</strong> ({dealsUntilFreeDhakaDelivery} more needed)
                </span>
              ) : (
                <span>
                  Special Offer: Buy any <strong>3+ Deal Products</strong> for <strong>FREE Delivery in Dhaka</strong>!
                </span>
              )}
            </div>
          </div>

          {/* Live Countdown Timer (If end_date set) */}
          {timeLeft && (
            <div className="pt-3 flex items-center justify-center gap-2 sm:gap-3">
              <div className="flex flex-col items-center bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 min-w-[54px]">
                <span className="text-base sm:text-xl font-black text-white">{timeLeft.days}</span>
                <span className="text-[9px] uppercase tracking-wider text-neutral-400">Days</span>
              </div>
              <span className="text-neutral-600 font-bold">:</span>
              <div className="flex flex-col items-center bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 min-w-[54px]">
                <span className="text-base sm:text-xl font-black text-white">{String(timeLeft.hours).padStart(2, '0')}</span>
                <span className="text-[9px] uppercase tracking-wider text-neutral-400">Hours</span>
              </div>
              <span className="text-neutral-600 font-bold">:</span>
              <div className="flex flex-col items-center bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 min-w-[54px]">
                <span className="text-base sm:text-xl font-black text-white">{String(timeLeft.minutes).padStart(2, '0')}</span>
                <span className="text-[9px] uppercase tracking-wider text-neutral-400">Mins</span>
              </div>
              <span className="text-neutral-600 font-bold">:</span>
              <div className="flex flex-col items-center bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-1.5 min-w-[54px]">
                <span className="text-base sm:text-xl font-black text-red-400">{String(timeLeft.seconds).padStart(2, '0')}</span>
                <span className="text-[9px] uppercase tracking-wider text-neutral-400">Secs</span>
              </div>
            </div>
          )}

          <p className="text-[11px] text-neutral-400 pt-1 italic">
            * Promotional deal prices are exclusive to this page and apply at checkout while stock lasts.
          </p>
        </div>
      </div>

      {/* 3. Products Showcase Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-black uppercase tracking-wider">
              Promotional Products ({totalProducts.toLocaleString()})
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Showing {products.length} of {totalProducts.toLocaleString()} deal items • Click &quot;Add at Deal Price&quot;
            </p>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search deal products..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs border border-neutral-300 rounded-lg bg-neutral-50 focus:bg-white focus:outline-none focus:border-black"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg uppercase tracking-wider shrink-0">
              Deal Active
            </span>
          </div>
        </div>

        {/* Category Filter Bar */}
        {categories.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                activeCategory === ''
                  ? 'bg-black text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              All ({deal.total_deal_products ?? totalProducts})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  activeCategory === cat.slug
                    ? 'bg-black text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {loading && products.length === 0 ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Filtering deal products...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-neutral-200 rounded-2xl">
            <p className="text-sm text-neutral-500">
              No deal products match your filter. Try clearing the search or category filter.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {products.map((dp) => {
                const product = dp.product;
                const isAdded = addedIds[dp.product_id];
                const imageUrl = getProductPrimaryImage(product);
                const hasDiscount = dp.savings > 0;

                return (
                  <div
                    key={dp.product_id}
                    className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-black transition-all flex flex-col justify-between group"
                  >
                    {/* Top Image + Badges (Tap/Click to open product details) */}
                    <button
                      type="button"
                      onClick={() => setSelectedDealItem(dp)}
                      aria-label={`View details for ${product.name}`}
                      className="relative aspect-square w-full bg-neutral-100 overflow-hidden flex items-center justify-center cursor-pointer touch-manipulation active:opacity-90 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        onError={handleProductImageError}
                      />

                      {/* Deal Badge */}
                      <div className="absolute top-2.5 left-2.5 pointer-events-none">
                        <span
                          className={`px-2.5 py-1 text-white text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-md shadow-md ${
                            hasDiscount ? 'bg-red-600' : 'bg-black'
                          }`}
                        >
                          {dp.discount_badge}
                        </span>
                      </div>

                      {/* Stock pill */}
                      {product.stock_quantity <= 0 && (
                        <div className="absolute top-2.5 right-2.5 pointer-events-none">
                          <span className="px-2 py-0.5 bg-black/80 text-white text-[10px] font-bold rounded">
                            Sold Out
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Body Info */}
                    <div className="p-3 sm:p-4 flex flex-col justify-between flex-1 space-y-2.5 sm:space-y-3">
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider truncate">
                          {product.category?.name || 'Curated Deal'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedDealItem(dp)}
                          className="text-left w-full cursor-pointer touch-manipulation"
                        >
                          <h3
                            className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-2 leading-snug group-hover:text-black hover:underline transition-colors"
                            title={product.name}
                          >
                            {product.name}
                          </h3>
                        </button>
                      </div>

                      {/* Price Block: Deal Price + Strikethrough Original Price */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-baseline gap-2">
                          <span className={`text-base sm:text-lg font-black ${hasDiscount ? 'text-red-600' : 'text-black'}`}>
                            {formatPrice(dp.deal_price)}
                          </span>
                          {hasDiscount && (
                            <span className="text-xs text-neutral-400 line-through font-medium">
                              {formatPrice(dp.original_price)}
                            </span>
                          )}
                        </div>
                        {hasDiscount ? (
                          <p className="text-[10px] font-semibold text-emerald-600">
                            You save {formatPrice(dp.savings)} ({dp.discount_percent}% off)
                          </p>
                        ) : (
                          <p className="text-[10px] font-semibold text-neutral-500">
                            Lowest wholesale price • Counts for 3+ Free Dhaka Delivery
                          </p>
                        )}
                      </div>

                      {/* Add to Bag Button with Deal Price */}
                      <button
                        type="button"
                        onClick={() => handleAddDealItem(dp)}
                        disabled={product.stock_quantity <= 0}
                        className={`w-full py-2 sm:py-2.5 px-2.5 sm:px-3 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all shadow-xs cursor-pointer touch-manipulation active:scale-[0.98] ${
                          isAdded
                            ? 'bg-emerald-600 text-white'
                            : product.stock_quantity <= 0
                              ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                              : 'bg-black text-white hover:bg-neutral-800'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                            <span>Added to Bag!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                            <span className="sm:hidden">Add to Bag</span>
                            <span className="hidden sm:inline">Add at Deal Price</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-6">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => fetchDealSlice(products.length, true, activeSearch, activeCategory)}
                  className="inline-flex items-center gap-2 bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-widest px-12 py-3.5 rounded-lg hover:bg-neutral-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loadingMore ? 'Loading...' : `MORE (${totalProducts - products.length} remaining)`}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Interactive Product Detail Modal on Tap / Click */}
      <DealProductModal
        dealItem={selectedDealItem}
        dealId={deal.id}
        dealSlug={deal.slug}
        dealTitle={deal.title}
        onClose={() => setSelectedDealItem(null)}
      />
    </div>
  );
}
