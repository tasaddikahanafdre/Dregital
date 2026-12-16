import { Coupon, Product } from './types';

export interface CouponEvalResult {
  valid: boolean;
  status: number;
  message: string;
  discountAmount: number;
  qualifyingSubtotal: number;
  excludedCount: number;
  eligibleCount: number;
}

export function isProductOnSale(product?: Partial<Product> | null): boolean {
  if (!product) return false;
  const price = Number(product.price || 0);
  const orig = Number(product.original_price || 0);
  return orig > 0 && orig > price;
}

export function isItemInDeal(item: any): boolean {
  if (!item || typeof item !== 'object') return false;
  if (item.deal_info || item.deal_id || item.deal_slug) return true;
  if (typeof item.variant_details === 'string' && item.variant_details.includes('[Deal:')) {
    return true;
  }
  return false;
}

export function evaluateCouponForCart(params: {
  coupon: Coupon | null;
  items: any[];
  productMap: Map<string, Product>;
  fallbackSubtotal?: number;
}): CouponEvalResult {
  const { coupon, items, productMap, fallbackSubtotal = 0 } = params;

  if (!coupon) {
    return {
      valid: false,
      status: 404,
      message: 'Invalid coupon code',
      discountAmount: 0,
      qualifyingSubtotal: 0,
      excludedCount: 0,
      eligibleCount: 0,
    };
  }

  if (!coupon.is_active) {
    return {
      valid: false,
      status: 400,
      message: 'This coupon is no longer active',
      discountAmount: 0,
      qualifyingSubtotal: 0,
      excludedCount: 0,
      eligibleCount: 0,
    };
  }

  const now = new Date();
  if (coupon.start_date && new Date(coupon.start_date) > now) {
    return {
      valid: false,
      status: 400,
      message: `This coupon will become active on ${new Date(coupon.start_date).toLocaleDateString()}`,
      discountAmount: 0,
      qualifyingSubtotal: 0,
      excludedCount: 0,
      eligibleCount: 0,
    };
  }

  if (coupon.end_date && new Date(coupon.end_date) < now) {
    return {
      valid: false,
      status: 400,
      message: 'This coupon has expired',
      discountAmount: 0,
      qualifyingSubtotal: 0,
      excludedCount: 0,
      eligibleCount: 0,
    };
  }

  if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
    return {
      valid: false,
      status: 400,
      message: 'This coupon has reached its maximum usage limit',
      discountAmount: 0,
      qualifyingSubtotal: 0,
      excludedCount: 0,
      eligibleCount: 0,
    };
  }

  const hasCatRestriction = Array.isArray(coupon.applicable_category_ids) && coupon.applicable_category_ids.length > 0;
  const hasProdRestriction = Array.isArray(coupon.applicable_product_ids) && coupon.applicable_product_ids.length > 0;

  let qualifyingSubtotal = 0;
  let eligibleNormalCount = 0;
  let excludedSaleOrDealCount = 0;
  let restrictedOutCount = 0;

  if (Array.isArray(items) && items.length > 0) {
    for (const item of items) {
      const prodId = item.product_id || item.product?.id || item.id;
      const catalogProd = prodId ? productMap.get(prodId) : undefined;
      const qty = Math.max(1, Number(item.quantity) || 1);

      const inDeal = isItemInDeal(item);
      const onSale = isProductOnSale(catalogProd || item.product);

      if (inDeal || onSale) {
        excludedSaleOrDealCount += qty;
        continue;
      }

      eligibleNormalCount += qty;

      const catId = catalogProd?.category_id || item.category_id || item.product?.category_id;
      const matchProd = hasProdRestriction
        ? Boolean(prodId && coupon.applicable_product_ids!.includes(prodId))
        : true;
      const matchCat = hasCatRestriction
        ? Boolean(catId && coupon.applicable_category_ids!.includes(catId))
        : true;

      if (!matchProd || !matchCat) {
        restrictedOutCount += qty;
        continue;
      }

      const unitPrice = Number(catalogProd?.price ?? item.product_price ?? item.product?.price ?? 0);
      qualifyingSubtotal += Math.max(0, unitPrice) * qty;
    }

    if (eligibleNormalCount === 0) {
      return {
        valid: false,
        status: 400,
        message: 'Coupon codes only apply to regular-priced products and cannot be used on sale or deal items.',
        discountAmount: 0,
        qualifyingSubtotal: 0,
        excludedCount: excludedSaleOrDealCount,
        eligibleCount: 0,
      };
    }

    if (qualifyingSubtotal <= 0 || restrictedOutCount === eligibleNormalCount) {
      return {
        valid: false,
        status: 400,
        message: 'This coupon does not apply to the regular-priced products in your cart.',
        discountAmount: 0,
        qualifyingSubtotal: 0,
        excludedCount: excludedSaleOrDealCount,
        eligibleCount: 0,
      };
    }
  } else {
    qualifyingSubtotal = Math.max(0, Number(fallbackSubtotal) || 0);
  }

  if (coupon.min_order_amount && qualifyingSubtotal < coupon.min_order_amount) {
    const scopeHint = excludedSaleOrDealCount > 0 ? ' on regular-priced products' : '';
    return {
      valid: false,
      status: 400,
      message: `Minimum order amount of ৳${coupon.min_order_amount.toLocaleString()}${scopeHint} required for this coupon`,
      discountAmount: 0,
      qualifyingSubtotal,
      excludedCount: excludedSaleOrDealCount,
      eligibleCount: eligibleNormalCount,
    };
  }

  let discountAmount = 0;
  if (coupon.discount_type === 'percentage') {
    discountAmount = Math.round((qualifyingSubtotal * coupon.discount_value) / 100);
    if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
      discountAmount = coupon.max_discount_amount;
    }
  } else {
    discountAmount = Math.min(qualifyingSubtotal, coupon.discount_value);
  }

  const excludedSuffix =
    excludedSaleOrDealCount > 0 ? ' (applied to regular-priced items only; sale & deal items excluded)' : '';

  return {
    valid: true,
    status: 200,
    message: `Coupon "${coupon.code}" applied! You saved ৳${discountAmount.toLocaleString()}${excludedSuffix}`,
    discountAmount,
    qualifyingSubtotal,
    excludedCount: excludedSaleOrDealCount,
    eligibleCount: eligibleNormalCount,
  };
}
