export const COOKIE_CONSENT_KEY = 'dregital_cookie_consent';
export const CHECKOUT_PROFILE_COOKIE = 'dregital_checkout_profile';
export const RECENT_ORDERS_COOKIE = 'dregital_recent_orders';
export const RECENT_VIEWS_COOKIE = 'dregital_recent_views';

export type CookieConsentValue = 'all' | 'essential';

export interface CheckoutCookieProfile {
  full_name?: string;
  email?: string;
  phone?: string;
  district?: string;
  area?: string;
  address?: string;
  notes?: string;
}

export interface GuestOrderRef {
  order_number: string;
  phone: string;
  created_at?: string;
}

export interface RecentViewRef {
  product_id: string;
  category_id?: string | null;
}

export function getBrowserCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const target = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      return decodeURIComponent(trimmed.slice(target.length));
    }
  }
  return null;
}

export function setBrowserCookie(name: string, value: string, maxAgeSeconds = 60 * 60 * 24 * 180) {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function parseJsonCookieValue<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const decoded = raw.startsWith('%') ? decodeURIComponent(raw) : raw;
    return JSON.parse(decoded) as T;
  } catch {
    return fallback;
  }
}

export function allowsPersonalizationCookies(consentValue?: string | null): boolean {
  // Default allowed unless user explicitly opted into essential-only
  return consentValue !== 'essential';
}

export function recordBrowserProductView(productId: string, categoryId?: string | null) {
  if (typeof document === 'undefined' || !productId) return;
  const consent = getBrowserCookie(COOKIE_CONSENT_KEY);
  if (!allowsPersonalizationCookies(consent)) return;

  const existing = parseJsonCookieValue<RecentViewRef[]>(getBrowserCookie(RECENT_VIEWS_COOKIE), []);
  const filtered = existing.filter((v) => v && v.product_id !== productId);
  const next: RecentViewRef[] = [{ product_id: productId, category_id: categoryId || null }, ...filtered].slice(0, 20);
  setBrowserCookie(RECENT_VIEWS_COOKIE, JSON.stringify(next), 60 * 60 * 24 * 30);
}

export function getBrowserRecentViews(): RecentViewRef[] {
  return parseJsonCookieValue<RecentViewRef[]>(getBrowserCookie(RECENT_VIEWS_COOKIE), []);
}

export function getBrowserCheckoutProfile(): CheckoutCookieProfile {
  return parseJsonCookieValue<CheckoutCookieProfile>(getBrowserCookie(CHECKOUT_PROFILE_COOKIE), {});
}

export function saveBrowserCheckoutProfile(profile: CheckoutCookieProfile) {
  if (typeof document === 'undefined') return;
  const consent = getBrowserCookie(COOKIE_CONSENT_KEY);
  if (!allowsPersonalizationCookies(consent)) return;
  setBrowserCookie(CHECKOUT_PROFILE_COOKIE, JSON.stringify(profile), 60 * 60 * 24 * 365);
}

export function getBrowserRecentOrders(): GuestOrderRef[] {
  return parseJsonCookieValue<GuestOrderRef[]>(getBrowserCookie(RECENT_ORDERS_COOKIE), []);
}

export function saveBrowserRecentOrder(orderNumber: string, phone: string) {
  if (typeof document === 'undefined' || !orderNumber || !phone) return;
  const consent = getBrowserCookie(COOKIE_CONSENT_KEY);
  if (!allowsPersonalizationCookies(consent)) return;
  const existing = getBrowserRecentOrders();
  const next: GuestOrderRef[] = [
    { order_number: orderNumber, phone, created_at: new Date().toISOString() },
    ...existing.filter((o) => o.order_number !== orderNumber),
  ].slice(0, 12);
  setBrowserCookie(RECENT_ORDERS_COOKIE, JSON.stringify(next), 60 * 60 * 24 * 90);
}
