import fs from 'fs';
import path from 'path';
import { getSupabaseAdminClient } from './supabase';
import { 
  Product, 
  Category, 
  Order, 
  Banner, 
  StoreSetting, 
  PageContent, 
  DeliveryZone, 
  ContactMessage,
  Coupon,
  DealPage,
  GlobalSEOSettings,
  ExpenseRecord,
  SEOMetadata
} from './types';
import { getCategoryIconUrl, matchCategoryIcon } from './categoryIcons';
import {
  normalizeSearchStr,
  stemWord,
  scoreSearchCandidate,
  buildFuzzyTokenMap,
  SearchableFields,
} from './search';

// Local persistence file path
const DATA_FILE = path.join(process.cwd(), 'data', 'store_data.json');

interface InitialData {
  categories: Category[];
  products: Product[];
  banners: Banner[];
  deliveryZones: DeliveryZone[];
  orders: Order[];
  pages: PageContent[];
  settings: Record<string, any>;
  contactMessages: ContactMessage[];
  featured_product_ids?: string[];
  featured_category_ids?: string[];
  coupons?: Coupon[];
  deal_pages?: DealPage[];
  seo_settings?: GlobalSEOSettings;
  expenses?: ExpenseRecord[];
}

const defaultSEOSettings: GlobalSEOSettings = {
  site_title_default: 'Dregital — Modern Retail & Tech Essentials in Bangladesh',
  site_title_template: '%s | Dregital',
  meta_description: 'Shop authentic technology, computer accessories, audio gear, smart watches, fashion and daily essentials in Bangladesh with cash on delivery and fast nationwide delivery.',
  keywords: 'Dregital, Bangladesh ecommerce, gadgets, tech shop Dhaka, smart watch, earbuds, computer accessories',
  canonical_base_url: 'https://dregital.shop',
  og_image: '/banner/banner.png',
  robots_indexing: true,
  entity_overrides: {}
};

const defaultDataset: InitialData = {
  featured_product_ids: [],
  featured_category_ids: ['cat-tech-001', 'cat-food-002', 'cat-clothing-003', 'cat-kids-004', 'cat-home-005', 'cat-other-006'],
  coupons: [
    {
      id: 'cpn-welcome-10',
      code: 'WELCOME10',
      description: '10% off for first-time shoppers on orders over ৳1,000',
      discount_type: 'percentage',
      discount_value: 10,
      min_order_amount: 1000,
      max_discount_amount: 500,
      max_uses: 1000,
      used_count: 0,
      is_active: true,
      created_at: new Date().toISOString()
    },
    {
      id: 'cpn-save-200',
      code: 'DREGITAL200',
      description: 'Flat ৳200 discount on orders above ৳2,500',
      discount_type: 'fixed',
      discount_value: 200,
      min_order_amount: 2500,
      max_discount_amount: null,
      max_uses: 500,
      used_count: 0,
      is_active: true,
      created_at: new Date().toISOString()
    }
  ],
  deal_pages: [
    {
      id: 'deal-flash-sale-01',
      title: 'Mega Flash Sale 2026',
      slug: 'flash-sale',
      subtitle: 'Exclusive discounts available only through this official deal page',
      description: 'Limited-time special prices on curated smart watches, luxury jewelry and tech gadgets. Order now before promotional stock runs out!',
      badge_text: 'LIMITED TIME FLASH SALE',
      banner_url: '/banner/banner.png',
      bg_color: '#000000',
      text_color: '#FFFFFF',
      is_active: true,
      products: [],
      created_at: new Date().toISOString()
    }
  ],
  seo_settings: defaultSEOSettings,
  expenses: [],
  categories: [
    {
      id: 'cat-tech-001',
      parent_id: null,
      name: 'Tech',
      slug: 'tech',
      description: 'Cutting-edge technology, gadgets, computing peripherals and electronics.',
      icon_name: 'Laptop',
      image_url: '/icons/categories/tech.svg',
      display_order: 1,
      is_active: true,
      is_featured: true,
    },
    {
      id: 'cat-food-002',
      parent_id: null,
      name: 'Food',
      slug: 'food',
      description: 'Artisanal provisions, organic pantry essentials, snacks and beverages.',
      icon_name: 'Utensils',
      image_url: '/icons/categories/food.svg',
      display_order: 2,
      is_active: true,
      is_featured: true,
    },
    {
      id: 'cat-clothing-003',
      parent_id: null,
      name: 'Clothing',
      slug: 'clothing',
      description: 'Contemporary apparel, minimalist fashion, and everyday essentials.',
      icon_name: 'Shirt',
      image_url: '/icons/categories/clothing.svg',
      display_order: 3,
      is_active: true,
      is_featured: true,
    },
    {
      id: 'cat-kids-004',
      parent_id: null,
      name: 'Kids',
      slug: 'kids',
      description: 'Creative toys, developmental gear, children apparel and baby products.',
      icon_name: 'Smile',
      image_url: '/icons/categories/kids.svg',
      display_order: 4,
      is_active: true,
      is_featured: true,
    },
    {
      id: 'cat-home-005',
      parent_id: null,
      name: 'Home',
      slug: 'home',
      description: 'Modern home decor, lighting, interior accents and living goods.',
      icon_name: 'Home',
      image_url: '/icons/categories/home.svg',
      display_order: 5,
      is_active: true,
      is_featured: true,
    },
    {
      id: 'cat-other-006',
      parent_id: null,
      name: 'Other',
      slug: 'other',
      description: 'Curated lifestyle accessories, special items, and miscellaneous collections.',
      icon_name: 'Package',
      image_url: '/icons/categories/other.svg',
      display_order: 6,
      is_active: true,
      is_featured: true,
    }
  ],
  products: [],
  banners: [
    {
      id: 'b-hero-01',
      title: 'Welcome to Dregital',
      subtitle: 'Discover curated collections across Tech, Food, Clothing, Kids, Home and more.',
      image_url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80',
      target_url: '/shop',
      button_text: 'EXPLORE',
      display_order: 1,
      is_active: true,
    }
  ],
  deliveryZones: [
    {
      id: 'dz-inside-dhaka',
      name: 'Inside Dhaka',
      charge: 70,
      estimated_days: '24-48 Hours',
      is_active: true,
    },
    {
      id: 'dz-outside-dhaka',
      name: 'Outside Dhaka',
      charge: 130,
      estimated_days: '2-4 Days',
      is_active: true,
    }
  ],
  orders: [],
  pages: [
    {
      id: 'page-about',
      title: 'About Dregital',
      slug: 'about-us',
      content: 'Dregital is an independent modern retail and e-commerce platform in Bangladesh offering genuine tech, food, clothing, kids, and home goods with nationwide delivery.'
    },
    {
      id: 'page-terms',
      title: 'Terms & Conditions',
      slug: 'terms-and-conditions',
      content: 'Welcome to Dregital. By using our website and placing orders, you agree to comply with our store terms and purchasing conditions.'
    },
    {
      id: 'page-privacy',
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      content: 'Your privacy is paramount. We safeguard all personal data, shipping details, and transaction information in accordance with international security best practices.'
    },
    {
      id: 'page-shipping',
      title: 'Shipping Policy',
      slug: 'shipping-policy',
      content: 'We deliver nationwide across all 64 districts in Bangladesh with reliable courier partners. Inside Dhaka: 24-48 Hours. Outside Dhaka: 2-4 Days.'
    },
    {
      id: 'page-refund',
      title: 'Refund & Return Policy',
      slug: 'refund-policy',
      content: 'We offer an easy 7-day replacement warranty for verified manufacturing defects. Please contact support with your order number.'
    }
  ],
  settings: {
    store_name: 'Dregital',
    store_tagline: 'Modern Shopping Destination',
    contact_phone: '+880 1711 000000',
    contact_email: 'support@dregital.com',
    free_shipping_threshold: 5000,
    currency_symbol: '৳',
    order_prefix: 'DRG'
  },
  contactMessages: []
};

function loadData(): InitialData {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        categories: Array.isArray(parsed.categories) ? parsed.categories : defaultDataset.categories,
        products: Array.isArray(parsed.products) ? parsed.products : [],
        banners: Array.isArray(parsed.banners) && parsed.banners.length > 0 ? parsed.banners : defaultDataset.banners,
        deliveryZones: Array.isArray(parsed.deliveryZones) ? parsed.deliveryZones : defaultDataset.deliveryZones,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        pages: Array.isArray(parsed.pages) && parsed.pages.length > 0 ? parsed.pages : defaultDataset.pages,
        settings: { ...defaultDataset.settings, ...(parsed.settings || {}) },
        contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
        featured_product_ids: Array.isArray(parsed.featured_product_ids)
          ? parsed.featured_product_ids
          : (Array.isArray(parsed.settings?.featured_product_ids) ? parsed.settings.featured_product_ids : []),
        featured_category_ids: Array.isArray(parsed.featured_category_ids)
          ? parsed.featured_category_ids
          : (Array.isArray(parsed.settings?.featured_category_ids) ? parsed.settings.featured_category_ids : defaultDataset.featured_category_ids),
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : defaultDataset.coupons || [],
        deal_pages: Array.isArray(parsed.deal_pages) ? parsed.deal_pages : defaultDataset.deal_pages || [],
        seo_settings: parsed.seo_settings && typeof parsed.seo_settings === 'object' ? { ...defaultSEOSettings, ...parsed.seo_settings } : defaultSEOSettings,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      };
    } catch (e) {
      console.error('Error reading local data file, falling back to clean dataset', e);
    }
  }
  return { ...defaultDataset, products: [] };
}

function saveData(data: InitialData) {
  if (process.env.VERCEL) return;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data), 'utf-8');
  } catch (e) {
    console.error('Failed to save local store data:', e);
  }
}


const PRODUCT_CHUNK_SIZE = 250;
const PRODUCT_CHUNK_PREFIX = 'dregital_products_chunk_';

let cachedStoreData: InitialData | null = null;
let lastCloudFetchTime = 0;
let lastCloudUpdatedAt: string | null = null;
let lastSyncedProductsRef: Product[] | null = null;
let lastSyncedChunkCount = 0;
let inFlightLoadPromise: Promise<InitialData> | null = null;

type SearchIndexEntry = SearchableFields;
let cachedSearchIndexStoreRef: InitialData | null = null;
let cachedSearchIndexMap: Map<string, SearchIndexEntry> = new Map();
let cachedSearchVocabulary: Set<string> = new Set();
let cachedProductLookupStoreRef: InitialData | null = null;
let cachedProductBySlugMap: Map<string, Product> = new Map();
let cachedProductByIdMap: Map<string, Product> = new Map();
let cachedCategoryByIdMap: Map<string, Category> = new Map();

function getProductLookupMaps(store: InitialData) {
  if (cachedProductLookupStoreRef === store && cachedProductByIdMap.size === store.products.length) {
    return {
      bySlug: cachedProductBySlugMap,
      byId: cachedProductByIdMap,
      catById: cachedCategoryByIdMap,
    };
  }
  const bySlug = new Map<string, Product>();
  const byId = new Map<string, Product>();
  const catById = new Map<string, Category>();
  for (const c of store.categories) {
    catById.set(c.id, c);
  }
  for (const p of store.products) {
    byId.set(p.id, p);
    if (p.slug) bySlug.set(p.slug, p);
  }
  cachedProductLookupStoreRef = store;
  cachedProductBySlugMap = bySlug;
  cachedProductByIdMap = byId;
  cachedCategoryByIdMap = catById;
  return { bySlug, byId, catById };
}

function getSearchIndex(store: InitialData): { map: Map<string, SearchIndexEntry>; vocab: Set<string> } {
  if (cachedSearchIndexStoreRef === store && cachedSearchIndexMap.size > 0) {
    return { map: cachedSearchIndexMap, vocab: cachedSearchVocabulary };
  }
  const catMap = new Map(store.categories.map(c => [c.id, c]));
  const map = new Map<string, SearchIndexEntry>();
  const vocab = new Set<string>();
  for (const p of store.products) {
    const cat = p.category_id ? catMap.get(p.category_id) : undefined;
    const parentCat = cat?.parent_id ? catMap.get(cat.parent_id) : undefined;
    const variantStr = Array.isArray(p.variants)
      ? p.variants.map(v => `${v.variant_name || ''} ${v.variant_value || ''}`).join(' ')
      : '';
    const optionStr = Array.isArray(p.options)
      ? p.options.map(o => `${o.name || ''} ${(o.values || []).join(' ')}`).join(' ')
      : '';

    const nameNorm = normalizeSearchStr(p.name);
    const coreNorm = normalizeSearchStr(
      `${p.name} ${cat?.name || ''} ${parentCat?.name || ''} ${variantStr} ${optionStr} ${p.sku || ''} ${p.model_number || ''}`
    );
    const fullNorm = normalizeSearchStr(`${coreNorm} ${p.short_description || ''} ${p.description || ''}`);
    const coreWords = coreNorm.split(' ').filter(Boolean);
    for (const w of coreWords) {
      if (w.length >= 3) {
        vocab.add(w);
        vocab.add(stemWord(w));
      }
    }
    map.set(p.id, {
      skuLower: (p.sku || '').toLowerCase(),
      modelLower: (p.model_number || '').toLowerCase(),
      nameLower: p.name.toLowerCase(),
      nameNorm,
      nameCompact: nameNorm.replace(/\s+/g, ''),
      nameWords: new Set(nameNorm.split(' ').filter(Boolean)),
      coreNorm,
      coreCompact: coreNorm.replace(/\s+/g, ''),
      fullNorm,
    });
  }
  cachedSearchIndexStoreRef = store;
  cachedSearchIndexMap = map;
  cachedSearchVocabulary = vocab;
  return { map, vocab };
}

async function fetchStoreDatasetFromCloud(): Promise<{ dataset: InitialData; updatedAt: string | null } | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('setting_value, updated_at')
      .eq('setting_key', 'dregital_store_dataset')
      .maybeSingle();

    if (error || !data?.setting_value || typeof data.setting_value !== 'object') {
      return null;
    }

    const cloudData = data.setting_value;
    let products: Product[] = Array.isArray(cloudData.products) ? cloudData.products : [];

    const chunkCount = typeof cloudData.products_chunk_count === 'number'
      ? cloudData.products_chunk_count
      : 0;

    if (chunkCount > 0) {
      const chunkIndices = Array.from({ length: chunkCount }, (_, i) => i);
      const chunkResults = await Promise.all(
        chunkIndices.map(async (idx) => {
          const { data: chunkRow, error: chunkErr } = await supabase
            .from('store_settings')
            .select('setting_value')
            .eq('setting_key', `${PRODUCT_CHUNK_PREFIX}${idx}`)
            .maybeSingle();
          if (chunkErr || !Array.isArray(chunkRow?.setting_value)) {
            return [] as Product[];
          }
          return chunkRow.setting_value as Product[];
        })
      );

      const chunkedProducts = chunkResults.flat();
      if (chunkedProducts.length > 0) {
        if (products.length > 0) {
          const seen = new Set(chunkedProducts.map(p => p.id));
          products = [...chunkedProducts, ...products.filter(p => !seen.has(p.id))];
        } else {
          products = chunkedProducts;
        }
      }
    }

    const dataset: InitialData = {
      categories: Array.isArray(cloudData.categories) && cloudData.categories.length > 0 ? cloudData.categories : defaultDataset.categories,
      products,
      banners: Array.isArray(cloudData.banners) && cloudData.banners.length > 0 ? cloudData.banners : defaultDataset.banners,
      deliveryZones: Array.isArray(cloudData.deliveryZones) ? cloudData.deliveryZones : defaultDataset.deliveryZones,
      orders: Array.isArray(cloudData.orders) ? cloudData.orders : [],
      pages: Array.isArray(cloudData.pages) && cloudData.pages.length > 0 ? cloudData.pages : defaultDataset.pages,
      settings: { ...defaultDataset.settings, ...(cloudData.settings || {}) },
      contactMessages: Array.isArray(cloudData.contactMessages) ? cloudData.contactMessages : [],
      featured_product_ids: Array.isArray(cloudData.featured_product_ids)
        ? cloudData.featured_product_ids
        : (Array.isArray(cloudData.settings?.featured_product_ids) ? cloudData.settings.featured_product_ids : []),
      featured_category_ids: Array.isArray(cloudData.featured_category_ids)
        ? cloudData.featured_category_ids
        : (Array.isArray(cloudData.settings?.featured_category_ids) ? cloudData.settings.featured_category_ids : defaultDataset.featured_category_ids),
      coupons: Array.isArray(cloudData.coupons) ? cloudData.coupons : defaultDataset.coupons || [],
      deal_pages: Array.isArray(cloudData.deal_pages) ? cloudData.deal_pages : defaultDataset.deal_pages || [],
      seo_settings: cloudData.seo_settings && typeof cloudData.seo_settings === 'object' ? { ...defaultSEOSettings, ...cloudData.seo_settings } : defaultSEOSettings,
      expenses: Array.isArray(cloudData.expenses) ? cloudData.expenses : [],
    };
    return { dataset, updatedAt: typeof data.updated_at === 'string' ? data.updated_at : null };
  } catch (e) {
    console.error('Error loading store dataset from Supabase:', e);
    return null;
  }
}

async function loadDataAsync(): Promise<InitialData> {
  const now = Date.now();
  if (cachedStoreData && (now - lastCloudFetchTime < 15000)) {
    return cachedStoreData;
  }

  if (inFlightLoadPromise) {
    return inFlightLoadPromise;
  }

  inFlightLoadPromise = (async () => {
    try {
      // Fast lightweight version check when cache is already warm
      if (cachedStoreData && lastCloudUpdatedAt) {
        const supabase = getSupabaseAdminClient();
        if (supabase) {
          try {
            const { data: metaRow } = await supabase
              .from('store_settings')
              .select('updated_at')
              .eq('setting_key', 'dregital_store_dataset')
              .maybeSingle();
            if (metaRow?.updated_at && metaRow.updated_at === lastCloudUpdatedAt) {
              lastCloudFetchTime = Date.now();
              return cachedStoreData;
            }
          } catch {
            // Fall through to full load
          }
        }
      }

      const cloud = await fetchStoreDatasetFromCloud();
      if (cloud) {
        cachedStoreData = cloud.dataset;
        lastCloudUpdatedAt = cloud.updatedAt;
        lastCloudFetchTime = Date.now();
        lastSyncedProductsRef = cloud.dataset.products;
        lastSyncedChunkCount = Math.ceil(cloud.dataset.products.length / PRODUCT_CHUNK_SIZE);
        cachedSearchIndexStoreRef = null;
        cachedProductLookupStoreRef = null;
        return cloud.dataset;
      }

      const local = loadData();
      cachedStoreData = local;
      lastCloudFetchTime = Date.now();
      cachedSearchIndexStoreRef = null;
      cachedProductLookupStoreRef = null;
      return local;
    } finally {
      inFlightLoadPromise = null;
    }
  })();

  return inFlightLoadPromise;
}

async function saveDataAsync(
  data: InitialData,
  options?: { chunkIndices?: number[]; productsUnchanged?: boolean }
): Promise<void> {
  const timestamp = new Date().toISOString();
  cachedStoreData = data;
  lastCloudFetchTime = Date.now();
  lastCloudUpdatedAt = timestamp;
  cachedSearchIndexStoreRef = null;
  cachedProductLookupStoreRef = null;
  saveData(data);

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const products = Array.isArray(data.products) ? data.products : [];

      if (products.length > PRODUCT_CHUNK_SIZE) {
        const totalChunks = Math.ceil(products.length / PRODUCT_CHUNK_SIZE);
        const skipChunks =
          options?.productsUnchanged ||
          (lastSyncedProductsRef === products && lastSyncedChunkCount === totalChunks && !options?.chunkIndices);

        if (!skipChunks) {
          const targetIndices = options?.chunkIndices
            ? Array.from(new Set(options.chunkIndices.filter(idx => idx >= 0 && idx < totalChunks)))
            : Array.from({ length: totalChunks }, (_, idx) => idx);

          for (let i = 0; i < targetIndices.length; i += 4) {
            const batchIndices = targetIndices.slice(i, i + 4);
            await Promise.all(
              batchIndices.map((chunkIdx) => {
                const start = chunkIdx * PRODUCT_CHUNK_SIZE;
                const chunk = products.slice(start, start + PRODUCT_CHUNK_SIZE);
                return supabase.from('store_settings').upsert({
                  setting_key: `${PRODUCT_CHUNK_PREFIX}${chunkIdx}`,
                  setting_value: chunk,
                  updated_at: timestamp
                }, { onConflict: 'setting_key' });
              })
            );
          }
        }

        lastSyncedProductsRef = products;
        lastSyncedChunkCount = totalChunks;

        const { error: metaErr } = await supabase.from('store_settings').upsert({
          setting_key: 'dregital_store_dataset',
          setting_value: { ...data, products: [], products_chunk_count: totalChunks },
          updated_at: timestamp
        }, { onConflict: 'setting_key' });
        if (metaErr) throw metaErr;
      } else {
        lastSyncedProductsRef = products;
        lastSyncedChunkCount = 0;
        const { error: metaErr } = await supabase.from('store_settings').upsert({
          setting_key: 'dregital_store_dataset',
          setting_value: { ...data, products_chunk_count: 0 },
          updated_at: timestamp
        }, { onConflict: 'setting_key' });
        if (metaErr) throw metaErr;
      }
    } catch (e) {
      console.error('Failed to sync store dataset to Supabase:', e);
      throw e;
    }
  }
}

function normalizeOrder(order: any): Order {
  const deliveryAddress = order.delivery_address || order.shipping_address || '';
  const area = order.area || order.shipping_city || '';
  const district = order.district || order.shipping_district || '';
  const notes = order.notes ?? order.customer_notes ?? null;
  const discount = Number(order.discount ?? order.discount_amount ?? 0);
  const total = Number(order.total ?? order.total_amount ?? 0);

  return {
    ...order,
    delivery_address: deliveryAddress,
    shipping_address: order.shipping_address || deliveryAddress,
    area,
    shipping_city: order.shipping_city || area,
    district,
    shipping_district: order.shipping_district || district,
    notes,
    customer_notes: order.customer_notes ?? notes,
    discount,
    discount_amount: Number(order.discount_amount ?? discount),
    total,
    total_amount: Number(order.total_amount ?? total),
  };
}

export const db = {
  // PRODUCTS
  async getProducts(options: {
    categorySlug?: string;
    search?: string;
    featured?: boolean;
    bestseller?: boolean;
    inStock?: boolean;
    onSale?: boolean;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'popular';
    limit?: number;
    offset?: number;
    includeInactive?: boolean;
    excludeIds?: string[];
  } = {}): Promise<{ products: Product[]; total: number; didYouMean?: string | null }> {
    const store = await loadDataAsync();
    const catMap = new Map(store.categories.map(c => [c.id, c]));
    let list = [...store.products];

    // Filter inactive products unless requested (e.g., in admin dashboard)
    if (!options.includeInactive) {
      list = list.filter(p => p.is_active !== false);
    }

    if (options.excludeIds && options.excludeIds.length > 0) {
      const excluded = new Set(options.excludeIds);
      list = list.filter(p => !excluded.has(p.id));
    }

    if (options.categorySlug) {
      const cat = store.categories.find(c => c.slug === options.categorySlug || c.id === options.categorySlug);
      if (cat) {
        const childCatIds = store.categories.filter(c => c.parent_id === cat.id).map(c => c.id);
        const matchIds = [cat.id, ...childCatIds];
        list = list.filter(p => matchIds.includes(p.category_id || ''));
      } else {
        list = [];
      }
    }

    if (options.featured) list = list.filter(p => p.is_featured);
    if (options.bestseller) list = list.filter(p => p.is_bestseller);
    if (options.inStock) list = list.filter(p => p.stock_quantity > 0);
    if (options.onSale) list = list.filter(p => Boolean(p.original_price && p.original_price > p.price));
    if (options.minPrice !== undefined) list = list.filter(p => p.price >= options.minPrice!);
    if (options.maxPrice !== undefined) list = list.filter(p => p.price <= options.maxPrice!);

    const searchScores = new Map<string, number>();
    let didYouMean: string | null = null;

    if (options.search && options.search.trim()) {
      const { map: searchIdx, vocab } = getSearchIndex(store);
      const rawQ = options.search.trim().toLowerCase();
      const normQ = normalizeSearchStr(options.search);
      const compactQ = normQ.replace(/\s+/g, '');
      const tokens = normQ.split(' ').filter(Boolean);

      const { map: fuzzyMap, correctedQuery } = buildFuzzyTokenMap(tokens, vocab);
      const scored: { prod: Product; score: number }[] = [];

      // Pass 1: Exact, stemmed, synonym, and compact matching
      for (const p of list) {
        const entry = searchIdx.get(p.id);
        if (!entry) continue;
        const { score } = scoreSearchCandidate(
          entry,
          rawQ,
          normQ,
          compactQ,
          tokens,
          p.stock_quantity
        );
        if (score > 0) {
          scored.push({ prod: p, score });
        }
      }

      // Pass 2: Typo/fuzzy rescue when exact+synonym matches are sparse
      if (scored.length === 0 && fuzzyMap.size > 0) {
        for (const p of list) {
          const entry = searchIdx.get(p.id);
          if (!entry) continue;
          const { score } = scoreSearchCandidate(
            entry,
            rawQ,
            normQ,
            compactQ,
            tokens,
            p.stock_quantity,
            fuzzyMap
          );
          if (score > 0) {
            scored.push({ prod: p, score });
          }
        }
        if (scored.length > 0 && correctedQuery) {
          didYouMean = correctedQuery;
        }
      }

      // Pass 3: Partial multi-word fallback
      if (scored.length === 0 && tokens.length > 1) {
        const minHits = Math.max(1, Math.ceil(tokens.length / 2));
        for (const p of list) {
          const entry = searchIdx.get(p.id);
          if (!entry) continue;
          const hits = tokens.filter(t => {
            const cw = fuzzyMap.get(t);
            return entry.coreNorm.includes(t) || entry.coreNorm.includes(stemWord(t)) || (cw ? entry.coreNorm.includes(cw) : false);
          }).length;
          if (hits >= minHits) {
            const score = hits * 30 + (p.stock_quantity > 0 ? 5 : 0);
            scored.push({ prod: p, score });
          }
        }
        if (scored.length > 0 && correctedQuery) {
          didYouMean = correctedQuery;
        }
      }

      list = scored.map(s => {
        searchScores.set(s.prod.id, s.score);
        return s.prod;
      });
    }

    if (options.sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (options.sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (options.sortBy === 'popular') {
      list.sort((a, b) => (b.rating_count || 0) - (a.rating_count || 0));
    } else if (options.search && searchScores.size > 0) {
      list.sort((a, b) => {
        const diff = (searchScores.get(b.id) || 0) - (searchScores.get(a.id) || 0);
        if (diff !== 0) return diff;
        return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
      });
    } else {
      list.sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());
    }

    // Populate category info
    const enrichedList = list.map(prod => ({
      ...prod,
      category: (prod.category_id ? catMap.get(prod.category_id) : undefined) || null
    }));

    const total = enrichedList.length;
    const offset = options.offset || 0;
    const limit = options.limit || enrichedList.length;
    const paginated = enrichedList.slice(offset, offset + limit);

    return { products: paginated, total, didYouMean };
  },

  async getProductBySlug(slugOrId: string): Promise<Product | null> {
    const store = await loadDataAsync();
    const { bySlug, byId, catById } = getProductLookupMaps(store);
    const found = bySlug.get(slugOrId) || byId.get(slugOrId);
    if (!found) return null;
    const category = (found.category_id ? catById.get(found.category_id) : undefined) || null;
    return { ...found, category };
  },

  async getProductDetailWithRelated(
    slugOrId: string,
    relatedLimit = 4
  ): Promise<{ product: Product | null; relatedProducts: Product[] }> {
    const store = await loadDataAsync();
    const { bySlug, byId, catById } = getProductLookupMaps(store);
    const found = bySlug.get(slugOrId) || byId.get(slugOrId);
    if (!found) {
      return { product: null, relatedProducts: [] };
    }

    const category = (found.category_id ? catById.get(found.category_id) : undefined) || null;
    const product: Product = { ...found, category };

    if (relatedLimit <= 0) {
      return { product, relatedProducts: [] };
    }

    const matchIds = new Set<string>();
    if (category) {
      matchIds.add(category.id);
      for (const c of store.categories) {
        if (c.parent_id === category.id) matchIds.add(c.id);
      }
    }

    // Track top N active related products by created_at without sorting the entire category
    const top: { prod: Product; ts: number }[] = [];
    for (const p of store.products) {
      if (p.id === found.id || p.is_active === false) continue;
      if (matchIds.size > 0 && !matchIds.has(p.category_id || '')) continue;

      const ts = p.created_at ? new Date(p.created_at).getTime() : 0;
      if (top.length < relatedLimit) {
        top.push({ prod: p, ts });
        if (top.length === relatedLimit) {
          top.sort((a, b) => b.ts - a.ts);
        }
      } else if (ts > top[top.length - 1].ts) {
        top[top.length - 1] = { prod: p, ts };
        top.sort((a, b) => b.ts - a.ts);
      }
    }
    if (top.length > 1 && top.length < relatedLimit) {
      top.sort((a, b) => b.ts - a.ts);
    }

    const relatedProducts = top.map(({ prod }) => ({
      ...prod,
      category: (prod.category_id ? catById.get(prod.category_id) : undefined) || null
    }));

    return { product, relatedProducts };
  },

  async createProduct(productData: Partial<Product>): Promise<Product> {
    const store = await loadDataAsync();
    const id = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const baseSlug = (productData.name || 'product')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    // Check slug collision
    let finalSlug = productData.slug || baseSlug;
    if (store.products.some(p => p.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const newProd: Product = {
      id,
      name: productData.name?.trim() || 'Untitled Product',
      slug: finalSlug,
      sku: productData.sku?.trim() || `DRG-${Date.now().toString().slice(-6)}`,
      model_number: productData.model_number?.trim() || '',
      short_description: productData.short_description?.trim() || '',
      description: productData.description?.trim() || '',
      price: Number(productData.price) || 0,
      original_price: productData.original_price ? Number(productData.original_price) : null,
      cost_price: productData.cost_price ? Number(productData.cost_price) : null,
      stock_quantity: Number(productData.stock_quantity) >= 0 ? Number(productData.stock_quantity) : 0,
      low_stock_threshold: Number(productData.low_stock_threshold) || 5,
      category_id: productData.category_id || null,
      image_url: productData.image_url || '',
      images: Array.isArray(productData.images) && productData.images.length > 0 
        ? productData.images 
        : productData.image_url 
          ? [{ id: `img-${Date.now()}`, product_id: id, image_url: productData.image_url, display_order: 1, is_primary: true }]
          : [],
      specifications: productData.specifications || {},
      variants: Array.isArray(productData.variants) ? productData.variants : [],
      options: Array.isArray(productData.options) ? productData.options : [],
      is_active: productData.is_active !== undefined ? Boolean(productData.is_active) : true,
      is_featured: Boolean(productData.is_featured),
      is_bestseller: Boolean(productData.is_bestseller),
      warranty_info: productData.warranty_info || '',
      rating_average: 5.0,
      rating_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    store.products.unshift(newProd);
    await saveDataAsync(store);
    return newProd;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const store = await loadDataAsync();
    const index = store.products.findIndex(p => p.id === id);
    if (index === -1) return null;

    const current = store.products[index];
    const updated: Product = {
      ...current,
      ...updates,
      name: updates.name !== undefined ? updates.name.trim() : current.name,
      price: updates.price !== undefined ? Number(updates.price) : current.price,
      original_price: updates.original_price !== undefined ? (updates.original_price ? Number(updates.original_price) : null) : current.original_price,
      stock_quantity: updates.stock_quantity !== undefined ? Number(updates.stock_quantity) : current.stock_quantity,
      low_stock_threshold: updates.low_stock_threshold !== undefined ? Number(updates.low_stock_threshold) : current.low_stock_threshold,
      is_active: updates.is_active !== undefined ? Boolean(updates.is_active) : current.is_active,
      is_featured: updates.is_featured !== undefined ? Boolean(updates.is_featured) : current.is_featured,
      is_bestseller: updates.is_bestseller !== undefined ? Boolean(updates.is_bestseller) : current.is_bestseller,
      specifications: updates.specifications !== undefined ? updates.specifications : current.specifications,
      variants: updates.variants !== undefined ? updates.variants : current.variants,
      options: updates.options !== undefined ? updates.options : current.options,
      images: updates.images !== undefined ? updates.images : current.images,
      image_url: updates.image_url !== undefined ? updates.image_url : current.image_url,
      updated_at: new Date().toISOString()
    };

    store.products[index] = updated;
    const changedChunk = Math.floor(index / PRODUCT_CHUNK_SIZE);
    await saveDataAsync(store, { chunkIndices: [changedChunk] });
    return updated;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const store = await loadDataAsync();
    const initialLen = store.products.length;
    store.products = store.products.filter(p => p.id !== id);
    await saveDataAsync(store);
    return store.products.length < initialLen;
  },

  // CATEGORIES
  async getCategories(includeInactive = false): Promise<Category[]> {
    const store = await loadDataAsync();
    let list = [...store.categories];
    if (!includeInactive) {
      list = list.filter(c => c.is_active !== false);
    }
    // Automatically ensure every category has a matching professional SVG icon
    list = list.map(c => ({
      ...c,
      image_url: getCategoryIconUrl(c)
    }));
    return list.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  },

  async getCategoryTree(): Promise<Category[]> {
    const all = await this.getCategories(false);
    const topLevel = all.filter(c => !c.parent_id);
    return topLevel.map(parent => ({
      ...parent,
      children: all.filter(c => c.parent_id === parent.id)
    }));
  },

  async getCategoryBySlug(slugOrId: string): Promise<Category | null> {
    const all = await this.getCategories(true);
    return all.find(c => c.slug === slugOrId || c.id === slugOrId) || null;
  },

  async createCategory(cat: Partial<Category>): Promise<Category> {
    const store = await loadDataAsync();
    const id = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const baseSlug = (cat.name || 'category')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Match appropriate category icon automatically based on name and meaning
    const matched = matchCategoryIcon(`${cat.name || ''} ${cat.slug || ''}`);
    const resolvedIconUrl = cat.image_url && cat.image_url.startsWith('/icons/categories/')
      ? cat.image_url
      : matched.iconUrl;

    const newCat: Category = {
      id,
      name: cat.name?.trim() || 'New Category',
      slug: cat.slug?.trim() || baseSlug,
      parent_id: cat.parent_id || null,
      description: cat.description?.trim() || '',
      image_url: resolvedIconUrl,
      banner_url: cat.banner_url || null,
      icon_name: cat.icon_name && cat.icon_name !== 'Tag' ? cat.icon_name : matched.iconName,
      display_order: cat.display_order !== undefined ? Number(cat.display_order) : store.categories.length + 1,
      is_active: cat.is_active !== undefined ? Boolean(cat.is_active) : true,
      is_featured: Boolean(cat.is_featured),
      created_at: new Date().toISOString()
    };

    store.categories.push(newCat);
    await saveDataAsync(store);
    return newCat;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    const store = await loadDataAsync();
    const index = store.categories.findIndex(c => c.id === id);
    if (index === -1) return null;

    let finalImageUrl = updates.image_url !== undefined ? updates.image_url : store.categories[index].image_url;
    if (!finalImageUrl || !finalImageUrl.startsWith('/icons/categories/')) {
      finalImageUrl = getCategoryIconUrl({
        name: updates.name || store.categories[index].name,
        slug: updates.slug || store.categories[index].slug,
        image_url: finalImageUrl
      });
    }

    const updated: Category = {
      ...store.categories[index],
      ...updates,
      name: updates.name !== undefined ? updates.name.trim() : store.categories[index].name,
      slug: updates.slug !== undefined ? updates.slug.trim() : store.categories[index].slug,
      image_url: finalImageUrl,
      display_order: updates.display_order !== undefined ? Number(updates.display_order) : store.categories[index].display_order,
      is_active: updates.is_active !== undefined ? Boolean(updates.is_active) : store.categories[index].is_active,
    };

    store.categories[index] = updated;
    await saveDataAsync(store);
    return updated;
  },

  async deleteCategory(id: string, reassignTo: string | null = null): Promise<boolean> {
    const store = await loadDataAsync();
    const catToDelete = store.categories.find(c => c.id === id);
    if (!catToDelete) return false;

    // Reassign products if requested or nullify category_id
    store.products = store.products.map(p => {
      if (p.category_id === id) {
        return { ...p, category_id: reassignTo || null };
      }
      return p;
    });

    // Reassign child categories to root or to reassignTo
    store.categories = store.categories.map(c => {
      if (c.parent_id === id) {
        return { ...c, parent_id: reassignTo || null };
      }
      return c;
    });

    store.categories = store.categories.filter(c => c.id !== id);
    await saveDataAsync(store);
    return true;
  },

  // BANNERS
  async getBanners(includeInactive: boolean = false): Promise<Banner[]> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        let query = supabase.from('banners').select('*').order('display_order', { ascending: true });
        if (!includeInactive) {
          query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (!error && Array.isArray(data) && data.length > 0) {
          return data;
        }
      } catch (err) {
        console.error('Error fetching banners from Supabase:', err);
      }
    }
    const store = await loadDataAsync();
    const list = store.banners || defaultDataset.banners;
    return includeInactive ? list : list.filter(b => b.is_active !== false);
  },

  async updateBanners(banners: Banner[]): Promise<Banner[]> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        await supabase.from('banners').delete().neq('id', 'dummy_id_to_match_all');
        if (banners.length > 0) {
          const { error } = await supabase.from('banners').insert(banners);
          if (error) console.error('Error inserting banners into Supabase:', error);
        }
      } catch (err) {
        console.error('Error updating banners in Supabase:', err);
      }
    }
    const store = await loadDataAsync();
    store.banners = banners;
    await saveDataAsync(store);
    return store.banners;
  },

  // DELIVERY ZONES
  async getDeliveryZones(): Promise<DeliveryZone[]> {
    const store = await loadDataAsync();
    return store.deliveryZones || defaultDataset.deliveryZones;
  },

  // ORDERS
  async getOrders(options: { search?: string; status?: string } = {}): Promise<Order[]> {
    const store = await loadDataAsync();
    let list = (store.orders || []).map(normalizeOrder);
    if (options.status) {
      list = list.filter(o => o.order_status.toLowerCase() === options.status?.toLowerCase());
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      list = list.filter(o =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.includes(q)
      );
    }
    return list;
  },

  async getOrderById(id: string): Promise<Order | null> {
    const store = await loadDataAsync();
    const found = store.orders.find(o => o.id === id || o.order_number === id);
    return found ? normalizeOrder(found) : null;
  },

  async getOrderByIdOrNumber(idOrNumber: string): Promise<Order | null> {
    const store = await loadDataAsync();
    const found = store.orders.find(o => o.id === idOrNumber || o.order_number === idOrNumber);
    return found ? normalizeOrder(found) : null;
  },

  async trackOrder(orderNumber: string, phone: string): Promise<Order | null> {
    const store = await loadDataAsync();
    const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10);
    const found = store.orders.find(o => 
      o.order_number.toLowerCase() === orderNumber.toLowerCase().trim() &&
      o.customer_phone.replace(/\D/g, '').slice(-10) === cleanPhone
    );
    return found ? normalizeOrder(found) : null;
  },

  async createOrder(orderData: Partial<Order>): Promise<Order> {
    const store = await loadDataAsync();
    const id = `ord-${Date.now()}`;
    const count = store.orders.length + 1001;
    const orderNumber = `DRG-${new Date().getFullYear()}-${count}`;

    const shippingAddress = orderData.delivery_address || orderData.shipping_address || '';
    const shippingCity = orderData.area || orderData.shipping_city || 'Dhaka';
    const shippingDistrict = orderData.district || orderData.shipping_district || 'Dhaka';
    const customerNotes = orderData.notes ?? orderData.customer_notes ?? null;
    const discountAmount = Number(orderData.discount_amount ?? orderData.discount ?? 0) || 0;
    const totalAmount = Number(orderData.total_amount ?? orderData.total ?? 0) || 0;

    const newOrder: Order = normalizeOrder({
      id,
      order_number: orderNumber,
      customer_id: orderData.customer_id || null,
      customer_name: orderData.customer_name || 'Guest Customer',
      customer_phone: orderData.customer_phone || '',
      customer_email: orderData.customer_email || null,
      shipping_address: shippingAddress,
      delivery_address: shippingAddress,
      shipping_city: shippingCity,
      area: shippingCity,
      shipping_district: shippingDistrict,
      district: shippingDistrict,
      order_status: 'Pending',
      payment_method: orderData.payment_method || 'Cash on Delivery',
      payment_status: 'Pending',
      subtotal: Number(orderData.subtotal) || 0,
      delivery_charge: Number(orderData.delivery_charge) || 0,
      discount_amount: discountAmount,
      discount: discountAmount,
      total_amount: totalAmount,
      total: totalAmount,
      customer_notes: customerNotes,
      notes: customerNotes,
      admin_notes: null,
      items: orderData.items || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    // Decrement stock for ordered items
    if (Array.isArray(newOrder.items)) {
      for (const item of newOrder.items) {
        const prodIndex = store.products.findIndex(p => p.id === item.product_id);
        if (prodIndex !== -1) {
          const currentQty = store.products[prodIndex].stock_quantity;
          store.products[prodIndex].stock_quantity = Math.max(0, currentQty - (item.quantity || 1));
        }
      }
    }

    // Increment coupon usage count if coupon applied
    const couponCode = (orderData as any).coupon_code;
    if (couponCode && typeof couponCode === 'string') {
      const cpn = (store.coupons || []).find(c => c.code.toUpperCase() === couponCode.trim().toUpperCase());
      if (cpn) {
        cpn.used_count = (cpn.used_count || 0) + 1;
      }
    }

    store.orders.unshift(newOrder);
    await saveDataAsync(store);
    return newOrder;
  },

  async updateOrderStatus(id: string, order_status: any, payment_status_or_tracking?: any): Promise<Order | null> {
    const store = await loadDataAsync();
    const index = store.orders.findIndex(o => o.id === id || o.order_number === id);
    if (index === -1) return null;

    store.orders[index].order_status = order_status;
    if (payment_status_or_tracking) {
      if (['Pending', 'Paid', 'Failed', 'Refunded'].includes(payment_status_or_tracking)) {
        store.orders[index].payment_status = payment_status_or_tracking;
      } else {
        (store.orders[index] as any).tracking_number = payment_status_or_tracking;
      }
    }
    store.orders[index].updated_at = new Date().toISOString();

    await saveDataAsync(store);
    return normalizeOrder(store.orders[index]);
  },

  // PAGES
  async getPage(slug: string): Promise<PageContent | null> {
    const store = await loadDataAsync();
    const found = (store.pages || defaultDataset.pages).find(p => p.slug === slug);
    if (found) return found;
    return defaultDataset.pages.find(p => p.slug === slug) || null;
  },

  // CONTACT MESSAGES
  async getContactMessages(): Promise<ContactMessage[]> {
    const store = await loadDataAsync();
    return store.contactMessages || [];
  },

  async saveContactMessage(msg: Partial<ContactMessage>): Promise<ContactMessage> {
    const store = await loadDataAsync();
    const newMsg: ContactMessage = {
      id: `msg-${Date.now()}`,
      name: msg.name || 'Anonymous',
      email: msg.email || '',
      phone: msg.phone || '',
      subject: msg.subject || 'Inquiry',
      message: msg.message || '',
      is_read: false,
      created_at: new Date().toISOString()
    };
    store.contactMessages.unshift(newMsg);
    await saveDataAsync(store);
    return newMsg;
  },

  // SETTINGS
  async getSettings(): Promise<Record<string, any>> {
    const store = await loadDataAsync();
    return store.settings || defaultDataset.settings;
  },

  async updateSettings(keyOrObj: any, value?: any): Promise<Record<string, any>> {
    const store = await loadDataAsync();
    if (typeof keyOrObj === 'string') {
      store.settings[keyOrObj] = value;
    } else if (typeof keyOrObj === 'object') {
      store.settings = { ...store.settings, ...keyOrObj };
    }
    await saveDataAsync(store, { productsUnchanged: true });
    return store.settings;
  },

  // FEATURED PRODUCTS (3x3 Grid on Homepage - Up to 9 products)
  async getFeaturedProductIds(): Promise<string[]> {
    const store = await loadDataAsync();
    return Array.isArray(store.featured_product_ids) ? store.featured_product_ids.slice(0, 9) : [];
  },

  async getFeaturedProducts(): Promise<Product[]> {
    const store = await loadDataAsync();
    const activeProducts = store.products.filter(p => p.is_active !== false);
    const featuredIds = (store.featured_product_ids || []).slice(0, 9);

    const orderedFeatured: Product[] = [];
    const seenIds = new Set<string>();

    // 1. Add explicitly configured featured products in their specified order
    for (const id of featuredIds) {
      const found = activeProducts.find(p => p.id === id);
      if (found && !seenIds.has(found.id)) {
        orderedFeatured.push(found);
        seenIds.add(found.id);
      }
    }

    // 2. Also check any products marked with is_featured === true that weren't in the list
    if (orderedFeatured.length < 9) {
      for (const p of activeProducts) {
        if (p.is_featured && !seenIds.has(p.id)) {
          orderedFeatured.push(p);
          seenIds.add(p.id);
          if (orderedFeatured.length >= 9) break;
        }
      }
    }

    // 3. If still fewer than 9 (e.g. no products selected yet), fill up to 9 with latest active products so 3x3 grid is complete
    if (orderedFeatured.length < 9) {
      for (const p of activeProducts) {
        if (!seenIds.has(p.id)) {
          orderedFeatured.push(p);
          seenIds.add(p.id);
          if (orderedFeatured.length >= 9) break;
        }
      }
    }

    return orderedFeatured.slice(0, 9);
  },

  async setFeaturedProducts(productIds: string[]): Promise<Product[]> {
    const store = await loadDataAsync();
    // Limit to at most 9 products
    const cleanIds = Array.from(new Set(productIds.filter(Boolean))).slice(0, 9);
    store.featured_product_ids = cleanIds;
    if (!store.settings) store.settings = {};
    store.settings.featured_product_ids = cleanIds;

    // Sync is_featured flag across all products and track only modified chunks
    const idSet = new Set(cleanIds);
    const changedChunks = new Set<number>();
    store.products = store.products.map((p, idx) => {
      const nextFeatured = idSet.has(p.id);
      if (Boolean(p.is_featured) !== nextFeatured) {
        changedChunks.add(Math.floor(idx / PRODUCT_CHUNK_SIZE));
        return { ...p, is_featured: nextFeatured };
      }
      return p;
    });

    await saveDataAsync(store, { chunkIndices: Array.from(changedChunks) });
    return this.getFeaturedProducts();
  },

  // FEATURED CATEGORIES (Header Navigation Bar Categories)
  // Crucial: Completely independent of homepage category animation (which uses getCategories(false))
  async getHeaderFeaturedCategoryIds(): Promise<string[]> {
    const store = await loadDataAsync();
    return Array.isArray(store.featured_category_ids) && store.featured_category_ids.length > 0
      ? store.featured_category_ids
      : defaultDataset.featured_category_ids || [];
  },

  async getHeaderFeaturedCategories(): Promise<Category[]> {
    const store = await loadDataAsync();
    const allActive = store.categories
      .filter(c => c.is_active !== false)
      .map(c => ({
        ...c,
        image_url: getCategoryIconUrl(c)
      }));

    const headerIds = store.featured_category_ids || [];
    if (headerIds.length === 0) {
      // Default top 6 if not customized
      const defaultSlugs = ['tech', 'food', 'clothing', 'kids', 'home', 'other'];
      const defaults = defaultSlugs
        .map(s => allActive.find(c => c.slug === s || c.id === s))
        .filter((c): c is Category => Boolean(c));
      if (defaults.length > 0) return defaults;
      return allActive.slice(0, 6);
    }

    // Match configured order
    const result: Category[] = [];
    const seen = new Set<string>();
    for (const idOrSlug of headerIds) {
      const found = allActive.find(c => c.id === idOrSlug || c.slug === idOrSlug);
      if (found && !seen.has(found.id)) {
        result.push(found);
        seen.add(found.id);
      }
    }

    return result.length > 0 ? result : allActive.slice(0, 6);
  },

  async setHeaderFeaturedCategories(categoryIds: string[]): Promise<Category[]> {
    const store = await loadDataAsync();
    const cleanIds = Array.from(new Set(categoryIds.filter(Boolean)));
    store.featured_category_ids = cleanIds;
    if (!store.settings) store.settings = {};
    store.settings.featured_category_ids = cleanIds;

    await saveDataAsync(store);
    return this.getHeaderFeaturedCategories();
  },

  // --- 1. DISCOUNT & COUPONS ---
  async getCoupons(): Promise<Coupon[]> {
    const store = await loadDataAsync();
    return store.coupons || [];
  },

  async getCouponByCode(code: string): Promise<Coupon | null> {
    const store = await loadDataAsync();
    const clean = code.trim().toUpperCase();
    return (store.coupons || []).find(c => c.code.toUpperCase() === clean) || null;
  },

  async createCoupon(data: Partial<Coupon>): Promise<Coupon> {
    const store = await loadDataAsync();
    const id = `cpn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newCoupon: Coupon = {
      id,
      code: (data.code || `PROMO${Math.floor(Math.random() * 900 + 100)}`).trim().toUpperCase(),
      description: data.description || '',
      discount_type: data.discount_type === 'percentage' ? 'percentage' : 'fixed',
      discount_value: Number(data.discount_value) || 0,
      min_order_amount: data.min_order_amount ? Number(data.min_order_amount) : 0,
      max_discount_amount: data.max_discount_amount ? Number(data.max_discount_amount) : null,
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      max_uses: data.max_uses ? Number(data.max_uses) : null,
      used_count: 0,
      is_active: data.is_active !== false,
      applicable_category_ids: Array.isArray(data.applicable_category_ids) ? data.applicable_category_ids : [],
      applicable_product_ids: Array.isArray(data.applicable_product_ids) ? data.applicable_product_ids : [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (!store.coupons) store.coupons = [];
    store.coupons.unshift(newCoupon);
    await saveDataAsync(store);
    return newCoupon;
  },

  async updateCoupon(id: string, data: Partial<Coupon>): Promise<Coupon | null> {
    const store = await loadDataAsync();
    if (!store.coupons) store.coupons = [];
    const index = store.coupons.findIndex(c => c.id === id);
    if (index === -1) return null;
    const existing = store.coupons[index];
    const updated: Coupon = {
      ...existing,
      ...data,
      code: data.code ? data.code.trim().toUpperCase() : existing.code,
      updated_at: new Date().toISOString()
    };
    store.coupons[index] = updated;
    await saveDataAsync(store);
    return updated;
  },

  async deleteCoupon(id: string): Promise<boolean> {
    const store = await loadDataAsync();
    if (!store.coupons) return false;
    const initialLen = store.coupons.length;
    store.coupons = store.coupons.filter(c => c.id !== id);
    await saveDataAsync(store);
    return store.coupons.length < initialLen;
  },

  async incrementCouponUsage(idOrCode: string): Promise<void> {
    const store = await loadDataAsync();
    if (!store.coupons) return;
    const coupon = store.coupons.find(c => c.id === idOrCode || c.code.toUpperCase() === idOrCode.toUpperCase());
    if (coupon) {
      coupon.used_count = (coupon.used_count || 0) + 1;
      coupon.updated_at = new Date().toISOString();
      await saveDataAsync(store);
    }
  },

  // --- 2. DEAL PAGE MAKER ---
  async getDealPages(includeInactive = true): Promise<DealPage[]> {
    const store = await loadDataAsync();
    const list = store.deal_pages || [];
    if (!includeInactive) {
      const now = new Date();
      return list.filter(d => {
        if (!d.is_active) return false;
        if (d.start_date && new Date(d.start_date) > now) return false;
        if (d.end_date && new Date(d.end_date) < now) return false;
        return true;
      });
    }
    return list;
  },

  async getDealPageBySlug(slugOrId: string): Promise<DealPage | null> {
    const store = await loadDataAsync();
    return (store.deal_pages || []).find(d => d.slug === slugOrId || d.id === slugOrId) || null;
  },

  async createDealPage(data: Partial<DealPage>): Promise<DealPage> {
    const store = await loadDataAsync();
    const id = `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const baseSlug = (data.title || 'deal')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-');
    let slug = data.slug?.trim() || baseSlug;
    if ((store.deal_pages || []).some(d => d.slug === slug)) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
    }

    const newDeal: DealPage = {
      id,
      title: data.title || 'Special Deal',
      slug,
      subtitle: data.subtitle || '',
      description: data.description || '',
      banner_url: data.banner_url || '/banner/banner.png',
      bg_color: data.bg_color || '#000000',
      text_color: data.text_color || '#FFFFFF',
      badge_text: data.badge_text || 'EXCLUSIVE DEAL',
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      is_active: data.is_active !== false,
      products: Array.isArray(data.products) ? data.products : [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (!store.deal_pages) store.deal_pages = [];
    store.deal_pages.unshift(newDeal);
    await saveDataAsync(store);
    return newDeal;
  },

  async updateDealPage(id: string, data: Partial<DealPage>): Promise<DealPage | null> {
    const store = await loadDataAsync();
    if (!store.deal_pages) store.deal_pages = [];
    const index = store.deal_pages.findIndex(d => d.id === id);
    if (index === -1) return null;
    const existing = store.deal_pages[index];
    const updated: DealPage = {
      ...existing,
      ...data,
      products: Array.isArray(data.products) ? data.products : existing.products,
      updated_at: new Date().toISOString()
    };
    store.deal_pages[index] = updated;
    await saveDataAsync(store);
    return updated;
  },

  async deleteDealPage(id: string): Promise<boolean> {
    const store = await loadDataAsync();
    if (!store.deal_pages) return false;
    const initialLen = store.deal_pages.length;
    store.deal_pages = store.deal_pages.filter(d => d.id !== id);
    await saveDataAsync(store);
    return store.deal_pages.length < initialLen;
  },

  // --- 3. SEO MANAGEMENT ---
  async getSEOSettings(): Promise<GlobalSEOSettings> {
    const store = await loadDataAsync();
    return store.seo_settings || defaultSEOSettings;
  },

  async updateSEOSettings(settings: Partial<GlobalSEOSettings>): Promise<GlobalSEOSettings> {
    const store = await loadDataAsync();
    const current = store.seo_settings || defaultSEOSettings;
    store.seo_settings = {
      ...current,
      ...settings,
      entity_overrides: {
        ...(current.entity_overrides || {}),
        ...(settings.entity_overrides || {})
      }
    };
    await saveDataAsync(store);
    return store.seo_settings;
  },

  async getEntitySEO(entityKey: string): Promise<SEOMetadata | null> {
    const store = await loadDataAsync();
    const seo = store.seo_settings?.entity_overrides;
    return seo?.[entityKey] || null;
  },

  async setEntitySEO(entityKey: string, metadata: SEOMetadata): Promise<void> {
    const store = await loadDataAsync();
    if (!store.seo_settings) store.seo_settings = { ...defaultSEOSettings };
    if (!store.seo_settings.entity_overrides) store.seo_settings.entity_overrides = {};
    store.seo_settings.entity_overrides[entityKey] = metadata;
    await saveDataAsync(store);
  },

  // --- 4. EXPENSES & ADVANCED ANALYTICS ---
  async getExpenses(): Promise<ExpenseRecord[]> {
    const store = await loadDataAsync();
    return store.expenses || [];
  },

  async createExpense(data: Partial<ExpenseRecord>): Promise<ExpenseRecord> {
    const store = await loadDataAsync();
    const id = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newExp: ExpenseRecord = {
      id,
      title: data.title || 'General Expense',
      amount: Number(data.amount) || 0,
      category: (data.category as any) || 'other',
      date: data.date || new Date().toISOString().split('T')[0],
      notes: data.notes || '',
      created_at: new Date().toISOString()
    };
    if (!store.expenses) store.expenses = [];
    store.expenses.unshift(newExp);
    await saveDataAsync(store);
    return newExp;
  },

  async deleteExpense(id: string): Promise<boolean> {
    const store = await loadDataAsync();
    if (!store.expenses) return false;
    const initialLen = store.expenses.length;
    store.expenses = store.expenses.filter(e => e.id !== id);
    await saveDataAsync(store);
    return store.expenses.length < initialLen;
  }
};
