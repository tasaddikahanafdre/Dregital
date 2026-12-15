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
  SEOMetadata,
  CustomerProfile
} from './types';
import { getCategoryIconUrl, matchCategoryIcon } from './categoryIcons';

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

interface SearchIndexEntry {
  skuLower: string;
  modelLower: string;
  nameLower: string;
  nameNorm: string;
  nameCompact: string;
  nameWords: Set<string>;
  coreNorm: string;
  coreCompact: string;
  fullNorm: string;
}
let cachedSearchIndexStoreRef: InitialData | null = null;
let cachedSearchIndexMap: Map<string, SearchIndexEntry> = new Map();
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

function normalizeSearchStr(s: string): string {
  return s.toLowerCase().replace(/[-_.,/()&+:;'"!?]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function getSearchIndex(store: InitialData): Map<string, SearchIndexEntry> {
  if (cachedSearchIndexStoreRef === store && cachedSearchIndexMap.size > 0) {
    return cachedSearchIndexMap;
  }
  const catMap = new Map(store.categories.map(c => [c.id, c]));
  const map = new Map<string, SearchIndexEntry>();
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
  return map;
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

const CUSTOMERS_SETTING_KEY = 'dregital_customers';
const LOCAL_CUSTOMERS_FILE = path.join(process.cwd(), 'data', 'customers_data.json');
let cachedCustomersList: CustomerProfile[] | null = null;
let lastCustomersFetchTime = 0;

function normalizePhoneTail(phone?: string | null): string {
  return (phone || '').replace(/\D/g, '').slice(-10);
}

async function loadCustomersAsync(): Promise<CustomerProfile[]> {
  const now = Date.now();
  if (cachedCustomersList && now - lastCustomersFetchTime < 15000) {
    return cachedCustomersList;
  }

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('store_settings')
        .select('setting_value')
        .eq('setting_key', CUSTOMERS_SETTING_KEY)
        .maybeSingle();

      if (!error && Array.isArray(data?.setting_value)) {
        cachedCustomersList = data.setting_value as CustomerProfile[];
        lastCustomersFetchTime = Date.now();
        return cachedCustomersList;
      }
      if (!error && !data) {
        cachedCustomersList = [];
        lastCustomersFetchTime = Date.now();
        return cachedCustomersList;
      }
    } catch (e) {
      console.error('Error loading customers from Supabase:', e);
    }
  }

  if (fs.existsSync(LOCAL_CUSTOMERS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_CUSTOMERS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        cachedCustomersList = parsed;
        lastCustomersFetchTime = Date.now();
        return parsed;
      }
    } catch {
      // ignore local parse error
    }
  }

  return cachedCustomersList || [];
}

async function saveCustomersAsync(customers: CustomerProfile[]): Promise<void> {
  cachedCustomersList = customers;
  lastCustomersFetchTime = Date.now();

  if (!process.env.VERCEL) {
    try {
      const dir = path.dirname(LOCAL_CUSTOMERS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(LOCAL_CUSTOMERS_FILE, JSON.stringify(customers), 'utf-8');
    } catch (e) {
      console.error('Failed to save local customers file:', e);
    }
  }

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { error } = await supabase.from('store_settings').upsert(
        {
          setting_key: CUSTOMERS_SETTING_KEY,
          setting_value: customers,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'setting_key' }
      );
      if (error) {
        console.error('Error saving customers to Supabase:', error);
      }
    } catch (e) {
      console.error('Failed to save customers to Supabase:', e);
    }
  }
}

export const db = {
  // PRODUCTS
  async getProducts(options: {
    categorySlug?: string;
    search?: string;
    featured?: boolean;
    bestseller?: boolean;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'popular';
    limit?: number;
    offset?: number;
    includeInactive?: boolean;
    excludeIds?: string[];
  } = {}): Promise<{ products: Product[]; total: number }> {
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
    if (options.minPrice !== undefined) list = list.filter(p => p.price >= options.minPrice!);
    if (options.maxPrice !== undefined) list = list.filter(p => p.price <= options.maxPrice!);

    const searchScores = new Map<string, number>();

    if (options.search && options.search.trim()) {
      const searchIdx = getSearchIndex(store);
      const rawQ = options.search.trim().toLowerCase();
      const normQ = normalizeSearchStr(options.search);
      const compactQ = normQ.replace(/\s+/g, '');
      const tokens = normQ.split(' ').filter(Boolean);

      const scored: { prod: Product; score: number }[] = [];

      for (const p of list) {
        const entry = searchIdx.get(p.id);
        if (!entry) continue;

        let score = 0;

        if (entry.skuLower === rawQ || entry.modelLower === rawQ) {
          score += 1000;
        } else if (entry.skuLower.includes(rawQ) || entry.modelLower.includes(rawQ)) {
          score += 500;
        }

        if (entry.nameLower.includes(rawQ) || entry.nameNorm.includes(normQ)) {
          score += 400;
          if (entry.nameLower.startsWith(rawQ) || entry.nameNorm.startsWith(normQ)) {
            score += 220;
          }
        } else if (compactQ.length >= 3 && entry.nameCompact.includes(compactQ)) {
          score += 260;
        }

        if (tokens.length > 0) {
          if (tokens.every(t => entry.nameNorm.includes(t))) {
            score += 180;
            for (const t of tokens) {
              if (entry.nameWords.has(t)) score += 25;
            }
          } else if (tokens.every(t => entry.coreNorm.includes(t)) || (compactQ.length >= 3 && entry.coreCompact.includes(compactQ))) {
            score += 100;
          } else if (tokens.every(t => entry.fullNorm.includes(t))) {
            score += 45;
          }
        }

        if (score > 0) {
          if (p.stock_quantity > 0) score += 15;
          scored.push({ prod: p, score });
        }
      }

      // If strict all-token search matched nothing for a multi-word query, relax to partial token matching on title/category
      if (scored.length === 0 && tokens.length > 1) {
        const minHits = Math.max(1, Math.ceil(tokens.length / 2));
        for (const p of list) {
          const entry = searchIdx.get(p.id);
          if (!entry) continue;
          const hits = tokens.filter(t => entry.coreNorm.includes(t)).length;
          if (hits >= minHits) {
            const score = hits * 30 + (p.stock_quantity > 0 ? 5 : 0);
            scored.push({ prod: p, score });
          }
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

    return { products: paginated, total };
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
    let list = store.orders || [];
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
    return store.orders.find(o => o.id === id || o.order_number === id) || null;
  },

  async getOrderByIdOrNumber(idOrNumber: string): Promise<Order | null> {
    const store = await loadDataAsync();
    return store.orders.find(o => o.id === idOrNumber || o.order_number === idOrNumber) || null;
  },

  async trackOrder(orderNumber: string, phone: string): Promise<Order | null> {
    const store = await loadDataAsync();
    const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10);
    return store.orders.find(o => 
      o.order_number.toLowerCase() === orderNumber.toLowerCase().trim() &&
      o.customer_phone.replace(/\D/g, '').slice(-10) === cleanPhone
    ) || null;
  },

  async createOrder(orderData: Partial<Order>): Promise<Order> {
    const store = await loadDataAsync();
    const id = `ord-${Date.now()}`;
    const count = store.orders.length + 1001;
    const orderNumber = `DRG-${new Date().getFullYear()}-${count}`;

    const deliveredAddress = orderData.delivery_address || orderData.shipping_address || '';
    const resolvedDistrict = orderData.district || orderData.shipping_district || 'Dhaka';
    const resolvedArea = orderData.area || orderData.shipping_city || '';
    const resolvedNotes = orderData.notes || orderData.customer_notes || null;

    const newOrder: Order = {
      id,
      order_number: orderNumber,
      customer_id: orderData.customer_id || null,
      customer_name: orderData.customer_name || 'Guest Customer',
      customer_phone: orderData.customer_phone || '',
      customer_email: orderData.customer_email || null,
      delivery_address: deliveredAddress,
      shipping_address: deliveredAddress,
      district: resolvedDistrict,
      shipping_district: resolvedDistrict,
      area: resolvedArea,
      shipping_city: resolvedArea || resolvedDistrict,
      order_status: 'Pending',
      payment_method: orderData.payment_method || 'Cash on Delivery',
      payment_status: 'Pending',
      subtotal: Number(orderData.subtotal) || 0,
      delivery_charge: Number(orderData.delivery_charge) || 0,
      discount_amount: Number(orderData.discount_amount) || 0,
      total_amount: Number(orderData.total_amount) || 0,
      notes: resolvedNotes,
      customer_notes: resolvedNotes,
      admin_notes: null,
      items: orderData.items || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Decrement stock for ordered items and track modified chunks for fast incremental persistence
    const modifiedChunks = new Set<number>();
    const purchasedCategoryIds: string[] = [];
    if (Array.isArray(newOrder.items)) {
      for (const item of newOrder.items) {
        const prodIndex = store.products.findIndex(p => p.id === item.product_id);
        if (prodIndex !== -1) {
          const currentQty = store.products[prodIndex].stock_quantity;
          store.products[prodIndex].stock_quantity = Math.max(0, currentQty - (item.quantity || 1));
          modifiedChunks.add(Math.floor(prodIndex / PRODUCT_CHUNK_SIZE));
          if (store.products[prodIndex].category_id) {
            purchasedCategoryIds.push(store.products[prodIndex].category_id!);
          }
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
    if (modifiedChunks.size > 0) {
      await saveDataAsync(store, { chunkIndices: Array.from(modifiedChunks) });
    } else {
      await saveDataAsync(store, { productsUnchanged: true });
    }

    // Auto-collect and save customer contact & delivery info (works for both signed-in and guest orders)
    try {
      await this.upsertCustomerProfile({
        auth_user_id: newOrder.customer_id || undefined,
        email: newOrder.customer_email || undefined,
        full_name: newOrder.customer_name,
        phone: newOrder.customer_phone,
        district: resolvedDistrict,
        area: resolvedArea,
        address: deliveredAddress,
        preferred_category_ids: purchasedCategoryIds,
      });
    } catch (e) {
      console.error('Non-fatal customer profile collection error:', e);
    }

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
    return store.orders[index];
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
    await saveDataAsync(store);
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
  },

  // --- 5. CUSTOMER ACCOUNTS, ORDER HISTORY & RECOMMENDATIONS ---
  async getCustomers(): Promise<CustomerProfile[]> {
    return loadCustomersAsync();
  },

  async findCustomer(query: { authUserId?: string | null; email?: string | null; phone?: string | null }): Promise<CustomerProfile | null> {
    const customers = await loadCustomersAsync();
    const normEmail = (query.email || '').trim().toLowerCase();
    const phoneTail = normalizePhoneTail(query.phone);

    if (query.authUserId) {
      const byUid = customers.find(c => c.auth_user_id === query.authUserId);
      if (byUid) return byUid;
    }
    if (normEmail) {
      const byEmail = customers.find(c => (c.email || '').trim().toLowerCase() === normEmail);
      if (byEmail) return byEmail;
    }
    if (phoneTail.length >= 10) {
      const byPhone = customers.find(c => normalizePhoneTail(c.phone) === phoneTail);
      if (byPhone) return byPhone;
    }
    return null;
  },

  async upsertCustomerProfile(
    input: Partial<CustomerProfile>,
    options: { allowOverwriteEmpty?: boolean } = {}
  ): Promise<CustomerProfile> {
    const customers = await loadCustomersAsync();
    const normEmail = (input.email || '').trim().toLowerCase();
    const phoneTail = normalizePhoneTail(input.phone);

    let index = -1;
    if (input.auth_user_id) {
      index = customers.findIndex(c => c.auth_user_id === input.auth_user_id);
    }
    if (index === -1 && normEmail) {
      index = customers.findIndex(c => (c.email || '').trim().toLowerCase() === normEmail);
    }
    if (index === -1 && phoneTail.length >= 10) {
      index = customers.findIndex(c => normalizePhoneTail(c.phone) === phoneTail);
    }

    const now = new Date().toISOString();
    const existing = index !== -1 ? customers[index] : null;

    const mergedViewed = Array.from(
      new Set([...(input.viewed_product_ids || []), ...(existing?.viewed_product_ids || [])])
    ).slice(0, 30);

    const mergedCats = Array.from(
      new Set([...(input.preferred_category_ids || []), ...(existing?.preferred_category_ids || [])])
    ).slice(0, 20);

    const pick = (nextVal: string | null | undefined, prevVal: string | null | undefined, fallback = '') => {
      if (options.allowOverwriteEmpty && nextVal !== undefined) return nextVal || '';
      if (nextVal !== undefined && nextVal !== null && String(nextVal).trim() !== '') {
        return String(nextVal).trim();
      }
      return prevVal ?? fallback;
    };

    const nextProfile: CustomerProfile = {
      id: existing?.id || `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      auth_user_id: input.auth_user_id ?? existing?.auth_user_id ?? null,
      email: normEmail || existing?.email || null,
      full_name: pick(input.full_name, existing?.full_name, 'Customer') || 'Customer',
      phone: pick(input.phone, existing?.phone, '') || null,
      district: pick(input.district, existing?.district, '') || null,
      area: pick(input.area, existing?.area, '') || null,
      address: pick(input.address, existing?.address, '') || null,
      notes: options.allowOverwriteEmpty && input.notes !== undefined ? input.notes : (input.notes ?? existing?.notes ?? null),
      avatar_url: input.avatar_url !== undefined ? input.avatar_url : (existing?.avatar_url ?? null),
      provider: input.provider || existing?.provider || 'guest',
      cookie_consent: input.cookie_consent ?? existing?.cookie_consent ?? null,
      preferred_category_ids: mergedCats,
      viewed_product_ids: mergedViewed,
      last_login_at: input.last_login_at || existing?.last_login_at || null,
      created_at: existing?.created_at || now,
      updated_at: now,
    };

    if (index !== -1) {
      customers[index] = nextProfile;
    } else {
      customers.unshift(nextProfile);
    }

    await saveCustomersAsync(customers);
    return nextProfile;
  },

  async getOrdersForCustomer(params: {
    authUserId?: string | null;
    email?: string | null;
    phone?: string | null;
    guestOrderRefs?: Array<{ order_number: string; phone: string }>;
  }): Promise<Order[]> {
    const store = await loadDataAsync();
    const normEmail = (params.email || '').trim().toLowerCase();
    const phoneTail = normalizePhoneTail(params.phone);
    const guestMap = new Map<string, string>();
    for (const ref of params.guestOrderRefs || []) {
      if (ref?.order_number && ref?.phone) {
        guestMap.set(ref.order_number.trim().toLowerCase(), normalizePhoneTail(ref.phone));
      }
    }

    if (!params.authUserId && !normEmail && phoneTail.length < 10 && guestMap.size === 0) {
      return [];
    }

    const matched = (store.orders || []).filter((o) => {
      if (params.authUserId && o.customer_id === params.authUserId) return true;
      if (normEmail && (o.customer_email || '').trim().toLowerCase() === normEmail) return true;
      if (phoneTail.length >= 10 && normalizePhoneTail(o.customer_phone) === phoneTail) return true;
      const gPhone = guestMap.get((o.order_number || '').trim().toLowerCase());
      if (gPhone && gPhone.length >= 10 && normalizePhoneTail(o.customer_phone) === gPhone) return true;
      return false;
    });

    return matched.sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  },

  async getRecommendedProducts(params: {
    authUserId?: string | null;
    email?: string | null;
    phone?: string | null;
    guestOrderRefs?: Array<{ order_number: string; phone: string }>;
    viewedProductIds?: string[];
    limit?: number;
  }): Promise<{ products: Product[]; source: 'purchases' | 'views' | 'featured'; basedOn: string[] }> {
    const store = await loadDataAsync();
    const limit = params.limit || 8;
    const { byId, catById } = getProductLookupMaps(store);

    const customerOrders = await this.getOrdersForCustomer({
      authUserId: params.authUserId,
      email: params.email,
      phone: params.phone,
      guestOrderRefs: params.guestOrderRefs,
    });

    const purchasedIds = new Set<string>();
    const categoryScores = new Map<string, number>();
    const keywordScores = new Map<string, number>();
    let priceSum = 0;
    let priceCount = 0;
    const reasonCatNames = new Set<string>();

    const stopWords = new Set(['for', 'with', 'and', 'the', 'pro', 'max', 'mini', 'new', 'pcs', 'set', 'pack']);

    // 1. Weight past purchase history heavily
    customerOrders.forEach((order, orderIdx) => {
      const recencyBoost = Math.max(1, 3 - orderIdx * 0.35);
      for (const item of order.items || []) {
        if (!item.product_id) continue;
        purchasedIds.add(item.product_id);
        const prod = byId.get(item.product_id);
        const unitPrice = Number(item.product_price) || prod?.price || 0;
        if (unitPrice > 0) {
          priceSum += unitPrice;
          priceCount += 1;
        }

        if (prod?.category_id) {
          const cat = catById.get(prod.category_id);
          categoryScores.set(prod.category_id, (categoryScores.get(prod.category_id) || 0) + 12 * recencyBoost);
          if (cat?.name) reasonCatNames.add(cat.name);
          if (cat?.parent_id) {
            categoryScores.set(cat.parent_id, (categoryScores.get(cat.parent_id) || 0) + 5 * recencyBoost);
          }
        }

        const nameSource = prod?.name || item.product_name || '';
        for (const word of nameSource.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
          if (word.length >= 3 && !stopWords.has(word)) {
            keywordScores.set(word, (keywordScores.get(word) || 0) + 2.5 * recencyBoost);
          }
        }
      }
    });

    const hasPurchases = purchasedIds.size > 0;

    // 2. Also factor in recent views (from cookies or saved profile)
    const viewedIds = (params.viewedProductIds || []).slice(0, 20);
    viewedIds.forEach((pid, idx) => {
      const prod = byId.get(pid);
      if (!prod) return;
      const viewBoost = Math.max(0.5, 1.5 - idx * 0.08);
      if (prod.category_id) {
        const cat = catById.get(prod.category_id);
        categoryScores.set(prod.category_id, (categoryScores.get(prod.category_id) || 0) + 4 * viewBoost);
        if (!hasPurchases && cat?.name) reasonCatNames.add(cat.name);
        if (cat?.parent_id) {
          categoryScores.set(cat.parent_id, (categoryScores.get(cat.parent_id) || 0) + 1.5 * viewBoost);
        }
      }
    });

    const hasViews = !hasPurchases && categoryScores.size > 0;
    const avgPrice = priceCount > 0 ? priceSum / priceCount : 0;

    const toLightProduct = (p: Product): Product => ({
      ...p,
      description: undefined,
      short_description: undefined,
      specifications: undefined,
      variants: undefined,
      cost_price: undefined,
      category: (p.category_id ? catById.get(p.category_id) : undefined) || null,
      images: p.images && p.images.length > 0
        ? [p.images.find(img => img.is_primary) || p.images[0]]
        : undefined,
    });

    if (categoryScores.size === 0) {
      const fallback = (await this.getFeaturedProducts()).slice(0, limit).map(toLightProduct);
      return { products: fallback, source: 'featured', basedOn: [] };
    }

    const scored: { prod: Product; score: number }[] = [];
    for (const p of store.products) {
      if (p.is_active === false || p.stock_quantity <= 0) continue;
      if (purchasedIds.has(p.id)) continue;

      let score = 0;
      if (p.category_id) {
        score += categoryScores.get(p.category_id) || 0;
        const cat = catById.get(p.category_id);
        if (cat?.parent_id) {
          score += (categoryScores.get(cat.parent_id) || 0) * 0.6;
        }
      }

      if (keywordScores.size > 0 && p.name) {
        const lowerName = p.name.toLowerCase();
        for (const [kw, kwWeight] of keywordScores.entries()) {
          if (lowerName.includes(kw)) score += kwWeight;
        }
      }

      if (score > 0 && avgPrice > 0 && p.price > 0) {
        const ratio = Math.min(p.price, avgPrice) / Math.max(p.price, avgPrice);
        score += ratio * 2;
      }

      if (score > 0) {
        if (p.is_bestseller) score += 1.5;
        if (p.is_featured) score += 1;
        scored.push({ prod: p, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const chosen = scored.slice(0, limit).map(s => toLightProduct(s.prod));

    if (chosen.length < limit) {
      const seen = new Set(chosen.map(p => p.id));
      for (const fp of await this.getFeaturedProducts()) {
        if (!seen.has(fp.id) && !purchasedIds.has(fp.id)) {
          chosen.push(toLightProduct(fp));
          seen.add(fp.id);
          if (chosen.length >= limit) break;
        }
      }
    }

    return {
      products: chosen,
      source: hasPurchases ? 'purchases' : hasViews ? 'views' : 'featured',
      basedOn: Array.from(reasonCatNames).slice(0, 3),
    };
  }
};
