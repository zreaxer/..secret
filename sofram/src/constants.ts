import { CityOption, MarketChain, MealType } from './types';

export const MARKET_CHAINS: MarketChain[] = [
  {
    id: 'bim',
    name: 'BİM',
    shortName: 'BİM',
    apiMarketKey: 'bim',
    isLiveApi: true,
    coverageNote: 'Canlı API · Şube raf ve indirim fiyatları',
    catalogHint: 'Dost, Pervin, Efsane, Emin ve aktüel gıda ürünleri',
  },
  {
    id: 'a101',
    name: 'A101',
    shortName: 'A101',
    apiMarketKey: 'a101',
    isLiveApi: true,
    coverageNote: 'Canlı API · Türkiye geneli mağaza fiyatları',
    catalogHint: 'Birşah, Ahir, Çokça, Kombinet ve temel gıda',
  },
  {
    id: 'sok',
    name: 'ŞOK',
    shortName: 'ŞOK',
    apiMarketKey: 'sok',
    isLiveApi: true,
    coverageNote: 'Canlı API · Mahalle şubeleri anlık veri',
    catalogHint: 'Mis, Piyale, Anadolu Mutfağı ve hafta sonu fırsatları',
  },
  {
    id: 'migros',
    name: 'Migros',
    shortName: 'Migros',
    apiMarketKey: 'migros',
    isLiveApi: true,
    coverageNote: 'Canlı API · Migros şubeleri anlık fiyat',
    catalogHint: 'Migros markalı ürünler, Uzman Kasap ve ulusal markalar',
  },
  {
    id: 'carrefoursa',
    name: 'CarrefourSA',
    shortName: 'CarrefourSA',
    apiMarketKey: 'carrefour',
    isLiveApi: true,
    coverageNote: 'Canlı API · Hipermarket ve taze gıda',
    catalogHint: 'Carrefour markalı ürünler ve taze reyon',
  },
  {
    id: 'tarim_kredi',
    name: 'Tarım Kredi',
    shortName: 'Tarım Kredi',
    apiMarketKey: 'tarim_kredi',
    isLiveApi: true,
    coverageNote: 'Canlı API · Tarım Kredi Kooperatif Market',
    catalogHint: 'Kooperatif süt, peynir, bakliyat ve et ürünleri',
  },
  {
    id: 'hakmar',
    name: 'Hakmar',
    shortName: 'Hakmar',
    apiMarketKey: 'hakmar',
    isLiveApi: true,
    coverageNote: 'Canlı API · Hakmar Express şube verileri',
    catalogHint: 'Güncel temel gıda ve kahvaltılık ürünleri',
  },
  {
    id: 'kim',
    name: 'Kim Market',
    shortName: 'Kim Market',
    isLiveApi: false,
    coverageNote: 'Web Arama Doğrulamalı · Bölgesel süpermarket',
    catalogHint: 'Açık API sunmadığı için web/katalog üzerinden sorgulanır',
  },
  {
    id: 'snowy',
    name: 'Snowy',
    shortName: 'Snowy',
    isLiveApi: false,
    coverageNote: 'Web Arama Doğrulamalı · Yerel zincir',
    catalogHint: 'Açık API sunmadığı için haftalık broşürlerden sorgulanır',
  },
];

export const CITIES: CityOption[] = [
  { id: 'istanbul', name: 'İstanbul', latitude: 41.0082, longitude: 28.9784 },
  { id: 'ankara', name: 'Ankara', latitude: 39.9334, longitude: 32.8597 },
  { id: 'izmir', name: 'İzmir', latitude: 38.4237, longitude: 27.1428 },
  { id: 'bursa', name: 'Bursa', latitude: 40.1885, longitude: 29.061 },
  { id: 'antalya', name: 'Antalya', latitude: 36.8969, longitude: 30.7133 },
  { id: 'adana', name: 'Adana', latitude: 37.0, longitude: 35.3213 },
];

export const FOOD_CATEGORIES = [
  'Temel Gıda',
  'Kahvaltılık & Süt',
  'Et, Tavuk & Şarküteri',
  'Sebze & Meyve',
  'Bakliyat & Yağ',
];

export const MEAL_OPTIONS: {
  id: MealType;
  label: string;
  subtitle: string;
  image: string;
}[] = [
  {
    id: 'kahvalti',
    label: 'Kahvaltı',
    subtitle: 'Menemen, yumurta, peynirli ve pratik sabah tarifleri',
    image: '/src/assets/images/meal_kahvalti_1796911411135.jpg',
  },
  {
    id: 'ogle',
    label: 'Öğle Yemeği',
    subtitle: 'Çorbalar, bakliyat kaseleri, hafif ve doyurucu öğünler',
    image: '/src/assets/images/meal_ogle_1796911410718.jpg',
  },
  {
    id: 'aksam',
    label: 'Akşam Yemeği',
    subtitle: 'Tencere yemekleri, fırın tarifleri ve aile sofraları',
    image: '/src/assets/images/meal_aksam_1796911412056.jpg',
  },
];

export const DIET_PREFERENCES = [
  'Ekonomik',
  'Yüksek Protein',
  'Pratik (15-20 Dk)',
  'Fit & Hafif',
  'Klasik Ev Yemeği',
  'Vejetaryen',
  'Glutensiz',
  'Tek Tencere',
];

export const HERO_IMAGE = '/src/assets/images/hero_turkish_kitchen_1796911410859.jpg';

export function formatTry(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatTimeTr(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatDateTimeTr(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
