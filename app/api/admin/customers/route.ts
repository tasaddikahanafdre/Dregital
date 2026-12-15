import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/adminAuth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isAdmin = await verifyAdminSessionToken(token);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [savedCustomers, orders] = await Promise.all([
      db.getCustomers(),
      db.getOrders(),
    ]);

    const normalizePhone = (ph?: string | null) => (ph || '').replace(/\D/g, '').slice(-10);

    // Enrich saved profiles with order stats & backfill any legacy order customers not yet in dregital_customers
    const mergedMap = new Map<string, any>();

    for (const c of savedCustomers) {
      const key =
        c.auth_user_id ||
        (c.email ? `email:${c.email.toLowerCase()}` : null) ||
        (normalizePhone(c.phone) ? `phone:${normalizePhone(c.phone)}` : c.id);
      mergedMap.set(key, {
        ...c,
        orders_count: 0,
        total_spent: 0,
        last_order_at: null as string | null,
      });
    }

    for (const o of orders) {
      const normEmail = (o.customer_email || '').trim().toLowerCase();
      const phoneTail = normalizePhone(o.customer_phone);

      let matchedEntry: any = null;
      for (const entry of mergedMap.values()) {
        if (o.customer_id && entry.auth_user_id === o.customer_id) {
          matchedEntry = entry;
          break;
        }
        if (normEmail && (entry.email || '').toLowerCase() === normEmail) {
          matchedEntry = entry;
          break;
        }
        if (phoneTail.length >= 10 && normalizePhone(entry.phone) === phoneTail) {
          matchedEntry = entry;
          break;
        }
      }

      if (!matchedEntry) {
        const key = o.customer_id || (normEmail ? `email:${normEmail}` : `phone:${phoneTail || o.id}`);
        matchedEntry = {
          id: `legacy-${o.id}`,
          auth_user_id: o.customer_id || null,
          email: normEmail || null,
          full_name: o.customer_name || 'Guest Customer',
          phone: o.customer_phone || null,
          district: o.district || o.shipping_district || null,
          area: o.area || o.shipping_city || null,
          address: o.delivery_address || o.shipping_address || null,
          provider: o.customer_id ? 'account' : 'guest',
          created_at: o.created_at,
          updated_at: o.created_at,
          orders_count: 0,
          total_spent: 0,
          last_order_at: null,
        };
        mergedMap.set(key, matchedEntry);
      }

      if (!matchedEntry.email && normEmail) matchedEntry.email = normEmail;
      if (!matchedEntry.phone && o.customer_phone) matchedEntry.phone = o.customer_phone;
      if (!matchedEntry.address && (o.delivery_address || o.shipping_address)) {
        matchedEntry.address = o.delivery_address || o.shipping_address;
      }
      if (!matchedEntry.district && (o.district || o.shipping_district)) {
        matchedEntry.district = o.district || o.shipping_district;
      }

      matchedEntry.orders_count += 1;
      if (o.order_status !== 'Cancelled') {
        matchedEntry.total_spent += Number(o.total_amount ?? o.total ?? 0);
      }
      if (!matchedEntry.last_order_at || new Date(o.created_at || 0) > new Date(matchedEntry.last_order_at)) {
        matchedEntry.last_order_at = o.created_at || null;
      }
    }

    const customers = Array.from(mergedMap.values()).sort(
      (a, b) =>
        new Date(b.updated_at || b.last_order_at || b.created_at || 0).getTime() -
        new Date(a.updated_at || a.last_order_at || a.created_at || 0).getTime()
    );

    return NextResponse.json({ customers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load customers' }, { status: 500 });
  }
}
