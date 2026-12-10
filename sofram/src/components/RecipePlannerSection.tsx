import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import {
  CITIES,
  DIET_PREFERENCES,
  MARKET_CHAINS,
  MEAL_OPTIONS,
  formatDateTimeTr,
  formatTry,
} from '../constants';
import {
  GeneratedRecipe,
  MarketId,
  MealType,
  RecipesGenerateResponse,
} from '../types';

interface RecipePlannerSectionProps {
  selectedMarketId: MarketId;
  onSelectMarket: (id: MarketId) => void;
  selectedCityId: string;
  onOpenRecipe: (recipe: GeneratedRecipe, mealImage: string) => void;
  onAddAllIngredients: (recipe: GeneratedRecipe) => void;
  addedRecipeIds: Set<string>;
}

export function RecipePlannerSection({
  selectedMarketId,
  onSelectMarket,
  selectedCityId,
  onOpenRecipe,
  onAddAllIngredients,
  addedRecipeIds,
}: RecipePlannerSectionProps) {
  const [mealType, setMealType] = useState<MealType>('kahvalti');
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([
    'Ekonomik',
    'Pratik (15-20 Dk)',
  ]);
  const [servings, setServings] = useState<number>(2);
  const [maxBudgetTry, setMaxBudgetTry] = useState<string>('');
  const [pantryNote, setPantryNote] = useState<string>('');
  const [result, setResult] = useState<RecipesGenerateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMode, setLoadingMode] = useState<'deterministic' | 'ai'>('deterministic');
  const [error, setError] = useState<string | null>(null);
  const [aiErrorMode, setAiErrorMode] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedMarket =
    MARKET_CHAINS.find((m) => m.id === selectedMarketId) || MARKET_CHAINS[0];
  const selectedCity = CITIES.find((c) => c.id === selectedCityId) || CITIES[0];
  const selectedMealObj =
    MEAL_OPTIONS.find((m) => m.id === mealType) || MEAL_OPTIONS[0];

  function togglePref(pref: string) {
    setSelectedPrefs((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref],
    );
  }

  function handleCancel() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  }

  async function runRecipeFetch(useAi: boolean) {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutMs = useAi ? 45000 : 18000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    setLoading(true);
    setLoadingMode(useAi ? 'ai' : 'deterministic');
    setError(null);
    setAiErrorMode(false);

    try {
      const res = await fetch('/api/recipes/generate', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketId: selectedMarket.id,
          market: selectedMarket.name,
          cityName: selectedCity.name,
          mealType,
          preferences: selectedPrefs,
          servings,
          maxBudgetTry: maxBudgetTry ? Number(maxBudgetTry) : undefined,
          pantryNote: useAi ? pantryNote.trim() : undefined,
          useAi,
          latitude: selectedCity.latitude,
          longitude: selectedCity.longitude,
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
        setAiErrorMode(Boolean(json.aiUnavailable));
        throw new Error(
          typeof json.error === 'string'
            ? json.error
            : 'Tarif maliyeti hesaplanamadı.',
        );
      }
      setResult(json as unknown as RecipesGenerateResponse);
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Tarif oluşturma sırasında bağlantı hatası oluştu.',
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const shouldUseAi = pantryNote.trim().length > 0;
    void runRecipeFetch(shouldUseAi);
  }

  return (
    <section
      id="tarif-olustur"
      className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 border-t border-[#122017]/8"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#4E5D53]">
          02. Öğün ve Bütçe Planlayıcı
        </p>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#122017]">
          Öğününe ve Seçtiğin Markete Göre Tarif Çıkar
        </h2>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Seçtiğiniz öğün ve tercihlere göre tariflerin malzemeleri doğrudan {selectedMarket.name} ({selectedCity.name}) gerçek ürünleriyle eşleştirilir; maliyet saf matematikle hesaplanır ve eşleşmeyen ürünler açıkça belirtilir.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-7 rounded-xl border border-[#122017]/10 bg-white p-5 sm:p-6 space-y-6"
      >
        <div>
          <label className="block text-xs font-semibold text-[#122017] mb-2.5">
            1. Öğün Seçimi
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MEAL_OPTIONS.map((opt) => {
              const active = opt.id === mealType;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMealType(opt.id)}
                  className={`flex items-center gap-3.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1E8E3E] bg-[#1E8E3E]/5'
                      : 'border-[#122017]/10 bg-[#F5FBF6] hover:border-[#122017]/25'
                  }`}
                >
                  <img
                    src={opt.image}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="h-14 w-16 shrink-0 rounded-md object-cover bg-[#EAF4EC]"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#122017]">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-xs text-[#4E5D53] line-clamp-2">
                      {opt.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#122017] mb-2.5">
            2. Ne Tür Şeyler Tüketmek İstiyorsunuz?
          </label>
          <div className="flex flex-wrap gap-2">
            {DIET_PREFERENCES.map((pref) => {
              const active = selectedPrefs.includes(pref);
              return (
                <button
                  key={pref}
                  type="button"
                  onClick={() => togglePref(pref)}
                  className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1E8E3E] text-white'
                      : 'bg-[#EAF4EC] text-[#4E5D53] hover:text-[#122017]'
                  }`}
                >
                  {pref}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#122017]/8 pt-5">
          <div>
            <label
              htmlFor="planner-market"
              className="block text-xs font-semibold text-[#122017] mb-1.5"
            >
              Fiyat Alınacak Market
            </label>
            <select
              id="planner-market"
              value={selectedMarketId}
              onChange={(e) => onSelectMarket(e.target.value as MarketId)}
              className="h-[44px] w-full rounded-lg border border-[#122017]/15 bg-[#F5FBF6] px-3 text-sm font-medium text-[#122017] focus:border-[#1E8E3E] focus:outline-none"
            >
              {MARKET_CHAINS.map((chain) => (
                <option key={chain.id} value={chain.id}>
                  {chain.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#122017] mb-1.5">
              Kişi Sayısı
            </span>
            <div className="flex h-[44px] items-center justify-between rounded-lg border border-[#122017]/15 bg-[#F5FBF6] px-2">
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                aria-label="Kişi sayısını azalt"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4E5D53] hover:bg-white hover:text-[#122017] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#122017]">
                {servings} Kişilik
              </span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(8, s + 1))}
                aria-label="Kişi sayısını artır"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4E5D53] hover:bg-white hover:text-[#122017] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="planner-budget"
              className="block text-xs font-semibold text-[#122017] mb-1.5"
            >
              Maks. Öğün Bütçesi (Opsiyonel)
            </label>
            <input
              id="planner-budget"
              type="number"
              min="30"
              step="10"
              value={maxBudgetTry}
              onChange={(e) => setMaxBudgetTry(e.target.value)}
              placeholder="ör. 200 ₺"
              className="h-[44px] w-full rounded-lg border border-[#122017]/15 bg-[#F5FBF6] px-3 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:border-[#1E8E3E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="planner-pantry"
              className="block text-xs font-semibold text-[#122017] mb-1.5"
            >
              Özel İstek (Yalnızca AI İçin)
            </label>
            <input
              id="planner-pantry"
              type="text"
              value={pantryNote}
              onChange={(e) => setPantryNote(e.target.value)}
              placeholder="Boşsa AI kullanılmaz..."
              className="h-[44px] w-full rounded-lg border border-[#122017]/15 bg-[#F5FBF6] px-3 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:border-[#1E8E3E] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-xs text-[#4E5D53]">
            {selectedMarket.isLiveApi
              ? `${selectedMarket.name} canlı API ürün fiyatları (${selectedCity.name}) doğrudan tarife aktarılır.`
              : `${selectedMarket.name} için canlı API bağlantısı yoktur; eşleşmeyen ürünler açıkça belirtilir.`}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {loading ? (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#122017]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#122017] hover:bg-[#EAF4EC] cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>
                  {loadingMode === 'ai'
                    ? 'Özel Tarif İsteğini İptal Et'
                    : 'İsteği İptal Et'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1E8E3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#167430] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {pantryNote.trim()
                      ? `Özel Tarif Üret + ${selectedMarket.name} Fiyatla`
                      : `${selectedMarket.name} Fiyatlarıyla Tarif Çıkar`}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {!pantryNote.trim() && (
                  <button
                    type="button"
                    onClick={() => void runRecipeFetch(true)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#122017]/15 bg-white px-4 py-2.5 text-xs font-medium text-[#122017] hover:bg-[#EAF4EC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    AI ile Yeni Tarif Öner
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <span>{error}</span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {aiErrorMode && (
              <button
                type="button"
                onClick={() => {
                  setPantryNote('');
                  void runRecipeFetch(false);
                }}
                className="rounded-md bg-[#1E8E3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#167430] cursor-pointer whitespace-nowrap"
              >
                Hazır Tarifleri Gerçek Fiyatla Getir
              </button>
            )}
            <button
              type="button"
              onClick={() => void runRecipeFetch(loadingMode === 'ai')}
              className="rounded-md border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-900 hover:bg-red-100 cursor-pointer whitespace-nowrap"
            >
              Tekrar Dene
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-[#4E5D53]">
            {loadingMode === 'ai'
              ? 'Yapay zekâ tarif oluşturuyor (yoğunluk varsa 2, 5, 10 sn aralıklarla otomatik yeniden denenir), ardından gerçek market fiyatlarıyla eşleştirilecek...'
              : `${selectedMarket.name} (${selectedCity.name}) gerçek ürün fiyatları çekilip tarif maliyetleri hesaplanıyor...`}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[#122017]/10 bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EAF4EC]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-32 rounded bg-[#EAF4EC]" />
                  <div className="h-5 w-3/4 rounded bg-[#EAF4EC]" />
                  <div className="h-12 w-full rounded bg-[#EAF4EC]" />
                  <div className="h-10 w-full rounded bg-[#EAF4EC]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recipe Results */}
      {!loading && result && (
        <div className="mt-8">
          {result.isStale && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold">Önbellek Verisi (Güncel Değil): </span>
                <span>
                  {result.staleWarning || 'Bazı fiyatlar önbellekten alındı.'}{' '}
                  Son güncelleme: <strong className="tabular-nums">{formatDateTimeTr(result.lastUpdatedAt)}</strong>
                </span>
              </div>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E5D53]">
            <span>
              <strong className="text-[#122017]">{result.market}</strong> · {result.priceSourceNote}
              {result.lastUpdatedAt
                ? ` · Veri güncelleme: ${formatDateTimeTr(result.lastUpdatedAt)}`
                : ''}
            </span>
            <span>
              {result.generationMode === 'catalog_deterministic'
                ? 'Yapay zekâ kotası kullanılmadı (Deterministik hesap)'
                : 'Özel AI tarifi + Gerçek market fiyat eşleştirme'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {result.recipes.map((recipe) => {
              const isAdded = addedRecipeIds.has(recipe.id);
              const mealImage =
                MEAL_OPTIONS.find((m) => m.id === recipe.mealType)?.image ||
                selectedMealObj.image;
              return (
                <article
                  key={recipe.id}
                  className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#122017]/10 bg-white transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAF4EC]">
                      <img
                        src={mealImage}
                        alt={recipe.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#4E5D53]">
                        {result.market}
                        <span aria-hidden="true"> · </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {recipe.prepMinutes} dk
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {recipe.servings} Kişi
                        </span>
                      </p>

                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#122017] leading-snug">
                        {recipe.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#4E5D53] line-clamp-3 leading-relaxed">
                        {recipe.summary}
                      </p>

                      <p className="mt-3 text-xs font-medium text-[#4E5D53]">
                        Eşleşme:{' '}
                        <span className="tabular-nums text-[#122017]">
                          {recipe.matchedCount}/{recipe.ingredients.length} malzeme
                        </span>
                        {recipe.unmatchedCount > 0 && (
                          <span className="text-amber-800">
                            {' '}
                            · {recipe.unmatchedCount} bulunamadı ({recipe.unmatchedIngredients.join(', ')})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#122017]/8 bg-[#F5FBF6]/60 px-5 py-4 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-xs text-[#4E5D53]">Eşleşen Maliyet</p>
                        <p className="font-mono text-lg font-bold tabular-nums text-[#1E8E3E]">
                          {recipe.matchedCount > 0
                            ? formatTry(recipe.portionCostTry)
                            : 'Fiyat Yok'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-[#4E5D53]">Market Paketleri</p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#122017]">
                          {recipe.matchedCount > 0
                            ? formatTry(recipe.totalPackageCostTry)
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(recipe, mealImage)}
                        className="flex-1 min-h-[40px] rounded-lg bg-[#122017] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2a2a28] transition-colors cursor-pointer"
                      >
                        Malzeme & Yapılış
                      </button>
                      <button
                        type="button"
                        disabled={recipe.matchedCount === 0}
                        onClick={() => onAddAllIngredients(recipe)}
                        aria-label="Eşleşen malzemeleri listeye ekle"
                        className={`inline-flex min-h-[40px] items-center justify-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
                          isAdded
                            ? 'border-[#1E8E3E]/30 bg-[#1E8E3E]/10 text-[#167430]'
                            : 'border-[#122017]/15 bg-white text-[#122017] hover:border-[#1E8E3E]'
                        }`}
                      >
                        <ShoppingBag className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {result.sources.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4E5D53]">
              <span className="font-medium text-[#122017]">Fiyat Veri Kaynağı:</span>
              {result.sources.map((src) => (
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
        </div>
      )}
    </section>
  );
}
