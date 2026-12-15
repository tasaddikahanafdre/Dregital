'use client';

import { useEffect } from 'react';
import { recordBrowserProductView } from '@/lib/customerCookies';

export default function ProductViewTracker({
  productId,
  categoryId,
}: {
  productId: string;
  categoryId?: string | null;
}) {
  useEffect(() => {
    recordBrowserProductView(productId, categoryId);
  }, [productId, categoryId]);

  return null;
}
