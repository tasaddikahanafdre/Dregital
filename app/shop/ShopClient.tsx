'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronRight, Search, X } from 'lucide-react';
import LoadMoreProductGrid from '@/components/LoadMoreProductGrid';
import { Product, Category } from '@/lib/types';

interface ShopClientProps {
  initialProducts: Product[];
  initialTotal: number;
  initialCategories: Category[];
  initialSearch?: string;
  initialCategory?: string;
  initialSortBy?: string;
}

export default function ShopClient({
  initialProducts,
  initialTotal,
  initialCategories,
  initialSearch = '',
  initialCategory = '',
  initialSortBy = 'newest',
}: ShopClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalProducts, setTotalProducts] = useState(initialTotal);
  const [categories] = useState<Category[]>(initialCategories);
  const [loading, setLoading] = useState(false);

  // Filters state
  const [search, setSearch] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSortBy);

  const isFirstRender = useRef(true);
  const lastFetchedKey = useRef(`${initialSearch}::${initialCategory}::${initialSortBy}`);

  // Keep filters synced when URL searchParams change (e.g. header search navigation)
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCat = searchParams.get('category') || '';
    const urlSort = searchParams.get('sortBy') || 'newest';
    setSearch(urlSearch);
    setSearchInput(urlSearch);
    setSelectedCategory(urlCat);
    setSortBy(urlSort);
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
    const currentKey = `${search}::${selectedCategory}::${sortBy}`;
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
    if (sortBy) params.set('sortBy', search && sortBy === 'newest' ? 'relevance' : sortBy);

    fetch(`/api/products?${params.toString()}`, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.products)) {
          setProducts(data.products);
          setTotalProducts(typeof data.total === 'number' ? data.total : data.products.length);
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
  }, [search, selectedCategory, sortBy]);

  const handleResetFilters = () => {
    setSearch('');
    setSearchInput('');
    setSelectedCategory('');
    setSortBy('newest');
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

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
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
              batchSize={35}
              gridClassName="grid grid-cols-2 gap-3 sm:gap-6 lg:gap-8"
              gridSectionClassName="w-full"
              buttonSectionClassName="w-full flex justify-center pt-8 sm:pt-10 pb-4"
              emptyState={
                <div className="w-full border border-black rounded-xl p-12 sm:p-20 text-center bg-white shadow-xs">
                  <div className="max-w-md mx-auto space-y-3">
                    <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-black">
                      {search || selectedCategory
                        ? `No products found${search ? ` for "${search}"` : ''}`
                        : 'Something exciting is coming. Check back soon.'}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-500 font-light leading-relaxed">
                      {search || selectedCategory
                        ? 'Try checking your spelling, using fewer keywords, or clearing active filters.'
                        : 'Our catalog is being prepared. Check back shortly for new product additions.'}
                    </p>
                    {(search || selectedCategory) && (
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
