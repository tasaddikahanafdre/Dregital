'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Product } from '@/lib/types';
import ProductCard from './ProductCard';

export default function RecommendedSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [source, setSource] = useState<'purchases' | 'views' | 'featured'>('featured');
  const [basedOn, setBasedOn] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/account/recommendations?limit=4')
      .then((r) => r.json())
      .then((data) => {
        if (
          data &&
          Array.isArray(data.products) &&
          data.products.length > 0 &&
          (data.source === 'purchases' || data.source === 'views')
        ) {
          setProducts(data.products);
          setSource(data.source);
          setBasedOn(Array.isArray(data.basedOn) ? data.basedOn : []);
        }
      })
      .catch(() => {});
  }, []);

  if (products.length === 0) return null;

  return (
    <section className="w-full pt-4 border-t border-neutral-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-black uppercase flex items-center gap-2">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Recommended For You</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {source === 'purchases'
              ? `Based on your previous purchases${basedOn.length ? ` in ${basedOn.join(', ')}` : ''}`
              : `Based on items you recently viewed${basedOn.length ? ` in ${basedOn.join(', ')}` : ''}`}
          </p>
        </div>
        <Link
          href="/account"
          className="inline-flex items-center gap-1 text-xs font-bold text-black hover:underline self-start sm:self-auto"
        >
          <span>My Account & Orders</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-5">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
