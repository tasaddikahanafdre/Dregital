'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { Product } from '@/lib/types';

interface LoadMoreProductGridProps {
  initialProducts: Product[];
  totalCount: number;
  categorySlug?: string;
  search?: string;
  sortBy?: string;
  inStock?: boolean;
  onSale?: boolean;
  excludeInitialIds?: boolean;
  batchSize?: number;
  gridClassName: string;
  gridSectionClassName?: string;
  buttonSectionClassName?: string;
  emptyState?: React.ReactNode;
}

const DEFAULT_BATCH_SIZE = 35;

export default function LoadMoreProductGrid({
  initialProducts,
  totalCount,
  categorySlug,
  search,
  sortBy,
  inStock,
  onSale,
  excludeInitialIds = false,
  batchSize = DEFAULT_BATCH_SIZE,
  gridClassName,
  gridSectionClassName = 'w-full',
  buttonSectionClassName = 'w-full flex justify-center pt-2 pb-6',
  emptyState,
}: LoadMoreProductGridProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [nextOffset, setNextOffset] = useState<number>(
    excludeInitialIds ? 0 : initialProducts.length
  );
  const [hasMore, setHasMore] = useState<boolean>(
    initialProducts.length < totalCount
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialIdsParam = useMemo(
    () => (excludeInitialIds ? initialProducts.map(p => p.id).join(',') : ''),
    [excludeInitialIds, initialProducts]
  );

  // Sync if props change (e.g. filters on /shop or navigation)
  useEffect(() => {
    setProducts(initialProducts);
    setNextOffset(excludeInitialIds ? 0 : initialProducts.length);
    setHasMore(initialProducts.length < totalCount);
    setLoading(false);
    setError(null);
  }, [initialProducts, totalCount, categorySlug, search, sortBy, inStock, onSale, excludeInitialIds]);

  const handleLoadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('limit', String(batchSize));
      params.set('offset', String(nextOffset));
      params.set('summary', 'true');
      if (excludeInitialIds && initialIdsParam) {
        params.set('excludeIds', initialIdsParam);
      }
      if (categorySlug) params.set('category', categorySlug);
      if (search) params.set('search', search);
      if (sortBy) params.set('sortBy', sortBy);
      if (inStock) params.set('inStock', 'true');
      if (onSale) params.set('onSale', 'true');

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to load more products');
      }

      const data = await res.json();
      const fetched: Product[] = Array.isArray(data?.products) ? data.products : [];
      const serverTotal: number = typeof data?.total === 'number' ? data.total : totalCount;

      if (fetched.length === 0) {
        setHasMore(false);
        return;
      }

      setProducts(prev => {
        const seen = new Set(prev.map(p => p.id));
        const uniqueNew = fetched.filter(p => !seen.has(p.id));
        return [...prev, ...uniqueNew];
      });

      const updatedOffset = nextOffset + fetched.length;
      setNextOffset(updatedOffset);
      setHasMore(updatedOffset < serverTotal);
    } catch (err) {
      console.error('Load more products error:', err);
      setError('Could not load more products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const showMoreButton = hasMore && products.length > 0;

  return (
    <>
      <section className={gridSectionClassName}>
        {products.length === 0 ? (
          emptyState || null
        ) : (
          <div className={gridClassName}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {showMoreButton && (
        <section className={buttonSectionClassName}>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-black text-white text-xs sm:text-sm font-bold uppercase tracking-widest px-12 sm:px-16 py-3.5 rounded-lg hover:bg-neutral-800 transition-colors shadow-xs disabled:opacity-70 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'LOADING...' : 'MORE'}</span>
            </button>
            {error && (
              <p className="text-xs text-red-600 font-medium">{error}</p>
            )}
          </div>
        </section>
      )}
    </>
  );
}
