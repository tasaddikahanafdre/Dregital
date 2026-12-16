import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { BANGLADESH_DISTRICTS } from '@/lib/bangladeshDistricts';
import { evaluateCouponForCart } from '@/lib/couponValidation';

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

    // Server-side verification of product prices, active deals, coupon eligibility, and Dhaka 3+ deal delivery rule
    const [allProductsRes, activeDeals] = await Promise.all([
      db.getProducts({ includeInactive: true }),
      db.getDealPages(false),
    ]);
    const productMap = new Map(allProductsRes.products.map(p => [p.id, p]));
    const now = new Date();
    const validDealMap = new Map(
      activeDeals
        .filter(d => (!d.start_date || new Date(d.start_date) <= now) && (!d.end_date || new Date(d.end_date) >= now))
        .map(d => [d.id, d])
    );

    let verifiedSubtotal = 0;
    let verifiedDealQty = 0;
    const couponCheckItems: any[] = [];

    const verifiedItems = body.items.map((rawItem: any) => {
      const qty = Math.max(1, Number(rawItem.quantity) || 1);
      const prod = productMap.get(rawItem.product_id);
      if (!prod) {
        const fallbackPrice = Math.max(0, Number(rawItem.product_price) || 0);
        verifiedSubtotal += fallbackPrice * qty;
        couponCheckItems.push({ ...rawItem, quantity: qty, product_price: fallbackPrice });
        return {
          ...rawItem,
          quantity: qty,
          product_price: fallbackPrice,
          subtotal: fallbackPrice * qty,
        };
      }

      let unitPrice = prod.price;
      let verifiedDealId: string | null = null;
      const dealId = rawItem.deal_id;
      const deal = dealId ? validDealMap.get(dealId) : undefined;
      if (deal) {
        const dp = (deal.products || []).find(p => p.product_id === prod.id);
        if (dp) {
          verifiedDealQty += qty;
          verifiedDealId = deal.id;
          if (dp.discount_type === 'percentage') {
            const savings = Math.round((prod.price * dp.discount_value) / 100);
            unitPrice = Math.max(1, prod.price - savings);
          } else {
            const savings = Math.max(0, dp.discount_value || 0);
            unitPrice = Math.max(1, prod.price - savings);
          }
        }
      }

      const lineSubtotal = unitPrice * qty;
      verifiedSubtotal += lineSubtotal;

      couponCheckItems.push({
        product_id: prod.id,
        category_id: prod.category_id,
        quantity: qty,
        product_price: unitPrice,
        deal_id: verifiedDealId || rawItem.deal_id || null,
        deal_slug: rawItem.deal_slug || null,
        variant_details: rawItem.variant_details || null,
        product: prod,
      });

      return {
        product_id: prod.id,
        product_name: prod.name,
        product_price: unitPrice,
        quantity: qty,
        subtotal: lineSubtotal,
        product_sku: prod.sku,
        variant_details: rawItem.variant_details || null,
        image_url: prod.image_url,
      };
    });

    // Server-side coupon re-validation: coupons apply ONLY to normal (non-sale, non-deal) items
    let verifiedDiscountAmount = 0;
    let verifiedCouponCode: string | null = null;
    if (body.coupon_code && typeof body.coupon_code === 'string' && body.coupon_code.trim()) {
      const coupon = await db.getCouponByCode(body.coupon_code.trim());
      const couponEval = evaluateCouponForCart({
        coupon,
        items: couponCheckItems,
        productMap,
        fallbackSubtotal: verifiedSubtotal,
      });
      if (!couponEval.valid) {
        return NextResponse.json({ error: couponEval.message }, { status: 400 });
      }
      verifiedDiscountAmount = couponEval.discountAmount;
      verifiedCouponCode = coupon?.code || body.coupon_code.trim();
    }

    const distMeta = BANGLADESH_DISTRICTS.find(
      d => d.name.toLowerCase() === String(body.district || '').trim().toLowerCase()
    );
    const isDhaka = distMeta ? distMeta.isDhaka : String(body.district || '').trim().toLowerCase() === 'dhaka';
    const isFreeDhaka = isDhaka && (verifiedSubtotal >= 3000 || verifiedDealQty >= 3);
    const verifiedDeliveryCharge = isFreeDhaka ? 0 : (isDhaka ? 60 : 120);
    const verifiedTotal = Math.max(0, verifiedSubtotal - verifiedDiscountAmount) + verifiedDeliveryCharge;

    const order = await db.createOrder({
      ...body,
      coupon_code: verifiedCouponCode,
      shipping_address: body.delivery_address || body.shipping_address || '',
      shipping_district: body.district || body.shipping_district || 'Dhaka',
      shipping_city: body.area || body.shipping_city || body.district || 'Dhaka',
      customer_notes: body.notes || body.customer_notes || null,
      items: verifiedItems,
      subtotal: verifiedSubtotal,
      delivery_charge: verifiedDeliveryCharge,
      discount_amount: verifiedDiscountAmount,
      total_amount: verifiedTotal,
    });
    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to place order' }, { status: 500 });
  }
}
