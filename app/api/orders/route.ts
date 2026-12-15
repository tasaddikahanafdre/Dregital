import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthenticatedCustomerUser } from '@/lib/supabaseServer';
import {
  CHECKOUT_PROFILE_COOKIE,
  COOKIE_CONSENT_KEY,
  GuestOrderRef,
  RECENT_ORDERS_COOKIE,
  allowsPersonalizationCookies,
  parseJsonCookieValue,
} from '@/lib/customerCookies';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;

    const orders = await db.getOrders({ search, status });
    return NextResponse.json(orders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Required Bangladesh validation
    if (!body.customer_name || !body.customer_phone || !body.delivery_address || !body.district) {
      return NextResponse.json({
        error: 'Customer name, phone number, delivery address, and district are required'
      }, { status: 400 });
    }

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
    }

    // Phone number format validation (Bangladesh 11 digits: 01XXXXXXXXX)
    const cleanPhone = body.customer_phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      return NextResponse.json({ error: 'Please enter a valid mobile number (e.g. 01712345678)' }, { status: 400 });
    }

    // Optionally attach signed-in customer ID without ever requiring login
    const authUser = await getAuthenticatedCustomerUser();
    const order = await db.createOrder({
      ...body,
      customer_id: authUser?.id || body.customer_id || null,
      customer_email: (body.customer_email || authUser?.email || '').trim() || null,
    });

    const response = NextResponse.json(order, { status: 201 });

    // Save checkout profile & recent order history in cookies unless user opted into essential-only
    const consent = request.cookies.get(COOKIE_CONSENT_KEY)?.value;
    const saveDetailsPref = body.save_customer_info !== false;
    if (allowsPersonalizationCookies(consent) && saveDetailsPref) {
      const profileCookiePayload = {
        full_name: String(body.customer_name || '').trim(),
        email: String(body.customer_email || authUser?.email || '').trim(),
        phone: cleanPhone,
        district: String(body.district || 'Dhaka'),
        area: String(body.area || ''),
        address: String(body.delivery_address || '').trim(),
        notes: String(body.notes || '').trim(),
      };
      response.cookies.set(CHECKOUT_PROFILE_COOKIE, JSON.stringify(profileCookiePayload), {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      });

      const prevOrders = parseJsonCookieValue<GuestOrderRef[]>(
        request.cookies.get(RECENT_ORDERS_COOKIE)?.value,
        []
      );
      const nextOrders: GuestOrderRef[] = [
        { order_number: order.order_number, phone: cleanPhone, created_at: order.created_at },
        ...prevOrders.filter((o) => o.order_number !== order.order_number),
      ].slice(0, 12);
      response.cookies.set(RECENT_ORDERS_COOKIE, JSON.stringify(nextOrders), {
        path: '/',
        maxAge: 60 * 60 * 24 * 90,
        sameSite: 'lax',
      });
    }

    return response;
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to place order' }, { status: 500 });
  }
}
