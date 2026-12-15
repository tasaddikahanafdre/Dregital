import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthenticatedCustomerUser } from '@/lib/supabaseServer';
import {
  CHECKOUT_PROFILE_COOKIE,
  COOKIE_CONSENT_KEY,
  CheckoutCookieProfile,
  GuestOrderRef,
  RECENT_ORDERS_COOKIE,
  RECENT_VIEWS_COOKIE,
  RecentViewRef,
  parseJsonCookieValue,
} from '@/lib/customerCookies';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedCustomerUser();
    const consent = request.cookies.get(COOKIE_CONSENT_KEY)?.value || null;
    const cookieProfile = parseJsonCookieValue<CheckoutCookieProfile>(
      request.cookies.get(CHECKOUT_PROFILE_COOKIE)?.value,
      {}
    );
    const guestOrderRefs = parseJsonCookieValue<GuestOrderRef[]>(
      request.cookies.get(RECENT_ORDERS_COOKIE)?.value,
      []
    );
    const recentViews = parseJsonCookieValue<RecentViewRef[]>(
      request.cookies.get(RECENT_VIEWS_COOKIE)?.value,
      []
    );

    let profile = await db.findCustomer({
      authUserId: authUser?.id || null,
      email: authUser?.email || cookieProfile.email || null,
      phone: cookieProfile.phone || null,
    });

    if (authUser && !profile) {
      profile = await db.upsertCustomerProfile({
        auth_user_id: authUser.id,
        email: authUser.email,
        full_name: authUser.fullName,
        avatar_url: authUser.avatarUrl,
        provider: authUser.provider,
        phone: cookieProfile.phone || undefined,
        district: cookieProfile.district || undefined,
        area: cookieProfile.area || undefined,
        address: cookieProfile.address || undefined,
        viewed_product_ids: recentViews.map((v) => v.product_id),
        preferred_category_ids: recentViews.map((v) => v.category_id).filter(Boolean) as string[],
        last_login_at: new Date().toISOString(),
      });
    }

    const effectiveProfile = profile || {
      id: 'guest',
      full_name: cookieProfile.full_name || '',
      email: cookieProfile.email || '',
      phone: cookieProfile.phone || '',
      district: cookieProfile.district || 'Dhaka',
      area: cookieProfile.area || '',
      address: cookieProfile.address || '',
      notes: cookieProfile.notes || '',
      provider: 'guest',
    };

    const orders = await db.getOrdersForCustomer({
      authUserId: authUser?.id || null,
      email: authUser?.email || effectiveProfile.email || null,
      phone: effectiveProfile.phone || cookieProfile.phone || null,
      guestOrderRefs,
    });

    const viewedProductIds = Array.from(
      new Set([
        ...recentViews.map((v) => v.product_id),
        ...(profile?.viewed_product_ids || []),
      ])
    );

    const recommendations = await db.getRecommendedProducts({
      authUserId: authUser?.id || null,
      email: authUser?.email || effectiveProfile.email || null,
      phone: effectiveProfile.phone || cookieProfile.phone || null,
      guestOrderRefs,
      viewedProductIds,
      limit: 8,
    });

    return NextResponse.json({
      authenticated: Boolean(authUser),
      user: authUser,
      profile: effectiveProfile,
      orders,
      recommendations,
      cookieConsent: consent,
    });
  } catch (error: any) {
    console.error('Account /api/account/me error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load account data' },
      { status: 500 }
    );
  }
}
