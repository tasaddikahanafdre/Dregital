import React, { Suspense } from 'react';
import { db } from '@/lib/db';
import ShopClient from './ShopClient';

export const revalidate = 0;

interface ShopPageProps {
  searchParams: Promise<{ search?: string; category?: string; sortBy?: string; inStock?: string; onSale?: string }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const sp = await searchParams;
  const search = sp?.search?.trim() || '';
  const category = sp?.category?.trim() || '';
  const sortBy = sp?.sortBy?.trim() || 'newest';
  const inStock = sp?.inStock === 'true';
  const onSale = sp?.onSale === 'true';

  const [productsResult, categories] = await Promise.all([
    db.getProducts({
      search: search || undefined,
      categorySlug: category || undefined,
      inStock,
      onSale,
      sortBy: (search && sortBy === 'newest' ? 'relevance' : sortBy) as any,
      limit: 35,
      offset: 0,
    }),
    db.getCategories(false),
  ]);

  // Trim heavy descriptions/extra image arrays for faster initial SSR HTML payload
  const summaryProducts = productsResult.products.map(p => ({
    ...p,
    description: undefined,
    short_description: undefined,
    specifications: undefined,
    variants: undefined,
    images: p.images && p.images.length > 0
      ? [p.images.find(img => img.is_primary) || p.images[0]]
      : undefined,
  }));

  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-20 text-center text-xs">Loading...</div>}>
      <ShopClient
        initialProducts={summaryProducts}
        initialTotal={productsResult.total}
        initialDidYouMean={productsResult.didYouMean || null}
        initialCategories={categories}
        initialSearch={search}
        initialCategory={category}
        initialSortBy={sortBy}
        initialInStock={inStock}
        initialOnSale={onSale}
      />
    </Suspense>
  );
}
