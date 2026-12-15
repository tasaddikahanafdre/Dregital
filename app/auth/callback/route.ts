import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getSupabaseClientConfig } from '@/lib/supabase';
import { db } from '@/lib/db';
import {
  CHECKOUT_PROFILE_COOKIE,
  CheckoutCookieProfile,
  RECENT_VIEWS_COOKIE,
  RecentViewRef,
  parseJsonCookieValue,
} from '@/lib/customerCookies';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextPath = searchParams.get('next');
  const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/account';

  const errorParam = searchParams.get('error_description') || searchParams.get('error');
  if (errorParam) {
    return NextResponse.redirect(`${origin}/account?auth_error=${encodeURIComponent(errorParam)}`);
  }

  const { url, anonKey, configured } = getSupabaseClientConfig();
  if (!configured || !code) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const response = NextResponse.redirect(`${origin}${safeNext}`);
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data?.user) {
    return NextResponse.redirect(
      `${origin}/account?auth_error=${encodeURIComponent(error?.message || 'Sign in could not be completed')}`
    );
  }

  try {
    const user = data.user;
    const meta = (user.user_metadata || {}) as Record<string, any>;
    const appMeta = (user.app_metadata || {}) as Record<string, any>;
    const guestProfile = parseJsonCookieValue<CheckoutCookieProfile>(
      request.cookies.get(CHECKOUT_PROFILE_COOKIE)?.value,
      {}
    );
    const guestViews = parseJsonCookieValue<RecentViewRef[]>(
      request.cookies.get(RECENT_VIEWS_COOKIE)?.value,
      []
    );

    await db.upsertCustomerProfile({
      auth_user_id: user.id,
      email: (user.email || meta.email || '').trim().toLowerCase() || guestProfile.email || undefined,
      full_name: (meta.full_name || meta.name || guestProfile.full_name || user.email?.split('@')[0] || 'Customer').trim(),
      phone: guestProfile.phone || undefined,
      district: guestProfile.district || undefined,
      area: guestProfile.area || undefined,
      address: guestProfile.address || undefined,
      avatar_url: meta.avatar_url || meta.picture || null,
      provider: appMeta.provider || 'google',
      viewed_product_ids: guestViews.map((v) => v.product_id),
      preferred_category_ids: guestViews.map((v) => v.category_id).filter(Boolean) as string[],
      last_login_at: new Date().toISOString(),
    });
  } catch (e) {
    console.error('Auth callback customer sync error:', e);
  }

  return response;
}
