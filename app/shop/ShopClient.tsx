'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronRight, Search, X } from 'lucide-react';
import LoadMoreProductGrid from '@/components/LoadMoreProductGrid';
import { Product, Category } from '@/lib/types';

interface ShopClientProps {
  initialProducts: Product[];
  initialTotal: number;
  initialDidYouMean?: string | null;
  initialCategories: Category[];
  initialSearch?: string;
  initialCategory?: string;
  initialSortBy?: string;
  initialInStock?: boolean;
  initialOnSale?: boolean;
}

const SHOP_SUGGESTIONS = ['Smart Watch', 'Earbuds', 'LED Lamp', 'Travel Bag', 'Mini Fan', 'Vacuum Flask'];

export default function ShopClient({
  initialProducts,
  initialTotal,
  initialDidYouMean = null,
  initialCategories,
  initialSearch = '',
  initialCategory = '',
  initialSortBy = 'newest',
  initialInStock = false,
  initialOnSale = false,
}: ShopClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalProducts, setTotalProducts] = useState(initialTotal);
  const [didYouMean, setDidYouMean] = useState<string | null>(initialDidYouMean);
  const [categories] = useState<Category[]>(initialCategories);
  const [loading, setLoading] = useState(false);

  // Filters state
  const [search, setSearch] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [inStockOnly, setInStockOnly] = useState(initialInStock);
  const [onSaleOnly, setOnSaleOnly] = useState(initialOnSale);

  const isFirstRender = useRef(true);
  const lastFetchedKey = useRef(
    `${initialSearch}::${initialCategory}::${initialSortBy}::${initialInStock}::${initialOnSale}`
  );

  // Keep filters synced when URL searchParams change (e.g. header search navigation)
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCat = searchParams.get('category') || '';
    const urlSort = searchParams.get('sortBy') || 'newest';
    const urlStock = searchParams.get('inStock') === 'true';
    const urlSale = searchParams.get('onSale') === 'true';
    setSearch(urlSearch);
    setSearchInput(urlSearch);
    setSelectedCategory(urlCat);
    setSortBy(urlSort);
    setInStockOnly(urlStock);
    setOnSaleOnly(urlSale);
  }, [searchParams]);

  // Debounce on-page search input into active search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch products only when filters differ from SSR initial state
  useEffect(() => {
    const currentKey = `${search}::${selectedCategory}::${sortBy}::${inStockOnly}::${onSaleOnly}`;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (currentKey === lastFetchedKey.current) return;
    }
    if (currentKey === lastFetchedKey.current) return;
    lastFetchedKey.current = currentKey;

    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams();
    params.set('limit', '35');
    params.set('summary', 'true');
    if (search) params.set('search', search);
    if (selectedCategory) params.set('category', selectedCategory);
    if (inStockOnly) params.set('inStock', 'true');
    if (onSaleOnly) params.set('onSale', 'true');
    if (sortBy) params.set('sortBy', search && sortBy === 'newest' ? 'relevance' : sortBy);

    // Sync URL query params without triggering extra navigation/scroll
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams();
      if (search) urlParams.set('search', search);
      if (selectedCategory) urlParams.set('category', selectedCategory);
      if (sortBy && sortBy !== 'newest') urlParams.set('sortBy', sortBy);
      if (inStockOnly) urlParams.set('inStock', 'true');
      if (onSaleOnly) urlParams.set('onSale', 'true');
      const qs = urlParams.toString();
      window.history.replaceState(null, '', qs ? `/shop?${qs}` : '/shop');
    }

    fetch(`/api/products?${params.toString()}`, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.products)) {
          setProducts(data.products);
          setTotalProducts(typeof data.total === 'number' ? data.total : data.products.length);
          setDidYouMean(data.didYouMean || null);
        }
      })
      .catch(err => {
        if (err?.name !== 'AbortError') {
          console.error('Fetch products error:', err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [search, selectedCategory, sortBy, inStockOnly, onSaleOnly]);

  const handleResetFilters = () => {
    setSearch('');
    setSearchInput('');
    setSelectedCategory('');
    setSortBy('newest');
    setInStockOnly(false);
    setOnSaleOnly(false);
    router.push('/shop');
  };

  const handleShopSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  return (
    <div className="w-full bg-white text-black min-h-screen py-8 sm:py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Breadcrumb */}
        <nav className="text-xs text-neutral-400 flex items-center gap-2">
          <button onClick={() => router.push('/')} className="hover:text-black uppercase tracking-wider">
            Home
          </button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-black font-semibold uppercase tracking-wider">All Products</span>
          {selectedCategory && (
            <>
              <ChevronRight className="w-3 h-3" />
              <span className="text-black font-semibold uppercase tracking-wider">{selectedCategory}</span>
            </>
          )}
        </nav>

        {/* Title */}
        <div className="border-b border-black pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-black">
              {selectedCategory ? selectedCategory : 'Catalog'}
            </h1>
            <p className="text-xs text-neutral-500 font-light mt-1">
              Curated essentials with fast nationwide delivery in Bangladesh
            </p>
          </div>

          {/* Quick Categories Bar */}
          <div 
            className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 rounded uppercase tracking-wider font-semibold transition-colors ${
                !selectedCategory ? 'bg-black text-white' : 'bg-neutral-100 text-black hover:bg-neutral-200'
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.slug)}
                className={`px-3 py-1.5 rounded uppercase tracking-wider font-semibold transition-colors whitespace-nowrap ${
                  selectedCategory === c.slug ? 'bg-black text-white' : 'bg-neutral-100 text-black hover:bg-neutral-200'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <form onSubmit={handleShopSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products, categories, SKU or Bangla keywords..."
              className="w-full bg-white pl-9 pr-8 py-2 border border-neutral-300 rounded-lg text-xs sm:text-sm text-black placeholder:text-neutral-400 focus:outline-hidden focus:border-black"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 text-xs">
            <button
              type="button"
              onClick={() => setInStockOnly(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer ${
                inStockOnly
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-black'
              }`}
            >
              In Stock
            </button>
            <button
              type="button"
              onClick={() => setOnSaleOnly(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer ${
                onSaleOnly
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-red-600'
              }`}
            >
              On Sale
            </button>
            <span className="text-neutral-500">
              {loading ? 'Loading...' : `${totalProducts.toLocaleString()} ${totalProducts === 1 ? 'product' : 'products'}${search ? ` for "${search}"` : ''}`}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-neutral-300 rounded-lg px-3 py-2 text-xs font-medium text-black focus:outline-hidden focus:border-black"
              aria-label="Sort products"
            >
              <option value="newest">{search ? 'Best Match' : 'Newest First'}</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>

        {didYouMean && !loading && totalProducts > 0 && (
          <div className="bg-neutral-50 border border-neutral-200 rounded-lg px-3.5 py-2 text-xs text-neutral-600 flex items-center gap-1.5">
            <span>Showing closest matches for</span>
            <button
              type="button"
              onClick={() => {
                setSearchInput(didYouMean);
                setSearch(didYouMean);
              }}
              className="font-bold text-black underline hover:no-underline cursor-pointer"
            >
              {didYouMean}
            </button>
          </div>
        )}

        {/* Product Grid Area */}
        <div>
          {loading ? (
            <div className="py-20 text-center text-xs text-neutral-400">Loading catalog...</div>
          ) : (
            <LoadMoreProductGrid
              initialProducts={products}
              totalCount={totalProducts}
              categorySlug={selectedCategory || undefined}
              search={search || undefined}
              sortBy={search && sortBy === 'newest' ? 'relevance' : sortBy || undefined}
              inStock={inStockOnly || undefined}
              onSale={onSaleOnly || undefined}
              batchSize={35}
              gridClassName="grid grid-cols-2 gap-3 sm:gap-6 lg:gap-8"
              gridSectionClassName="w-full"
              buttonSectionClassName="w-full flex justify-center pt-8 sm:pt-10 pb-4"
              emptyState={
                <div className="w-full border border-black rounded-xl p-10 sm:p-16 text-center bg-white shadow-xs">
                  <div className="max-w-md mx-auto space-y-4">
                    <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-black">
                      {search || selectedCategory
                        ? `No products found${search ? ` for "${search}"` : ''}`
                        : 'Something exciting is coming. Check back soon.'}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-500 font-light leading-relaxed">
                      {search || selectedCategory
                        ? 'Try checking your spelling, turning off filters, or try one of these popular searches:'
                        : 'Our catalog is being prepared. Check back shortly for new product additions.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                      {SHOP_SUGGESTIONS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setSelectedCategory('');
                            setInStockOnly(false);
                            setOnSaleOnly(false);
                            setSearchInput(term);
                            setSearch(term);
                          }}
                          className="px-3 py-1 bg-neutral-100 hover:bg-black hover:text-white rounded-full text-xs font-medium text-neutral-700 transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                    {(search || selectedCategory || inStockOnly || onSaleOnly) && (
                      <div className="pt-2">
                        <button
                          onClick={handleResetFilters}
                          className="bg-black text-white text-xs font-bold uppercase tracking-widest px-6 py-2.5 rounded hover:bg-neutral-800 transition-colors"
                        >
                          Clear Filters
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              }
            />
          )}
        </div>

      </div>
    </div>
  );
}
