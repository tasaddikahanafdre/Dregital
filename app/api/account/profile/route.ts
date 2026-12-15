import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthenticatedCustomerUser } from '@/lib/supabaseServer';
import {
  CHECKOUT_PROFILE_COOKIE,
  COOKIE_CONSENT_KEY,
  RECENT_VIEWS_COOKIE,
  RecentViewRef,
  allowsPersonalizationCookies,
  parseJsonCookieValue,
} from '@/lib/customerCookies';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedCustomerUser();
    const body = await request.json();

    const fullName = String(body.full_name || authUser?.fullName || '').trim();
    const email = String(body.email || authUser?.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim().replace(/[^0-9+]/g, '');
    const district = String(body.district || '').trim();
    const area = String(body.area || '').trim();
    const address = String(body.address || '').trim();
    const notes = String(body.notes || '').trim();

    if (!authUser && !email && !phone) {
      return NextResponse.json(
        { error: 'Please provide an email address or mobile phone number to save your profile.' },
        { status: 400 }
      );
    }

    const recentViews = parseJsonCookieValue<RecentViewRef[]>(
      request.cookies.get(RECENT_VIEWS_COOKIE)?.value,
      []
    );

    const saved = await db.upsertCustomerProfile(
      {
        auth_user_id: authUser?.id || undefined,
        email: email || undefined,
        full_name: fullName || undefined,
        phone: phone || undefined,
        district: district || undefined,
        area: area || undefined,
        address: address || undefined,
        notes,
        avatar_url: authUser?.avatarUrl || undefined,
        provider: authUser?.provider || 'guest',
        cookie_consent: body.cookie_consent || undefined,
        viewed_product_ids: recentViews.map((v) => v.product_id),
      },
      { allowOverwriteEmpty: true }
    );

    const response = NextResponse.json({ success: true, profile: saved });

    const consent = body.cookie_consent || request.cookies.get(COOKIE_CONSENT_KEY)?.value;
    if (body.cookie_consent === 'all' || body.cookie_consent === 'essential') {
      response.cookies.set(COOKIE_CONSENT_KEY, body.cookie_consent, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      });
    }

    if (allowsPersonalizationCookies(consent) && body.save_cookie !== false) {
      response.cookies.set(
        CHECKOUT_PROFILE_COOKIE,
        JSON.stringify({
          full_name: saved.full_name,
          email: saved.email || '',
          phone: saved.phone || '',
          district: saved.district || 'Dhaka',
          area: saved.area || '',
          address: saved.address || '',
          notes: saved.notes || '',
        }),
        {
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
          sameSite: 'lax',
        }
      );
    }

    return response;
  } catch (error: any) {
    console.error('Update profile error:', error);
    return NextResponse.json({ error: error.message || 'Failed to save profile' }, { status: 500 });
  }
}
