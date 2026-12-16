'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  ShoppingBag,
  Zap,
  Minus,
  Plus,
  Check,
  Truck,
  Flame,
  Loader2,
} from 'lucide-react';
import { Product, ProductOption } from '@/lib/types';
import { useCart } from '@/lib/CartContext';
import { formatPrice, optimizeProductImageUrl, handleProductImageError } from '@/lib/utils';

export interface DealModalItem {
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

interface DealProductModalProps {
  dealItem: DealModalItem | null;
  dealId: string;
  dealSlug: string;
  dealTitle: string;
  onClose: () => void;
}

export default function DealProductModal({
  dealItem,
  dealId,
  dealSlug,
  dealTitle,
  onClose,
}: DealProductModalProps) {
  const router = useRouter();
  const { addToCart, dealItemsCount, dealsUntilFreeDhakaDelivery } = useCart();

  const [fullProduct, setFullProduct] = useState<Product | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Hydrate full gallery, description, specs, and variants cleanly when opened
  useEffect(() => {
    if (!dealItem) {
      setFullProduct(null);
      return;
    }

    setFullProduct(dealItem.product);
    setActiveImageIdx(0);
    setQuantity(1);
    setJustAdded(false);

    let cancelled = false;
    setLoadingDetails(true);
    fetch(`/api/products/${dealItem.product.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && data.id) {
          setFullProduct(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dealItem]);

  // Close on Escape and prevent background scroll while open
  useEffect(() => {
    if (!dealItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dealItem, onClose]);

  const product = fullProduct || dealItem?.product || null;

  const optionGroups = useMemo<ProductOption[]>(() => {
    if (!product) return [];
    if (Array.isArray(product.options) && product.options.length > 0) {
      return product.options;
    }
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      const map = new Map<string, Set<string>>();
      product.variants.forEach((v) => {
        const name = (v.variant_name || 'Option').trim();
        const val = (v.variant_value || '').trim();
        if (name && val) {
          if (!map.has(name)) map.set(name, new Set());
          map.get(name)!.add(val);
        }
      });
      return Array.from(map.entries()).map(([name, values]) => ({
        name,
        values: Array.from(values),
      }));
    }
    return [];
  }, [product]);

  useEffect(() => {
    const initial: Record<string, string> = {};
    optionGroups.forEach((og) => {
      if (og.values.length > 0) initial[og.name] = og.values[0];
    });
    setSelectedOptions(initial);
  }, [optionGroups]);

  if (!dealItem || !product) return null;

  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.image_url
        ? [{ id: 'primary', product_id: product.id, image_url: product.image_url, display_order: 1, is_primary: true }]
        : [{ id: 'fallback', product_id: product.id, image_url: '/placeholder.svg', display_order: 1, is_primary: true }];

  const currentImg = images[activeImageIdx] || images[0];
  const isOutOfStock = product.stock_quantity <= 0;
  const hasDiscount = dealItem.savings > 0;

  const buildDealInfo = () => ({
    deal_id: dealId,
    deal_slug: dealSlug,
    deal_title: dealTitle,
    deal_price: dealItem.deal_price,
    original_price: dealItem.original_price,
    discount_text: dealItem.discount_badge,
  });

  const handleAdd = () => {
    const firstVal = Object.values(selectedOptions)[0];
    const matchedVariant = product.variants?.find((v) => v.variant_value === firstVal) || null;
    addToCart(product, quantity, matchedVariant, selectedOptions, buildDealInfo());
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  const handleBuyNow = () => {
    const firstVal = Object.values(selectedOptions)[0];
    const matchedVariant = product.variants?.find((v) => v.variant_value === firstVal) || null;
    addToCart(product, quantity, matchedVariant, selectedOptions, buildDealInfo());
    onClose();
    router.push('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative w-full sm:max-w-4xl max-h-[92vh] bg-white text-black rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-6 border-b border-neutral-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-red-600 truncate">
            <Flame className="w-3.5 h-3.5 fill-current shrink-0" />
            <span className="truncate">{dealTitle} • {dealItem.discount_badge}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6 overscroll-contain">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="aspect-square bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={optimizeProductImageUrl(currentImg.image_url)}
                  alt={product.name}
                  className="w-full h-full object-contain p-3"
                  onError={handleProductImageError}
                />
                <span
                  className={`absolute top-2.5 left-2.5 px-2.5 py-1 text-white text-[10px] font-black uppercase tracking-wider rounded-md shadow-sm ${
                    hasDiscount ? 'bg-red-600' : 'bg-black'
                  }`}
                >
                  {dealItem.discount_badge}
                </span>
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer touch-manipulation ${
                        activeImageIdx === idx ? 'border-black' : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={optimizeProductImageUrl(img.image_url)}
                        alt={`${product.name} ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={handleProductImageError}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info & Purchase Controls */}
            <div className="space-y-4">
              <div>
                {product.category?.name && (
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    {product.category.name}
                  </p>
                )}
                <h2 className="text-lg sm:text-2xl font-black text-neutral-900 leading-snug">
                  {product.name}
                </h2>
                {product.sku && (
                  <p className="text-[11px] text-neutral-500 mt-1">
                    SKU: <strong className="text-neutral-800">{product.sku}</strong>
                  </p>
                )}
              </div>

              {/* Price */}
              <div className="border-t border-b border-neutral-100 py-3.5 space-y-1">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className={`text-2xl sm:text-3xl font-black ${hasDiscount ? 'text-red-600' : 'text-black'}`}>
                    {formatPrice(dealItem.deal_price)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-sm text-neutral-400 line-through">
                        {formatPrice(dealItem.original_price)}
                      </span>
                      <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                        Save {formatPrice(dealItem.savings)} ({dealItem.discount_percent}% off)
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-neutral-500">
                  Special Mega Deal price • Stock:{' '}
                  {isOutOfStock ? (
                    <span className="text-red-600 font-bold">Out of Stock</span>
                  ) : (
                    <span className="text-emerald-700 font-semibold">{product.stock_quantity} available</span>
                  )}
                </p>
              </div>

              {/* Variant Options */}
              {optionGroups.length > 0 && (
                <div className="space-y-3">
                  {optionGroups.map((group) => {
                    const selectedVal = selectedOptions[group.name] || group.values[0];
                    return (
                      <div key={group.name} className="space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                          {group.name}: <span className="text-neutral-500 font-semibold">{selectedVal}</span>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {group.values.map((val) => {
                            const active = selectedVal === val;
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => setSelectedOptions((prev) => ({ ...prev, [group.name]: val }))}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer touch-manipulation ${
                                  active
                                    ? 'bg-black text-white border-black'
                                    : 'bg-white text-neutral-800 border-neutral-300 hover:border-black'
                                }`}
                              >
                                {val}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quantity & Action Buttons */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-neutral-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={isOutOfStock || quantity <= 1}
                      aria-label="Decrease quantity"
                      className="p-2.5 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 cursor-pointer touch-manipulation"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-bold min-w-10 text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                      disabled={isOutOfStock || quantity >= product.stock_quantity}
                      aria-label="Increase quantity"
                      className="p-2.5 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 cursor-pointer touch-manipulation"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleAdd}
                    disabled={isOutOfStock}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer touch-manipulation ${
                      justAdded
                        ? 'bg-emerald-600 text-white'
                        : isOutOfStock
                          ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                          : 'bg-white border-2 border-black text-black hover:bg-neutral-50'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added to Bag!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add at Deal Price</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                    className="w-full py-3 px-4 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer touch-manipulation"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Buy Now (Deal)</span>
                  </button>
                </div>
              </div>

              {/* Free Dhaka Delivery Info */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  {dealItemsCount >= 3 ? (
                    <p className="font-bold">FREE Delivery in Dhaka Unlocked (3+ Deal Items)!</p>
                  ) : (
                    <p>
                      <strong>3+ Deal Items Offer:</strong> Buy any 3 deal products for <strong>FREE Delivery inside Dhaka</strong>
                      {dealItemsCount > 0 ? ` (${dealsUntilFreeDhakaDelivery} more needed)` : ''}.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Description & Specs */}
          <div className="border-t border-neutral-200 pt-5 space-y-4">
            {loadingDetails && !product.description ? (
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Loading full product specifications...</span>
              </div>
            ) : (
              <>
                {(product.description || product.short_description) && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-black">
                      Product Description
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                      {product.description || product.short_description}
                    </p>
                  </div>
                )}

                {product.specifications && Object.keys(product.specifications).length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-black">
                      Specifications
                    </h3>
                    <div className="border border-neutral-200 rounded-lg overflow-hidden divide-y divide-neutral-200 text-xs">
                      {Object.entries(product.specifications).map(([key, value]) => (
                        <div key={key} className="flex p-2.5 bg-white even:bg-neutral-50">
                          <span className="font-semibold text-neutral-800 w-2/5 shrink-0 pr-2">{key}</span>
                          <span className="text-neutral-600 w-3/5">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
