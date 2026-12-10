import { AlertTriangle, ExternalLink, Scale } from 'lucide-react';
import { MARKET_CHAINS, formatDateTimeTr, formatTry } from '../constants';
import { BasketCompareResponse, BasketItem } from '../types';

interface BasketComparisonSectionProps {
  basketItems: BasketItem[];
  comparison: BasketCompareResponse | null;
  loading: boolean;
  error: string | null;
  onCompare: () => void;
  onOpenBasket: () => void;
}

export function BasketComparisonSection({
  basketItems,
  comparison,
  loading,
  error,
  onCompare,
  onOpenBasket,
}: BasketComparisonSectionProps) {
  return (
    <section
      id="sepet-karsilastir"
      className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 border-t border-[#122017]/8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#4E5D53]">
            03. Çoklu Market Karşılaştırma
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#122017]">
            Sepetin Hangi Markette Daha Ucuz?
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4E5D53]">
            Alışveriş listenizdeki ürünleri BİM, A101, ŞOK, Migros, CarrefourSA, Tarım Kredi ve Hakmar genelinde canlı API ile eşleştirip toplam sepet maliyetini yan yana görün.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenBasket}
            className="min-h-[42px] rounded-lg border border-[#122017]/15 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#122017] hover:bg-[#EAF4EC] cursor-pointer whitespace-nowrap shrink-0"
          >
            Listeyi Düzenle ({basketItems.length})
          </button>
          <button
            type="button"
            onClick={onCompare}
            disabled={loading || basketItems.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1E8E3E] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#167430] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>
              {loading ? 'Marketler Karşılaştırılıyor...' : 'Sepeti Karşılaştır'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          {error}
        </div>
      )}

      {!loading && !comparison && !error && (
        <div className="mt-7 rounded-xl border border-[#122017]/10 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#122017]">
              {basketItems.length === 0
                ? 'Karşılaştırmak için önce alışveriş listenize ürün ekleyin'
                : `Listenizde ${basketItems.length} ürün karşılaştırmaya hazır`}
            </h3>
            <p className="mt-1 text-sm text-[#4E5D53]">
              {basketItems.length === 0
                ? 'Yukarıdaki market fiyatlarından veya oluşturduğunuz tariflerden malzeme ekleyebilirsiniz.'
                : `${MARKET_CHAINS.filter((m) => m.isLiveApi).map((m) => m.name).join(', ')} zincirlerinde canlı şube fiyatları hesaplanacaktır.`}
            </p>
          </div>
          {basketItems.length > 0 && (
            <button
              type="button"
              onClick={onCompare}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#122017] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2a2a28] cursor-pointer whitespace-nowrap shrink-0"
            >
              Şimdi Hesapla
            </button>
          )}
        </div>
      )}

      {loading && (
        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-lg border border-[#122017]/10 bg-white p-5 animate-pulse"
            >
              <div className="h-4 w-24 rounded bg-[#EAF4EC]" />
              <div className="mt-3 h-7 w-32 rounded bg-[#EAF4EC]" />
              <div className="mt-5 h-16 w-full rounded bg-[#EAF4EC]" />
            </div>
          ))}
        </div>
      )}

      {!loading && comparison && (
        <div className="mt-7 space-y-4">
          {comparison.isStale && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold">Önbellek Verisi (Güncel Değil): </span>
                <span>
                  {comparison.staleWarning}{' '}
                  Son güncelleme: <strong className="tabular-nums">{formatDateTimeTr(comparison.lastUpdatedAt)}</strong>
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E5D53]">
            <span>
              En ekonomik sepet:{' '}
              <strong className="text-[#1E8E3E]">{comparison.cheapestMarket}</strong>
              {comparison.lastUpdatedAt
                ? ` · Güncelleme: ${formatDateTimeTr(comparison.lastUpdatedAt)}`
                : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {comparison.comparisons.map((market, index) => {
              const isCheapest = index === 0;
              return (
                <div
                  key={market.marketName}
                  className={`flex flex-col justify-between rounded-lg border p-5 bg-white ${
                    isCheapest
                      ? 'border-[#1E8E3E] ring-1 ring-[#1E8E3E]/20'
                      : 'border-[#122017]/10'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#122017]">
                        {market.marketName}
                      </h3>
                      <span className="text-xs text-[#4E5D53]">
                        {isCheapest ? 'En Uygun Toplam' : `${index + 1}. Sıra`}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#122017]">
                      {formatTry(market.totalTry)}
                    </p>
                    {typeof market.shelfTotalTry === 'number' &&
                      Math.abs(market.shelfTotalTry - market.totalTry) > 0.05 && (
                        <p className="mt-0.5 text-xs text-[#4E5D53] tabular-nums">
                          Raf paket toplamı: <strong className="text-[#122017]">{formatTry(market.shelfTotalTry)}</strong>
                        </p>
                      )}
                    <p className="mt-1 text-xs text-[#4E5D53]">
                      {market.matchedCount} ürün · {market.missingNotes}
                    </p>

                    <ul className="mt-4 space-y-2.5 border-t border-[#122017]/8 pt-3 text-xs">
                      {market.itemPrices.map((ip, i) => (
                        <li
                          key={`${ip.name}-${i}`}
                          className="space-y-0.5 text-[#4E5D53]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-[#122017] leading-snug">
                              {ip.matchedProduct}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-[#122017] shrink-0">
                              {formatTry(ip.priceTry)}
                            </span>
                          </div>
                          {(ip.unitPriceLabel || ip.packageSize) && (
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#4E5D53]">
                              <span className="truncate">
                                {ip.unitPriceLabel ? `Birim: ${ip.unitPriceLabel}` : ''}
                                {ip.weightNormalized && typeof ip.shelfPriceTry === 'number' && ip.packageSize
                                  ? ` · Raf (${ip.packageSize}): ${formatTry(ip.shelfPriceTry)}`
                                  : ip.packageSize
                                    ? ` · ${ip.packageSize}`
                                    : ''}
                              </span>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>

          {comparison.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4E5D53]">
              <span className="font-medium text-[#122017]">Karşılaştırma Kaynakları:</span>
              {comparison.sources.map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#1E8E3E] hover:underline"
                >
                  <span className="max-w-[180px] truncate">{src.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
