import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SyntheticEvent } from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Bangladeshi Taka (BDT / ৳)
 */
export function formatPrice(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return '৳0';
  }
  const numeric = Math.round(Number(amount));
  return `৳${numeric.toLocaleString('en-IN')}`;
}

/**
 * Calculate discount percentage
 */
export function calculateDiscount(price: number, originalPrice?: number | null): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

/**
 * Slugify a string for clean URL paths
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/**
 * Generate a sequential, human-friendly Bangladeshi order number
 * Example: DRG-202611-8492
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(1000 + Math.random() * 9000);
  return `DRG-${year}${month}-${random}`;
}

/**
 * Format ISO date string into readable format
 */
export function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

/**
 * Normalizes product image URLs (preserving verified CDN/storage URLs without guessing _webp paths).
 */
export function optimizeProductImageUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/placeholder.svg';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '/placeholder.svg';

  return trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')
    ? trimmed
    : `/${trimmed}`;
}

/**
 * Multi-stage resilient image error handler for HTMLImageElement elements
 * (handles both live onError events and post-SSR hydration broken-image checks).
 */
export function retryBrokenImageElement(target: HTMLImageElement) {
  const src = target.getAttribute('src') || '';
  const step = target.dataset.fbStep || '';

  const webpPrefix = 'https://img.mohasagor.com/_webp/';
  const cdnPrefix = 'https://img.mohasagor.com/';
  const originStorage = 'https://mohasagor.com/public/storage/';

  if (!step && src.startsWith(webpPrefix) && src.toLowerCase().endsWith('.webp')) {
    target.dataset.fbStep = 'raw';
    target.src = `${cdnPrefix}${src.slice(webpPrefix.length, -5)}`;
    return;
  }

  if (step !== 'storage' && step !== 'placeholder' && src.startsWith(`${cdnPrefix}images/`)) {
    target.dataset.fbStep = 'storage';
    target.src = `${originStorage}${src.slice(cdnPrefix.length)}`;
    return;
  }

  if (step !== 'placeholder') {
    target.dataset.fbStep = 'placeholder';
    target.src = '/placeholder.svg';
  }
}

export function handleProductImageError(e: SyntheticEvent<HTMLImageElement>) {
  retryBrokenImageElement(e.currentTarget);
}

/**
 * Safely resolves the primary thumbnail/image URL for any product record,
 * supporting string image_url, ProductImage[] objects with is_primary flags,
 * string arrays, relative paths, and clean fallback placeholder.
 */
export function getProductPrimaryImage(product?: any): string {
  if (!product) return '/placeholder.svg';

  // 1. Direct product.image_url string
  if (typeof product.image_url === 'string' && product.image_url.trim()) {
    return optimizeProductImageUrl(product.image_url);
  }

  // 2. Images array
  if (Array.isArray(product.images) && product.images.length > 0) {
    // 2a. Check for explicitly marked primary image object
    const primaryObj = product.images.find((img: any) => img && typeof img === 'object' && img.is_primary);
    if (primaryObj?.image_url && typeof primaryObj.image_url === 'string' && primaryObj.image_url.trim()) {
      return optimizeProductImageUrl(primaryObj.image_url);
    }

    // 2b. Check first entry
    const first = product.images[0];
    if (typeof first === 'string' && first.trim()) {
      return optimizeProductImageUrl(first);
    }
    if (first && typeof first === 'object') {
      const rawUrl = first.image_url || first.url;
      if (typeof rawUrl === 'string' && rawUrl.trim()) {
        return optimizeProductImageUrl(rawUrl);
      }
    }
  }

  return '/placeholder.svg';
}

/**
 * Checks whether a banner/media URL points to a video file (.mp4, .webm, .mov, .m4v, .ogv, .ogg).
 */
export function isVideoUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:video/')) return true;
  const pathWithoutQuery = trimmed.split(/[?#]/)[0];
  return /\.(mp4|webm|mov|m4v|ogv|ogg)$/.test(pathWithoutQuery);
}
