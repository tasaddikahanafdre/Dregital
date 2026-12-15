import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { unstable_cache } from 'next/cache';
import { ChevronRight } from 'lucide-react';
import { db } from '@/lib/db';
import ProductGallery from '@/components/ProductGallery';
import ProductPurchaseSection from '@/components/ProductPurchaseSection';
import ProductCard from '@/components/ProductCard';
import ProductViewTracker from '@/components/ProductViewTracker';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamic = 'force-dynamic';

const getCachedProductDetail = unstable_cache(
  async (slug: string) => db.getProductDetailWithRelated(slug, 4),
  ['product-detail-v1'],
  { revalidate: 60, tags: ['products'] }
);

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const { product, relatedProducts: rawRelated } = await getCachedProductDetail(slug);

  if (!product) {
    notFound();
  }

  // Strip heavy unused fields from client-component props to keep the RSC payload fast
  const purchaseProduct = {
    ...product,
    description: undefined,
    short_description: undefined,
    specifications: undefined,
    cost_price: undefined,
  };

  const relatedProducts = rawRelated.map(p => ({
    ...p,
    description: undefined,
    short_description: undefined,
    specifications: undefined,
    variants: undefined,
    cost_price: undefined,
    images: p.images && p.images.length > 0
      ? [p.images.find(img => img.is_primary) || p.images[0]]
      : undefined,
  }));

  const images = (product.images && product.images.length > 0)
    ? product.images
    : product.image_url
      ? [{ image_url: product.image_url, is_primary: true, display_order: 1 }]
      : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <ProductViewTracker productId={product.id} categoryId={product.category_id} />
      
      {/* Breadcrumb */}
      <nav className="text-xs text-neutral-400 mb-8 flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:text-black">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href="/shop" className="hover:text-black">Shop</Link>
        {product.category && (
          <>
            <ChevronRight className="w-3 h-3" />
            <Link href={`/category/${product.category.slug}`} className="hover:text-black">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3 h-3" />
        <span className="text-black font-semibold truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Showcase Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 mb-16">
        {/* Left: Gallery */}
        <div>
          <ProductGallery images={images} productName={product.name} />
        </div>

        {/* Right: Info & Purchase Controls */}
        <div className="space-y-6">
          <div>
            {product.category && (
              <p className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                {product.category.name}
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 leading-tight">
              {product.name}
            </h1>
            <div className="flex items-center gap-4 text-xs text-neutral-500 mt-2">
              {product.sku && (
                <span>SKU: <strong className="text-neutral-700">{product.sku}</strong></span>
              )}
              {product.model_number && (
                <span>Model: <strong className="text-neutral-700">{product.model_number}</strong></span>
              )}
              <span>Brand: <strong className="text-neutral-700">{product.brand?.name || 'Authentic Brand'}</strong></span>
            </div>
          </div>

          {/* Short description */}
          {product.short_description && (
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {product.short_description}
            </p>
          )}

          {/* Purchase Actions */}
          <ProductPurchaseSection product={purchaseProduct} />
        </div>
      </div>

      {/* Technical Specifications & Description Tabs */}
      <div className="border-t border-neutral-200 pt-12 mb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          
          {/* Detailed Description */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-base font-black text-black uppercase tracking-wider pb-2 border-b border-neutral-200">
              Product Overview & Details
            </h2>
            <div className="text-xs sm:text-sm text-neutral-700 leading-relaxed space-y-3 pt-2">
              <p className="whitespace-pre-line">{product.description || product.short_description}</p>
            </div>
          </div>

          {/* Specifications Table */}
          <div>
            <h2 className="text-base font-black text-black uppercase tracking-wider pb-2 border-b border-neutral-200 mb-4">
              Technical Specifications
            </h2>
            {product.specifications && Object.keys(product.specifications).length > 0 ? (
              <div className="border border-neutral-200 rounded-lg overflow-hidden divide-y divide-neutral-200 text-xs">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key} className="flex p-3 bg-white even:bg-neutral-50">
                    <span className="font-semibold text-neutral-800 w-2/5 shrink-0 pr-2">{key}</span>
                    <span className="text-neutral-600 w-3/5">{String(value)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">Standard manufacturer specifications apply.</p>
            )}
          </div>
        </div>
      </div>

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <div className="border-t border-neutral-200 pt-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-black text-neutral-900 uppercase tracking-tight">
              Related Tech & Peripherals
            </h2>
            {product.category && (
              <Link 
                href={`/category/${product.category.slug}`}
                className="text-xs font-bold text-black hover:underline"
              >
                View all in {product.category.name}
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
