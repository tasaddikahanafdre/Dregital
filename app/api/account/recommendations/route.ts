import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthenticatedCustomerUser } from '@/lib/supabaseServer';
import {
  CHECKOUT_PROFILE_COOKIE,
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
    const { searchParams } = new URL(request.url);
    const limit = Math.min(20, Math.max(1, Number(searchParams.get('limit')) || 8));

    const authUser = await getAuthenticatedCustomerUser();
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

    const savedProfile = await db.findCustomer({
      authUserId: authUser?.id || null,
      email: authUser?.email || cookieProfile.email || null,
      phone: cookieProfile.phone || null,
    });

    const viewedProductIds = Array.from(
      new Set([
        ...recentViews.map((v) => v.product_id),
        ...(savedProfile?.viewed_product_ids || []),
      ])
    );

    const result = await db.getRecommendedProducts({
      authUserId: authUser?.id || null,
      email: authUser?.email || savedProfile?.email || cookieProfile.email || null,
      phone: savedProfile?.phone || cookieProfile.phone || null,
      guestOrderRefs,
      viewedProductIds,
      limit,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { products: [], source: 'featured', basedOn: [], error: error.message },
      { status: 200 }
    );
  }
}
