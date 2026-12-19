import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { normalizeSearchStr, stemWord, getTokenVariants, damerauDistance } from '@/lib/search';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const isPreview = searchParams.get('preview') === 'true';
    const returnAll = searchParams.get('all') === 'true';
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    const searchQ = (searchParams.get('search') || '').trim().toLowerCase();
    const categorySlug = (searchParams.get('category') || '').trim().toLowerCase();

    const limit = limitParam ? Math.max(1, Math.min(200, Number(limitParam) || 35)) : 35;
    const offset = offsetParam ? Math.max(0, Number(offsetParam) || 0) : 0;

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

    const dealCategoryMap = new Map<string, { id: string; name: string; slug: string }>();
    const allDealItems = deal.products || [];

    const normQ = searchQ ? normalizeSearchStr(searchQ) : '';
    const tokens = normQ ? normQ.split(' ').filter(Boolean) : [];

    const filteredDealEntries = allDealItems.filter(dp => {
      const product = productMap.get(dp.product_id);
      if (!product) return false;

      if (product.category?.id && !dealCategoryMap.has(product.category.id)) {
        dealCategoryMap.set(product.category.id, {
          id: product.category.id,
          name: product.category.name,
          slug: product.category.slug,
        });
      }

      if (categorySlug && product.category?.slug?.toLowerCase() !== categorySlug) {
        return false;
      }

      if (tokens.length > 0) {
        const hay = normalizeSearchStr(`${product.name} ${product.sku || ''} ${product.model_number || ''} ${product.category?.name || ''}`);
        const hayWords = hay.split(' ').filter(Boolean);
        const matchesAll = tokens.every(tok => {
          const variants = getTokenVariants(tok);
          if (variants.some(v => hay.includes(v))) return true;
          if (tok.length >= 4) {
            const maxDist = tok.length >= 6 ? 2 : 1;
            return hayWords.some(w => Math.abs(w.length - tok.length) <= maxDist && damerauDistance(tok, w, maxDist) <= maxDist);
          }
          return false;
        });
        if (!matchesAll) return false;
      }

      return true;
    });

    const slicedEntries = returnAll
      ? filteredDealEntries
      : filteredDealEntries.slice(offset, offset + limit);

    const resolvedProducts = slicedEntries.map(dp => {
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
        savings = Math.max(0, dp.discount_value || 0);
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
        discount_badge:
          savings <= 0
            ? 'MEGA DEAL'
            : dp.discount_type === 'percentage'
              ? `${dp.discount_value}% OFF`
              : `SAVE ৳${savings.toLocaleString()}`
      };
    }).filter(Boolean);

    const { products: _rawDealProducts, ...dealMeta } = deal;

    return NextResponse.json({
      ...dealMeta,
      products: returnAll ? deal.products : undefined,
      total_deal_products: allDealItems.length,
      total_products: filteredDealEntries.length,
      has_more: !returnAll && offset + slicedEntries.length < filteredDealEntries.length,
      categories: Array.from(dealCategoryMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
      resolved_products: resolvedProducts
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch deal details' }, { status: 500 });
  }
}
