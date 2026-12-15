'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  User,
  Package,
  Heart,
  MapPin,
  LogOut,
  ArrowRight,
  Truck,
  Sparkles,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  ShieldCheck,
  Cookie,
} from 'lucide-react';
import { useWishlist } from '@/lib/WishlistContext';
import { getSupabaseAuthBrowserClient } from '@/lib/supabase';
import { BANGLADESH_DISTRICTS } from '@/lib/bangladeshDistricts';
import { Order, OrderStatus, Product } from '@/lib/types';
import { formatPrice, formatDate, getProductPrimaryImage, handleProductImageError } from '@/lib/utils';
import ProductCard from '@/components/ProductCard';
import {
  COOKIE_CONSENT_KEY,
  allowsPersonalizationCookies,
  getBrowserCookie,
  setBrowserCookie,
} from '@/lib/customerCookies';

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

interface AccountResponse {
  authenticated: boolean;
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    provider: string;
  } | null;
  profile: {
    full_name?: string;
    email?: string | null;
    phone?: string | null;
    district?: string | null;
    area?: string | null;
    address?: string | null;
    notes?: string | null;
    provider?: string;
  };
  orders: Order[];
  recommendations: {
    products: Product[];
    source: 'purchases' | 'views' | 'featured';
    basedOn: string[];
  };
  cookieConsent: string | null;
}

function AccountPortalContent() {
  const searchParams = useSearchParams();
  const { wishlistCount } = useWishlist();

  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<AccountResponse | null>(null);

  // Auth form states (optional login)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // Saved profile & delivery form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('Dhanmondi');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [saveInCookie, setSaveInCookie] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  const selectedDistrictData = BANGLADESH_DISTRICTS.find((d) => d.name === district) || BANGLADESH_DISTRICTS[0];

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/account/me', { cache: 'no-store' });
      const data: AccountResponse = await res.json();
      setAccount(data);

      const p = data.profile || {};
      setFullName(p.full_name || data.user?.fullName || '');
      setEmail(p.email || data.user?.email || '');
      setPhone(p.phone || '');
      const dist = p.district && BANGLADESH_DISTRICTS.some((d) => d.name === p.district) ? p.district : 'Dhaka';
      setDistrict(dist);
      const distObj = BANGLADESH_DISTRICTS.find((d) => d.name === dist) || BANGLADESH_DISTRICTS[0];
      setArea(p.area || distObj.areas[0] || '');
      setAddress(p.address || '');
      setNotes(p.notes || '');

      const consentCookie = getBrowserCookie(COOKIE_CONSENT_KEY) || data.cookieConsent;
      setSaveInCookie(allowsPersonalizationCookies(consentCookie));
    } catch {
      // ignore network error cleanly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const errParam = searchParams.get('auth_error');
    if (errParam) {
      setAuthError(errParam);
    }
    loadAccountData();
  }, [loadAccountData, searchParams]);

  const handleDistrictChange = (nextDist: string) => {
    setDistrict(nextDist);
    const distObj = BANGLADESH_DISTRICTS.find((d) => d.name === nextDist);
    if (distObj && distObj.areas.length > 0) {
      setArea(distObj.areas[0]);
    } else {
      setArea('');
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthNotice('');
    setGoogleLoading(true);
    try {
      const provRes = await fetch('/api/account/providers', { cache: 'no-store' });
      const provData = await provRes.json().catch(() => ({}));
      if (provRes.ok && provData?.google === false) {
        throw new Error(
          'Google Sign-In is not enabled in Supabase Auth yet. Enable Authentication → Providers → Google in your Supabase Dashboard, or use Email Sign-In / Create Account on the right.'
        );
      }

      const supabase = getSupabaseAuthBrowserClient();
      if (!supabase) {
        throw new Error('Authentication service is not configured.');
      }
      const redirectTo = `${window.location.origin}/auth/callback?next=/account`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      const msg = err?.message || 'Unable to start Google Sign-In.';
      if (msg.toLowerCase().includes('provider') || msg.toLowerCase().includes('unsupported')) {
        setAuthError(
          'Google Sign-In is not yet enabled in your Supabase Auth provider settings. You can sign in or create an account with Email below, or enable Google OAuth in Supabase Dashboard.'
        );
      } else {
        setAuthError(msg);
      }
      setGoogleLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    if (!authEmail.trim() || !authPassword) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    setAuthLoading(true);
    try {
      const supabase = getSupabaseAuthBrowserClient();
      if (!supabase) {
        throw new Error('Authentication service is not configured.');
      }

      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
            data: {
              full_name: authFullName.trim() || authEmail.split('@')[0],
            },
          },
        });
        if (error) throw error;

        // Collect & save profile immediately
        await fetch('/api/account/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: authFullName.trim() || authEmail.split('@')[0],
            email: authEmail.trim(),
            phone,
            district,
            area,
            address,
          }),
        });

        if (data.session) {
          setAuthNotice('Account created and signed in!');
          await loadAccountData();
        } else {
          setAuthNotice('Account created! Please check your email inbox to confirm your address.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        await loadAccountData();
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed. Please check your details.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = getSupabaseAuthBrowserClient();
      if (supabase) await supabase.auth.signOut();
      await fetch('/api/account/signout', { method: 'POST' });
    } finally {
      await loadAccountData();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!account?.authenticated && !email.trim() && !phone.trim()) {
      setProfileError('Please enter at least an email address or mobile number to save your profile.');
      return;
    }

    setProfileSaving(true);
    try {
      const consentVal = saveInCookie ? 'all' : 'essential';
      setBrowserCookie(COOKIE_CONSENT_KEY, consentVal, 60 * 60 * 24 * 365);

      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          district,
          area,
          address: address.trim(),
          notes: notes.trim(),
          save_cookie: saveInCookie,
          cookie_consent: consentVal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save details');

      setProfileSuccess('Your contact & delivery details have been saved.');
      await loadAccountData();
    } catch (err: any) {
      setProfileError(err?.message || 'Failed to save profile details');
    } finally {
      setProfileSaving(false);
    }
  };

  const orders = account?.orders || [];
  const recommendations = account?.recommendations;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* 1. TOP HERO / SIGN-IN OR SIGNED-IN PROFILE */}
      {account?.authenticated && account.user ? (
        <div className="bg-neutral-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {account.user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={account.user.avatarUrl}
                alt={account.user.fullName}
                className="w-14 h-14 rounded-full object-cover border-2 border-white/30"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center font-black text-xl uppercase shrink-0">
                {account.user.fullName.charAt(0)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">{account.user.fullName}</h1>
                <span className="text-[10px] uppercase tracking-wider font-bold bg-white/15 text-neutral-200 px-2 py-0.5 rounded-full">
                  {account.user.provider === 'google' ? 'Google Account' : 'Email Account'}
                </span>
              </div>
              <p className="text-xs text-neutral-300 mt-0.5">{account.user.email}</p>
              <div className="flex items-center gap-4 text-[11px] text-neutral-400 mt-2">
                <span>
                  <strong className="text-white">{orders.length}</strong> Orders
                </span>
                <span>
                  <strong className="text-white">{wishlistCount}</strong> Wishlist
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 text-xs font-semibold text-neutral-200 hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      ) : (
        <div className="bg-neutral-900 text-white rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest bg-white/10 text-neutral-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Optional Customer Account</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Sign in for Faster Checkout & Order History
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Sign in with Google or email to save your delivery details, view all past orders, track deliveries, and unlock product picks tailored to your purchases.
              <span className="block mt-1.5 text-neutral-400">
                No account required — you can always browse and checkout as a guest.
              </span>
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-white text-black px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>{googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </button>
            </div>
          </div>

          {/* Right: Email Sign-In / Sign-Up Card */}
          <div className="lg:col-span-6 bg-neutral-800/70 border border-neutral-700 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-700 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <Mail className="w-4 h-4" />
                <span>{authMode === 'signin' ? 'Sign In with Email' : 'Create Free Account'}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className="text-[11px] font-semibold text-neutral-300 hover:text-white underline cursor-pointer"
              >
                {authMode === 'signin' ? 'Create Account' : 'Already have an account?'}
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-red-950/80 border border-red-800 text-red-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            {authNotice && (
              <div className="p-3 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{authNotice}</span>
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3">
              {authMode === 'signup' && (
                <input
                  type="text"
                  placeholder="Full Name"
                  value={authFullName}
                  onChange={(e) => setAuthFullName(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
                />
              )}
              <input
                type="email"
                required
                placeholder="Email address (e.g. name@gmail.com)"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 characters)"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-white text-black text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-neutral-200 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {authLoading ? 'Please wait...' : authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. PAST ORDERS & LIVE ORDER TRACKING */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
          <div>
            <h2 className="text-lg font-black text-black uppercase tracking-tight flex items-center gap-2">
              <Package className="w-5 h-5" />
              <span>My Past Orders & Tracking</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {account?.authenticated
                ? 'Orders linked to your signed-in account, email, or saved phone number.'
                : 'Recent orders saved on this browser — sign in or use Track Order to check orders from any device.'}
            </p>
          </div>
          <Link
            href="/track-order"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:underline self-start sm:self-auto"
          >
            <span>Track by Order #</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="border border-neutral-200 rounded-2xl p-8 flex items-center justify-center gap-2 text-xs text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading your order history...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-8 text-center space-y-3">
            <Truck className="w-8 h-8 text-neutral-400 mx-auto stroke-1" />
            <p className="text-sm font-bold text-neutral-900">No orders found yet</p>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              Once you place an order (or save your matching checkout phone/email below), your orders and live delivery progress will appear right here.
            </p>
            <div className="pt-1 flex items-center justify-center gap-3 flex-wrap">
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                Start Shopping
              </Link>
              <Link
                href="/track-order"
                className="inline-flex items-center gap-1.5 border border-neutral-300 text-neutral-800 text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-lg hover:border-black transition-colors"
              >
                Look Up Order
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isCancelled = order.order_status === 'Cancelled';
              const stepIdx = isCancelled ? -1 : STATUS_STEPS.indexOf(order.order_status as OrderStatus);
              const displayTotal = order.total_amount ?? order.total ?? 0;

              return (
                <div
                  key={order.id}
                  className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono font-black text-sm text-black">{order.order_number}</span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            isCancelled
                              ? 'bg-red-100 text-red-700'
                              : order.order_status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-neutral-100 text-neutral-800'
                          }`}
                        >
                          {order.order_status}
                        </span>
                        {order.tracking_number && (
                          <span className="text-[11px] text-neutral-500 font-mono">
                            Tracking: <strong className="text-black">{order.tracking_number}</strong>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        {order.created_at ? formatDate(order.created_at) : ''} • {order.payment_method} •{' '}
                        {order.shipping_address || order.delivery_address || order.district}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-neutral-400 uppercase font-bold">Total</p>
                        <p className="text-base font-black text-black">{formatPrice(displayTotal)}</p>
                      </div>
                      <Link
                        href={`/track-order?orderNumber=${encodeURIComponent(order.order_number)}&phone=${encodeURIComponent(order.customer_phone)}`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-black text-white text-[11px] font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors shrink-0"
                      >
                        <span>Track</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>

                  {/* Mini Progress Bar */}
                  {!isCancelled && (
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {STATUS_STEPS.map((st, idx) => {
                        const active = stepIdx >= idx;
                        return (
                          <div key={st} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                active ? 'bg-black' : 'bg-neutral-200'
                              }`}
                            />
                            <p
                              className={`text-[10px] text-center truncate ${
                                active ? 'font-bold text-black' : 'text-neutral-400'
                              }`}
                            >
                              {st}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items Preview */}
                  {Array.isArray(order.items) && order.items.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {order.items.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className="flex items-center gap-2.5 bg-neutral-50 border border-neutral-200 rounded-lg px-2.5 py-2 text-xs max-w-xs"
                        >
                          {item.image_url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getProductPrimaryImage({ image_url: item.image_url } as Product)}
                              alt={item.product_name}
                              loading="lazy"
                              onError={handleProductImageError}
                              className="w-9 h-9 rounded object-cover border border-neutral-200 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-neutral-900 truncate">{item.product_name}</p>
                            <p className="text-[11px] text-neutral-500">
                              Qty {item.quantity} × {formatPrice(item.product_price)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. RECOMMENDED FOR YOU (BASED ON OLD PURCHASES & BROWSING) */}
      {recommendations && recommendations.products.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-neutral-200">
            <div>
              <h2 className="text-lg font-black text-black uppercase tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span>Recommended For You</span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {recommendations.source === 'purchases'
                  ? `Picked according to your past purchases${recommendations.basedOn.length ? ` in ${recommendations.basedOn.join(', ')}` : ''}.`
                  : recommendations.source === 'views'
                  ? `Based on items you recently viewed${recommendations.basedOn.length ? ` in ${recommendations.basedOn.join(', ')}` : ''}.`
                  : 'Curated favorites from Dregital to get you started.'}
              </p>
            </div>
            <Link href="/shop" className="text-xs font-bold text-black hover:underline">
              Explore Full Catalog →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {recommendations.products.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 4. SAVED CONTACT & DELIVERY INFORMATION + QUICK PORTAL LINKS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="pb-3 border-b border-neutral-100">
            <h2 className="text-base font-black text-black uppercase tracking-tight flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>Saved Profile & Delivery Info</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Save your email, mobile number, and delivery address for 1-step Express Checkout and order syncing.
            </p>
          </div>

          {profileError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {profileSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Full Name</label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Email Address</label>
                <input
                  type="email"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Mobile Number</label>
                <input
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-800 block mb-1.5">District</label>
                <select
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Thana / Area</label>
                {selectedDistrictData.areas.length > 0 ? (
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                  >
                    {selectedDistrictData.areas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Area / Thana"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Full Delivery Address</label>
              <textarea
                rows={2}
                placeholder="House #, Road #, Sector/Block, Landmark..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full text-xs px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black resize-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-800 block mb-1.5">Default Delivery Notes (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Call before delivery"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs px-3.5 py-2 bg-neutral-50 border border-neutral-300 rounded-lg focus:outline-none focus:border-black"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-neutral-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveInCookie}
                onChange={(e) => setSaveInCookie(e.target.checked)}
                className="accent-black rounded"
              />
              <Cookie className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span>Save checkout details & personalized recommendations in browser cookies</span>
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-2 bg-black text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-neutral-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {profileSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{profileSaving ? 'Saving...' : 'Save Contact & Address'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Sidebar Cards */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center text-black">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-black uppercase">Saved Wishlist</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              You have <strong className="text-black">{wishlistCount} items</strong> saved in your favorites list.
            </p>
            <Link href="/account/wishlist" className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:underline">
              <span>View Saved Items</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center text-black">
              <User className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-black uppercase">Delivery & Help Desk</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Need help with an order, exchange, or courier delivery? Reach our support team anytime.
            </p>
            <Link href="/contact" className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:underline">
              <span>Contact Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-xs text-neutral-500">
          Loading account...
        </div>
      }
    >
      <AccountPortalContent />
    </Suspense>
  );
}
