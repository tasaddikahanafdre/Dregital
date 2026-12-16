import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { evaluateCouponForCart } from '@/lib/couponValidation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, subtotal = 0, items = [] } = body;

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ valid: false, message: 'Please enter a coupon code' }, { status: 400 });
    }

    const [coupon, allProductsRes] = await Promise.all([
      db.getCouponByCode(code.trim()),
      db.getProducts({ includeInactive: true }),
    ]);

    const productMap = new Map(allProductsRes.products.map(p => [p.id, p]));
    const result = evaluateCouponForCart({
      coupon,
      items: Array.isArray(items) ? items : [],
      productMap,
      fallbackSubtotal: Number(subtotal) || 0,
    });

    if (!result.valid) {
      return NextResponse.json(
        {
          valid: false,
          message: result.message,
          excluded_count: result.excludedCount,
        },
        { status: result.status }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon_id: coupon!.id,
      code: coupon!.code,
      discount_type: coupon!.discount_type,
      discount_value: coupon!.discount_value,
      discount_amount: result.discountAmount,
      qualifying_subtotal: result.qualifyingSubtotal,
      excluded_count: result.excludedCount,
      message: result.message,
    });
  } catch (error: any) {
    return NextResponse.json({ valid: false, message: error.message || 'Error validating coupon' }, { status: 500 });
  }
}
