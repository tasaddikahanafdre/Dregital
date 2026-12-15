import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const isPreview = new URL(request.url).searchParams.get('preview') === 'true';
    const deal = await db.getDealPageBySlug(slug);

    if (!deal) {
      return NextResponse.json({ error: 'Deal page not found' }, { status: 404 });
    }

    if (!isPreview) {
      const now = new Date();
      if (!deal.is_active) {
        return NextResponse.json({ error: 'Deal page is not active' }, { status: 404 });
      }
      if (deal.start_date && new Date(deal.start_date) > now) {
        return NextResponse.json({ error: 'Deal has not started yet' }, { status: 404 });
      }
      if (deal.end_date && new Date(deal.end_date) < now) {
        return NextResponse.json({ error: 'Deal has ended' }, { status: 404 });
      }
    }

    // Resolve products with live catalog details using O(1) map lookup
    const allProductsResult = await db.getProducts({ includeInactive: true });
    const productMap = new Map(allProductsResult.products.map(p => [p.id, p]));

    const resolvedProducts = (deal.products || []).map(dp => {
      const product = productMap.get(dp.product_id);
      if (!product) return null;

      const originalPrice = product.price;
      let dealPrice = originalPrice;
      let savings = 0;
      let discountPercent = 0;

      if (dp.discount_type === 'percentage') {
        savings = Math.round((originalPrice * dp.discount_value) / 100);
        dealPrice = Math.max(1, originalPrice - savings);
        discountPercent = dp.discount_value;
      } else {
        savings = dp.discount_value;
        dealPrice = Math.max(1, originalPrice - savings);
        discountPercent = originalPrice > 0 ? Math.round((savings / originalPrice) * 100) : 0;
      }

      const trimmedProduct = {
        id: product.id,
        category_id: product.category_id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        price: product.price,
        original_price: product.original_price,
        stock_quantity: product.stock_quantity,
        low_stock_threshold: product.low_stock_threshold,
        is_active: product.is_active,
        is_featured: product.is_featured,
        is_bestseller: product.is_bestseller,
        image_url: product.image_url,
        images: product.images && product.images.length > 0
          ? [product.images.find(img => img.is_primary) || product.images[0]]
          : undefined,
        options: product.options,
        category: product.category
          ? { id: product.category.id, name: product.category.name, slug: product.category.slug }
          : null,
      };

      return {
        ...dp,
        product: trimmedProduct,
        deal_price: dealPrice,
        original_price: originalPrice,
        savings,
        discount_percent: discountPercent,
        discount_badge: dp.discount_type === 'percentage' 
          ? `${dp.discount_value}% OFF` 
          : `SAVE ৳${savings.toLocaleString()}`
      };
    }).filter(Boolean);

    return NextResponse.json({
      ...deal,
      resolved_products: resolvedProducts
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch deal details' }, { status: 500 });
  }
}
