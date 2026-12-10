import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { MarketFoodItem } from '../src/types';

export const MARKET_FIYATI_URL = 'https://api.marketfiyati.org.tr/api/v2/search';

export const MARKET_KEY_TO_NAME: Record<string, string> = {
  bim: 'BİM',
  a101: 'A101',
  sok: 'ŞOK',
  migros: 'Migros',
  carrefour: 'CarrefourSA',
  tarim_kredi: 'Tarım Kredi',
  hakmar: 'Hakmar',
};

export const MARKET_ID_TO_API_KEY: Record<string, string> = {
  bim: 'bim',
  a101: 'a101',
  sok: 'sok',
  migros: 'migros',
  carrefoursa: 'carrefour',
  tarim_kredi: 'tarim_kredi',
  hakmar: 'hakmar',
};

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Temel Gıda': ['un', 'makarna', 'pirinç', 'toz şeker'],
  'Kahvaltılık & Süt': ['yumurta', 'süt 1 lt', 'beyaz peynir', 'zeytin'],
  'Et, Tavuk & Şarküteri': ['dana kıyma', 'tavuk göğsü', 'sucuk', 'ton balığı'],
  'Sebze & Meyve': ['domates 1 kg', 'patates 1 kg', 'soğan 1 kg', 'sivri biber'],
  'Bakliyat & Yağ': ['kırmızı mercimek', 'ayçiçek yağı', 'zeytinyağı', 'nohut'],
};

export interface DepotInfo {
  depotId?: string;
  depotName?: string;
  price?: number;
  discountlessPrice?: number;
  unitPrice?: string;
  marketAdi?: string;
  indexTime?: string;
  discount?: boolean;
  discountRatio?: number | null;
}

export interface MarketFiyatiProduct {
  id: string;
  title: string;
  brand?: string;
  barcode?: string;
  imageUrl?: string;
  refinedQuantityUnit?: string;
  refinedVolumeOrWeight?: string;
  main_category?: string;
  menu_category?: string;
  productDepotInfoList?: DepotInfo[];
}

interface MarketFiyatiSearchResponse {
  numberOfFound?: number;
  content?: MarketFiyatiProduct[];
}

interface CachedRecord<T> {
  data: T;
  fetchedAt: string;
  expiresAt: number;
}

export const FRESH_TTL_MS = 5 * 60 * 1000;
const DISK_CACHE_PATH = path.join(os.tmpdir(), 'sofram-market-cache-v1.json');

const freshCache = new Map<string, CachedRecord<unknown>>();
const staleCache = new Map<string, CachedRecord<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function loadStaleCacheFromDisk(): void {
  try {
    if (!fs.existsSync(DISK_CACHE_PATH)) return;
    const raw = fs.readFileSync(DISK_CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, CachedRecord<unknown>>;
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && 'data' in v && 'fetchedAt' in v) {
        staleCache.set(k, v);
      }
    }
  } catch {
    // ignore corrupt cache file
  }
}

function saveStaleCacheToDisk(): void {
  try {
    const entries = Array.from(staleCache.entries()).slice(-120);
    const obj = Object.fromEntries(entries);
    fs.writeFileSync(DISK_CACHE_PATH, JSON.stringify(obj), 'utf8');
  } catch {
    // ignore disk write issues
  }
}

loadStaleCacheFromDisk();

export function getFreshCached<T>(key: string): { data: T; fetchedAt: string } | null {
  const entry = freshCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    freshCache.delete(key);
    return null;
  }
  return { data: entry.data as T, fetchedAt: entry.fetchedAt };
}

export function getStaleCached<T>(key: string): { data: T; fetchedAt: string } | null {
  const entry = staleCache.get(key);
  if (!entry) return null;
  return { data: entry.data as T, fetchedAt: entry.fetchedAt };
}

export function setBothCaches<T>(key: string, data: T): string {
  const fetchedAt = new Date().toISOString();
  const record: CachedRecord<T> = {
    data,
    fetchedAt,
    expiresAt: Date.now() + FRESH_TTL_MS,
  };
  freshCache.set(key, record);
  staleCache.set(key, record);
  saveStaleCacheToDisk();
  return fetchedAt;
}

export function inferPackageSize(product: MarketFiyatiProduct): string {
  if (product.refinedQuantityUnit) return product.refinedQuantityUnit;
  if (product.refinedVolumeOrWeight) return product.refinedVolumeOrWeight;
  const match = product.title.match(
    /(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|l|adet|li|lı|lu|lü))/i,
  );
  return match ? match[1] : '1 Paket';
}

export function extractProductCode(product: MarketFiyatiProduct): string {
  if (product.barcode) return product.barcode;
  if (product.imageUrl) {
    const m = product.imageUrl.match(/\/([0-9]{5,})\.(?:png|jpe?g|webp)/i);
    if (m) return `${product.id} (SKU ${m[1]})`;
  }
  return product.id;
}

export function pickBestDepotForMarket(
  depots: DepotInfo[] | undefined,
  marketApiKey: string,
): DepotInfo | null {
  if (!Array.isArray(depots)) return null;
  const matching = depots.filter(
    (d) => d.marketAdi === marketApiKey && typeof d.price === 'number' && d.price > 0,
  );
  if (matching.length === 0) return null;
  matching.sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999));
  return matching[0];
}

export function formatMarketApiError(err: unknown): string {
  if (!(err instanceof Error)) {
    return 'Canlı market veri kaynağına şu an ulaşılamıyor. Lütfen biraz sonra tekrar deneyin.';
  }
  const msg = err.message || '';
  const causeCode =
    typeof (err as { cause?: { code?: string } }).cause?.code === 'string'
      ? (err as { cause?: { code?: string } }).cause?.code
      : '';

  if (msg.includes('İstek kullanıcı tarafından iptal edildi')) {
    return msg;
  }
  if (err.name === 'AbortError' || msg.toLowerCase().includes('aborted')) {
    return 'Market veri kaynağı yanıt süresi aşıldı. Lütfen tekrar deneyin.';
  }
  if (
    msg.includes('ENOTFOUND') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('fetch failed') ||
    causeCode === 'ENOTFOUND' ||
    causeCode === 'ECONNREFUSED' ||
    causeCode === 'ETIMEDOUT'
  ) {
    return 'Canlı market veri kaynağına bağlanılamadı. İnternet bağlantınızı kontrol edip biraz sonra tekrar deneyin.';
  }
  return msg;
}

export async function queryMarketFiyatiApi(
  keywords: string,
  latitude = 41.0082,
  longitude = 28.9784,
  distance = 25,
  size = 40,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<MarketFiyatiProduct[]> {
  const dedupeKey = `raw:${keywords.toLowerCase()}:${latitude.toFixed(2)},${longitude.toFixed(2)}:${size}`;
  if (!forceRefresh) {
    const fresh = getFreshCached<MarketFiyatiProduct[]>(dedupeKey);
    if (fresh) {
      return fresh.data;
    }
  }

  const flightKey = forceRefresh ? `force:${dedupeKey}` : dedupeKey;
  const existingFlight = inFlightRequests.get(flightKey) as
    | Promise<MarketFiyatiProduct[]>
    | undefined;
  if (existingFlight) {
    return existingFlight;
  }

  const promise = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    const onExternalAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeout);
        throw new Error('İstek kullanıcı tarafından iptal edildi.');
      }
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const res = await fetch(MARKET_FIYATI_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Origin: 'https://marketfiyati.org.tr',
          Referer: 'https://marketfiyati.org.tr/',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          keywords,
          pages: 0,
          size,
          latitude,
          longitude,
          distance,
        }),
      });

      if (!res.ok) {
        throw new Error(`Market Fiyatı API yanıt hatası: HTTP ${res.status}`);
      }

      const data = (await res.json()) as MarketFiyatiSearchResponse;
      const items = Array.isArray(data.content) ? data.content : [];
      setBothCaches(dedupeKey, items);
      return items;
    } catch (err) {
      if (signal?.aborted) {
        throw new Error('İstek kullanıcı tarafından iptal edildi.');
      }
      throw new Error(formatMarketApiError(err));
    } finally {
      clearTimeout(timeout);
      if (signal) {
        signal.removeEventListener('abort', onExternalAbort);
      }
      inFlightRequests.delete(flightKey);
    }
  })();

  inFlightRequests.set(flightKey, promise);
  return promise;
}

export async function fetchMarketCategoryItems(params: {
  marketId: string;
  marketName: string;
  category: string;
  query: string;
  latitude: number;
  longitude: number;
  forceRefresh: boolean;
  signal?: AbortSignal;
}): Promise<{
  items: MarketFoodItem[];
  fetchedAt: string;
  lastUpdatedAt: string;
  fromCache: boolean;
  isStale: boolean;
  staleWarning?: string;
}> {
  const {
    marketId,
    marketName,
    category,
    query,
    latitude,
    longitude,
    forceRefresh,
    signal,
  } = params;

  const apiMarketKey = MARKET_ID_TO_API_KEY[marketId];
  if (!apiMarketKey) {
    throw new Error(`${marketName} doğrudan canlı API listesinde yer almıyor.`);
  }

  const cacheKey = `cat:${marketId}:${category}:${query.toLowerCase()}:${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  if (!forceRefresh) {
    const fresh = getFreshCached<MarketFoodItem[]>(cacheKey);
    if (fresh) {
      return {
        items: fresh.data,
        fetchedAt: fresh.fetchedAt,
        lastUpdatedAt: fresh.fetchedAt,
        fromCache: true,
        isStale: false,
      };
    }
  }

  const searchKeywords = query
    ? [query]
    : CATEGORY_KEYWORDS[category] || CATEGORY_KEYWORDS['Temel Gıda'];

  try {
    const batches = await Promise.all(
      searchKeywords.map((kw) =>
        queryMarketFiyatiApi(kw, latitude, longitude, 25, 35, signal, forceRefresh),
      ),
    );

    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const collected: MarketFoodItem[] = [];

    for (const productList of batches) {
      for (const prod of productList) {
        if (seenIds.has(prod.id) || seenTitles.has(prod.title.toLowerCase())) continue;
        const depot = pickBestDepotForMarket(prod.productDepotInfoList, apiMarketKey);
        if (!depot || typeof depot.price !== 'number') continue;

        seenIds.add(prod.id);
        seenTitles.add(prod.title.toLowerCase());

        collected.push({
          id: prod.id,
          productCode: extractProductCode(prod),
          name: prod.title,
          brandOrLabel: prod.brand && prod.brand !== 'Markasız' ? prod.brand : marketName,
          category: prod.main_category || prod.menu_category || category,
          packageSize: inferPackageSize(prod),
          priceTry: Number(depot.price.toFixed(2)),
          discountlessPrice:
            depot.discount && typeof depot.discountlessPrice === 'number'
              ? Number(depot.discountlessPrice.toFixed(2))
              : undefined,
          discountRatio:
            depot.discount && typeof depot.discountRatio === 'number'
              ? Math.round(depot.discountRatio * 100)
              : undefined,
          unitPriceText: depot.unitPrice || '',
          availabilityNote: depot.discount
            ? 'İndirimli şube fiyatı'
            : 'Güncel şube raf fiyatı',
          depotName: depot.depotName || undefined,
          depotId: depot.depotId || undefined,
          indexTime: depot.indexTime || undefined,
          imageUrl: prod.imageUrl || undefined,
        });

        if (collected.length >= 15) break;
      }
      if (collected.length >= 15) break;
    }

    const nowIso = setBothCaches(cacheKey, collected);
    return {
      items: collected,
      fetchedAt: nowIso,
      lastUpdatedAt: nowIso,
      fromCache: false,
      isStale: false,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    const stale = getStaleCached<MarketFoodItem[]>(cacheKey);
    if (stale) {
      return {
        items: stale.data,
        fetchedAt: new Date().toISOString(),
        lastUpdatedAt: stale.fetchedAt,
        fromCache: true,
        isStale: true,
        staleWarning:
          'Canlı market veri kaynağı geçici olarak yanıt vermediği için önbellekteki son başarılı veriler gösteriliyor (fiyatlar güncel olmayabilir).',
      };
    }
    throw err;
  }
}

export async function fetchIngredientCandidateProducts(params: {
  keyword: string;
  marketApiKey: string;
  latitude: number;
  longitude: number;
  signal?: AbortSignal;
}): Promise<{
  products: Array<{
    product: MarketFiyatiProduct;
    depot: DepotInfo;
    productCode: string;
    packageSize: string;
  }>;
  isStale: boolean;
  lastUpdatedAt: string;
}> {
  const { keyword, marketApiKey, latitude, longitude, signal } = params;
  const cacheKey = `ing:${marketApiKey}:${keyword.toLowerCase()}:${latitude.toFixed(2)},${longitude.toFixed(2)}`;

  const fresh = getFreshCached<
    Array<{
      product: MarketFiyatiProduct;
      depot: DepotInfo;
      productCode: string;
      packageSize: string;
    }>
  >(cacheKey);
  if (fresh) {
    return {
      products: fresh.data,
      isStale: false,
      lastUpdatedAt: fresh.fetchedAt,
    };
  }

  try {
    const rawProducts = await queryMarketFiyatiApi(
      keyword,
      latitude,
      longitude,
      25,
      40,
      signal,
    );
    const matched: Array<{
      product: MarketFiyatiProduct;
      depot: DepotInfo;
      productCode: string;
      packageSize: string;
    }> = [];

    for (const prod of rawProducts) {
      const depot = pickBestDepotForMarket(prod.productDepotInfoList, marketApiKey);
      if (!depot || typeof depot.price !== 'number') continue;
      matched.push({
        product: prod,
        depot,
        productCode: extractProductCode(prod),
        packageSize: inferPackageSize(prod),
      });
    }

    const savedAt = setBothCaches(cacheKey, matched);
    return {
      products: matched,
      isStale: false,
      lastUpdatedAt: savedAt,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    const stale = getStaleCached<
      Array<{
        product: MarketFiyatiProduct;
        depot: DepotInfo;
        productCode: string;
        packageSize: string;
      }>
    >(cacheKey);
    if (stale) {
      return {
        products: stale.data,
        isStale: true,
        lastUpdatedAt: stale.fetchedAt,
      };
    }
    throw err;
  }
}
