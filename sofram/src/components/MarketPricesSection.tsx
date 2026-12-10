import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  CITIES,
  FOOD_CATEGORIES,
  MARKET_CHAINS,
  formatDateTimeTr,
  formatTry,
} from '../constants';
import { MarketFoodItem, MarketId, MarketPricesResponse } from '../types';

interface MarketPricesSectionProps {
  selectedMarketId: MarketId;
  onSelectMarket: (id: MarketId) => void;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  onAddToBasket: (item: MarketFoodItem, marketName: string) => void;
}

export function MarketPricesSection({
  selectedMarketId,
  onSelectMarket,
  selectedCityId,
  onSelectCity,
  onAddToBasket,
}: MarketPricesSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(FOOD_CATEGORIES[0]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeQuery, setActiveQuery] = useState<string>('');
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [data, setData] = useState<MarketPricesResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedMarket =
    MARKET_CHAINS.find((m) => m.id === selectedMarketId) || MARKET_CHAINS[0];
  const selectedCity = CITIES.find((c) => c.id === selectedCityId) || CITIES[0];

  const fetchMarketPrices = useCallback(
    async (forceRefresh = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 18000);

      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/market-prices', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            marketId: selectedMarket.id,
            market: selectedMarket.name,
            category: selectedCategory,
            query: activeQuery,
            latitude: selectedCity.latitude,
            longitude: selectedCity.longitude,
            forceRefresh,
          }),
        });

        const text = await res.text();
        let json: Record<string, unknown> = {};
        try {
          json = JSON.parse(text) as Record<string, unknown>;
        } catch {
          throw new Error('Sunucudan beklenmeyen yanıt alındı.');
        }

        if (!res.ok) {
          throw new Error(
            typeof json.error === 'string'
              ? json.error
              : 'Market fiyatları alınamadı.',
          );
        }
        setData(json as unknown as MarketPricesResponse);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : 'Fiyatlar yüklenirken bağlantı hatası oluştu.',
        );
      } finally {
        window.clearTimeout(timeoutId);
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [
      selectedMarket.id,
      selectedMarket.name,
      selectedCategory,
      activeQuery,
      selectedCity.latitude,
      selectedCity.longitude,
    ],
  );

  useEffect(() => {
    void fetchMarketPrices(false);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchMarketPrices]);

  useEffect(() => {
    if (!autoRefresh || !selectedMarket.isLiveApi) return;
    const timer = window.setInterval(() => {
      void fetchMarketPrices(true);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, selectedMarket.isLiveApi, fetchMarketPrices]);

  function handleCancelFetch() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActiveQuery(searchQuery.trim());
  }

  function handleAdd(item: MarketFoodItem) {
    onAddToBasket(item, selectedMarket.name);
    setRecentlyAddedId(item.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === item.id ? null : prev));
    }, 1200);
  }

  return (
    <section
      id="market-fiyatlari"
      className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 border-t border-[#122017]/8"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#4E5D53]">
            01. Canlı Market Fiyat Panosu
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#122017]">
            Türkiye Market Zinciri Fiyatları
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4E5D53]">
            BİM, A101, ŞOK, Migros, CarrefourSA, Tarım Kredi ve Hakmar fiyatları doğrudan resmi Market Fiyatı veri kaynağından şube, gramaj, ürün kodu ve indirim bilgisiyle çekilir; hiçbir yapay zekâ kotası kullanılmaz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#122017]/15 bg-white px-3 h-[42px]">
            <MapPin className="h-4 w-4 text-[#1E8E3E] shrink-0" aria-hidden="true" />
            <label htmlFor="city-select" className="sr-only">
              Şehir seçimi
            </label>
            <select
              id="city-select"
              value={selectedCityId}
              onChange={(e) => onSelectCity(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-medium text-[#122017] focus:outline-none cursor-pointer"
            >
              {CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex min-h-[42px] items-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoRefresh
                ? 'border-[#1E8E3E]/30 bg-[#1E8E3E]/8 text-[#167430]'
                : 'border-[#122017]/15 bg-white text-[#4E5D53]'
            }`}
          >
            Otomatik Yenileme: {autoRefresh ? 'Açık (5 dk)' : 'Kapalı'}
          </button>

          {loading ? (
            <button
              type="button"
              onClick={handleCancelFetch}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#122017]/15 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#122017] hover:bg-[#EAF4EC] cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>İptal Et</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void fetchMarketPrices(true)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#122017]/15 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#122017] hover:bg-[#EAF4EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Şimdi Güncelle</span>
            </button>
          )}
        </div>
      </div>

      {/* Market Chain Selector */}
      <div className="mt-7">
        <div
          role="tablist"
          aria-label="Market zinciri seçimi"
          className="flex items-center gap-1.5 overflow-x-auto pb-1.5"
        >
          {MARKET_CHAINS.map((chain) => {
            const active = chain.id === selectedMarketId;
            return (
              <button
                key={chain.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onSelectMarket(chain.id)}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E8E3E] text-white shadow-sm'
                    : 'bg-white text-[#4E5D53] border border-[#122017]/10 hover:text-[#122017] hover:border-[#122017]/25'
                }`}
              >
                {chain.name}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[#4E5D53]">
          <span className="font-medium text-[#122017]">{selectedMarket.name}</span>
          <span aria-hidden="true"> · </span>
          <span>{selectedMarket.coverageNote}</span>
          <span aria-hidden="true"> · </span>
          <span>{selectedMarket.catalogHint}</span>
        </p>
      </div>

      {/* Category Filter + Search Bar */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#EAF4EC] p-1">
          {FOOD_CATEGORIES.map((category) => {
            const active = selectedCategory === category && !activeQuery;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setActiveQuery('');
                  setSearchQuery('');
                  setSelectedCategory(category);
                }}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#122017] shadow-sm'
                    : 'text-[#4E5D53] hover:text-[#122017]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E5D53]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ürün ara (ör. yumurta, kıyma)..."
              className="h-[42px] w-full rounded-lg border border-[#122017]/15 bg-white pl-9 pr-3 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:border-[#1E8E3E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-[#122017] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2a2a28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ara
          </button>
        </form>
      </div>

      {/* Results Area */}
      <div className="mt-6">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <span>{error}</span>
            <div className="flex items-center gap-2">
              {!selectedMarket.isLiveApi && (
                <button
                  type="button"
                  onClick={() => onSelectMarket('a101')}
                  className="rounded-md bg-[#1E8E3E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#167430] cursor-pointer"
                >
                  Canlı API (A101) Göster
                </button>
              )}
              <button
                type="button"
                onClick={() => void fetchMarketPrices(true)}
                className="rounded-md bg-white border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 cursor-pointer"
              >
                Tekrar Dene
              </button>
            </div>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 rounded-lg border border-[#122017]/8 bg-white p-4 animate-pulse"
              >
                <div className="h-3 w-24 rounded bg-[#EAF4EC]" />
                <div className="mt-3 h-4 w-3/4 rounded bg-[#EAF4EC]" />
                <div className="mt-8 flex justify-between">
                  <div className="h-5 w-20 rounded bg-[#EAF4EC]" />
                  <div className="h-8 w-24 rounded bg-[#EAF4EC]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && data && (
          <>
            {data.isStale && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-semibold">Önbellek Verisi (Güncel Değil): </span>
                  <span>
                    {data.staleWarning || 'Son başarılı market verisi gösteriliyor.'}{' '}
                    Son güncelleme tarihi: <strong className="tabular-nums">{formatDateTimeTr(data.lastUpdatedAt)}</strong>
                  </span>
                </div>
              </div>
            )}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E5D53]">
              <span>
                {data.note}
                {data.lastUpdatedAt
                  ? ` · Son güncelleme: ${formatDateTimeTr(data.lastUpdatedAt)}`
                  : ''}
                {data.fromCache && !data.isStale ? ' (Önbellekten hızlı sunum)' : ''}
              </span>
              {activeQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveQuery('');
                  }}
                  className="font-medium text-[#1E8E3E] hover:underline cursor-pointer"
                >
                  Aramayı temizle ({activeQuery})
                </button>
              )}
            </div>

            {data.items.length === 0 ? (
              <div className="rounded-lg border border-[#122017]/10 bg-white p-8 text-center text-sm text-[#4E5D53]">
                Bu şehir ve aramada eşleşen ürün bulunamadı. Farklı bir ürün adı veya market seçebilirsiniz.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.items.map((item) => {
                  const justAdded = recentlyAddedId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-lg border border-[#122017]/10 bg-white p-4 transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <div className="flex items-start gap-3">
                        {item.imageUrl && (
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-[#122017]/8 bg-[#F5FBF6] p-1">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#4E5D53] truncate">
                            {item.brandOrLabel}
                            <span aria-hidden="true"> · </span>
                            <span>{item.packageSize}</span>
                            {item.productCode ? ` · Kod: ${item.productCode}` : ''}
                          </p>
                          <h3 className="mt-0.5 text-sm font-semibold text-[#122017] leading-snug line-clamp-2">
                            {item.name}
                          </h3>
                          <p className="mt-1 text-xs text-[#4E5D53] truncate">
                            {item.depotName ? `${item.depotName}` : item.availabilityNote}
                            {item.unitPriceText ? ` · ${item.unitPriceText}` : ''}
                          </p>
                          {item.indexTime && (
                            <p className="mt-0.5 text-[11px] text-[#4E5D53]/80 tabular-nums">
                              Veri saati: {item.indexTime}
                              {item.discountRatio ? ` · %${item.discountRatio} indirim` : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#122017]/8 pt-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-base font-bold tabular-nums text-[#122017]">
                            {formatTry(item.priceTry)}
                          </span>
                          {item.discountlessPrice && item.discountlessPrice > item.priceTry && (
                            <span className="font-mono text-xs line-through tabular-nums text-[#4E5D53]">
                              {formatTry(item.discountlessPrice)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAdd(item)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            justAdded
                              ? 'bg-[#1E8E3E]/15 text-[#167430]'
                              : 'border border-[#122017]/15 bg-[#F5FBF6] text-[#122017] hover:border-[#1E8E3E] hover:bg-[#1E8E3E] hover:text-white'
                          }`}
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Eklendi</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              <span>Listeye Ekle</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {data.sources.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4E5D53]">
                <span className="font-medium text-[#122017]">Canlı Veri Kaynağı:</span>
                {data.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#1E8E3E] hover:underline"
                  >
                    <span className="max-w-[260px] truncate">{src.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
