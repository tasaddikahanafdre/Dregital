import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category') || undefined;
    const search = searchParams.get('search') || undefined;
    const featured = searchParams.get('featured') === 'true';
    const bestseller = searchParams.get('bestseller') === 'true';
    const inStock = searchParams.get('inStock') === 'true';
    const onSale = searchParams.get('onSale') === 'true';
    const includeInactive = searchParams.get('includeInactive') === 'true';
    const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
    const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
    const sortBy = (searchParams.get('sortBy') as any) || 'newest';
    const isAll = searchParams.get('all') === 'true';
    const isSummary = searchParams.get('summary') === 'true';
    const excludeIdsParam = searchParams.get('excludeIds');
    const excludeIds = excludeIdsParam
      ? excludeIdsParam.split(',').map(id => id.trim()).filter(Boolean)
      : undefined;
    const limit = isAll ? undefined : (searchParams.get('limit') ? Number(searchParams.get('limit')) : 35);
    const offset = searchParams.get('offset') ? Number(searchParams.get('offset')) : 0;

    const result = await db.getProducts({
      categorySlug,
      search,
      featured,
      bestseller,
      inStock,
      onSale,
      includeInactive,
      minPrice,
      maxPrice,
      sortBy,
      limit,
      offset,
      excludeIds
    });

    if (isSummary) {
      const summaryProducts = result.products.map(p => ({
        id: p.id,
        category_id: p.category_id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        price: p.price,
        original_price: p.original_price,
        stock_quantity: p.stock_quantity,
        low_stock_threshold: p.low_stock_threshold,
        is_active: p.is_active,
        is_featured: p.is_featured,
        is_bestseller: p.is_bestseller,
        image_url: p.image_url,
        images: p.images && p.images.length > 0
          ? [p.images.find(img => img.is_primary) || p.images[0]]
          : undefined,
        options: p.options,
        category: p.category
          ? { id: p.category.id, name: p.category.name, slug: p.category.slug }
          : null,
      }));
      return NextResponse.json(
        { products: summaryProducts, total: result.total, didYouMean: result.didYouMean || null },
        {
          headers: includeInactive
            ? { 'Cache-Control': 'no-store' }
            : { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' },
        }
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('API Products GET Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name || body.price === undefined || body.price === null) {
      return NextResponse.json({ error: 'Product name and price are required' }, { status: 400 });
    }

    const product = await db.createProduct(body);
    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    console.error('API Products POST Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 500 });
  }
}
