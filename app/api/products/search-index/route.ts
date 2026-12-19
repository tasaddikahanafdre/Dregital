import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const [productsRes, categories] = await Promise.all([
      db.getProducts({ includeInactive: false }),
      db.getCategories(true),
    ]);

    const catMap = new Map(categories.map(c => [c.id, c]));

    const items = productsRes.products.map(p => {
      const cat = p.category_id ? catMap.get(p.category_id) : undefined;
      const parentCat = cat?.parent_id ? catMap.get(cat.parent_id) : undefined;
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku || '',
        model_number: p.model_number || '',
        price: p.price,
        original_price: p.original_price || null,
        stock_quantity: p.stock_quantity,
        image_url: p.image_url || (p.images && p.images[0]?.image_url) || '',
        categoryName: cat?.name || '',
        categorySlug: cat?.slug || '',
        parentCategoryName: parentCat?.name || '',
        parentCategorySlug: parentCat?.slug || '',
      };
    });

    const activeCategoryList = categories
      .filter(c => c.is_active !== false)
      .map(c => ({ id: c.id, name: c.name, slug: c.slug }));

    return NextResponse.json(
      { items, categories: activeCategoryList },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      }
    );
  } catch (error: any) {
    console.error('Search index error:', error);
    return NextResponse.json({ items: [] }, { status: 500 });
  }
}
