'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { Product } from '@/lib/types';

interface LoadMoreProductGridProps {
  initialProducts: Product[];
  totalCount: number;
  categorySlug?: string;
  search?: string;
  sortBy?: string;
  gridClassName: string;
  gridSectionClassName?: string;
  buttonSectionClassName?: string;
  emptyState?: React.ReactNode;
}

const PROGRESSIVE_BATCH_SIZE = 48;

export default function LoadMoreProductGrid({
  initialProducts,
  totalCount,
  categorySlug,
  search,
  sortBy,
  gridClassName,
  gridSectionClassName = 'w-full',
  buttonSectionClassName = 'w-full flex justify-center pt-2 pb-6',
  emptyState,
}: LoadMoreProductGridProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [loadedAll, setLoadedAll] = useState(initialProducts.length >= totalCount);
  const [error, setError] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);

  // Sync if props change (e.g. filters on /shop)
  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProducts(initialProducts);
    setLoadedAll(initialProducts.length >= totalCount);
    setLoading(false);
    setError(null);
  }, [initialProducts, totalCount, categorySlug, search, sortBy]);

  // Cleanup animation frames on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const appendProgressively = (remaining: Product[]) => {
    if (remaining.length === 0) {
      setLoadedAll(true);
      setLoading(false);
      return;
    }

    const firstChunk = remaining.slice(0, PROGRESSIVE_BATCH_SIZE);
    let cursor = PROGRESSIVE_BATCH_SIZE;

    setProducts(prev => {
      const seen = new Set(prev.map(p => p.id));
      const uniqueChunk = firstChunk.filter(p => !seen.has(p.id));
      return [...prev, ...uniqueChunk];
    });

    if (cursor >= remaining.length) {
      setLoadedAll(true);
      setLoading(false);
      return;
    }

    const step = () => {
      const nextChunk = remaining.slice(cursor, cursor + PROGRESSIVE_BATCH_SIZE);
      cursor += PROGRESSIVE_BATCH_SIZE;

      setProducts(prev => {
        const seen = new Set(prev.map(p => p.id));
        const uniqueChunk = nextChunk.filter(p => !seen.has(p.id));
        return [...prev, ...uniqueChunk];
      });

      if (cursor < remaining.length) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setLoadedAll(true);
        setLoading(false);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleLoadMore = async () => {
    if (loading || loadedAll) return;
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('all', 'true');
      params.set('summary', 'true');
      if (categorySlug) params.set('category', categorySlug);
      if (search) params.set('search', search);
      if (sortBy) params.set('sortBy', sortBy);

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to load remaining products');
      }

      const data = await res.json();
      const fetched: Product[] = Array.isArray(data?.products) ? data.products : [];

      const existingIds = new Set(products.map(p => p.id));
      const remaining = fetched.filter(p => !existingIds.has(p.id));

      appendProgressively(remaining);
    } catch (err) {
      console.error('Load more products error:', err);
      setError('Could not load remaining products. Please try again.');
      setLoading(false);
    }
  };

  const showMoreButton = !loadedAll && products.length > 0;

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
