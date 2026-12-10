import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { MealType } from './src/types';
import {
  fetchMarketCategoryItems,
  formatMarketApiError,
  getFreshCached,
  getStaleCached,
  MARKET_ID_TO_API_KEY,
  MARKET_KEY_TO_NAME,
  type MarketFiyatiProduct,
  queryMarketFiyatiApi,
  setBothCaches,
} from './server/marketDataService';
import { selectCuratedBlueprints } from './server/curatedRecipes';
import { matchAndPriceRecipes } from './server/recipeCostEngine';
import {
  expandIngredientSearchKeywords,
  extractUnitFromText,
  normalizeTr,
  pickBestProductForMarket,
} from './server/productMatcher';
import {
  AiServiceUnavailableError,
  generateCustomRecipeBlueprintsWithAi,
} from './server/aiRecipeService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function bindRequestAbort(req: express.Request): AbortController {
  const controller = new AbortController();
  req.on('close', () => {
    if (!req.complete) {
      controller.abort();
    }
  });
  return controller;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post('/api/market-prices', async (req, res) => {
  const reqAbort = bindRequestAbort(req);

  try {
    const marketId = String(req.body?.marketId || 'bim').trim();
    const market = String(req.body?.market || 'BİM').trim();
    const category = String(req.body?.category || 'Temel Gıda').trim();
    const query = String(req.body?.query || '').trim();
    const latitude = Number(req.body?.latitude) || 41.0082;
    const longitude = Number(req.body?.longitude) || 28.9784;
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const apiMarketKey = MARKET_ID_TO_API_KEY[marketId];

    // Direct live Market Fiyatı API path (0 AI calls, 0 quota usage)
    if (apiMarketKey) {
      const result = await fetchMarketCategoryItems({
        marketId,
        marketName: market,
        category,
        query,
        latitude,
        longitude,
        forceRefresh,
        signal: reqAbort.signal,
      });

      return res.json({
        market,
        category,
        fetchedAt: result.fetchedAt,
        lastUpdatedAt: result.lastUpdatedAt,
        fromCache: result.fromCache,
        isStale: result.isStale,
        staleWarning: result.staleWarning,
        sourceType: 'live_api',
        note: result.isStale
          ? `${market} için son başarılı önbellek verisi gösteriliyor (${result.items.length} ürün).`
          : `${market} için Market Fiyatı canlı şube veritabanından (${result.items.length} ürün) doğrudan çekildi.`,
        items: result.items,
        sources: [
          {
            title: 'Market Fiyatı Resmi Veri Portalı (marketfiyati.org.tr)',
            uri: 'https://marketfiyati.org.tr',
          },
        ],
      });
    }

    // Non-API regional chains (Kim Market, Snowy) — web search fallback only when explicitly selected
    const regionalCacheKey = `regional:${marketId}:${category}:${query.toLowerCase()}`;
    if (!forceRefresh) {
      const fresh = getFreshCached<Record<string, unknown>>(regionalCacheKey);
      if (fresh) {
        return res.json({
          ...fresh.data,
          fromCache: true,
          isStale: false,
          lastUpdatedAt: fresh.fetchedAt,
        });
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: `${market} merkezi API'de yer almıyor ve web arama servisi şu an kapalı. BİM, A101, ŞOK, Migros, CarrefourSA, Tarım Kredi veya Hakmar'ı seçerek canlı fiyatları anında görebilirsiniz.`,
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const currentDate = new Date().toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const prompt = `Sen Türkiye market fiyatları araştırma yardımcısısın. Google Arama ile "${market}" market zincirinin "${query || category}" güncel ürün fiyatlarını (${currentDate}) araştır ve 8 ürünü JSON döndür: {"note":"...","items":[{"id":"1","name":"...","brandOrLabel":"...","category":"${category}","packageSize":"...","priceTry":99.5,"unitPriceText":"...","availabilityNote":"Web sonucu"}]}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = response.text || '';
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start === -1 || end === -1) {
        throw new Error('Geçersiz web arama yanıtı.');
      }
      const parsed = JSON.parse(text.slice(start, end + 1)) as {
        note?: string;
        items?: Array<{
          id?: string;
          name: string;
          brandOrLabel?: string;
          category?: string;
          packageSize?: string;
          priceTry: number;
          unitPriceText?: string;
          availabilityNote?: string;
        }>;
      };

      const payload = {
        market,
        category,
        fetchedAt: new Date().toISOString(),
        fromCache: false,
        isStale: false,
        sourceType: 'web_grounding',
        note:
          parsed.note ||
          `${market} merkezi API'de yer almadığı için web broşür sonuçlarından derlendi.`,
        items: (parsed.items || []).map((item, idx) => ({
          id: item.id || `reg-${idx + 1}`,
          name: item.name,
          brandOrLabel: item.brandOrLabel || market,
          category: item.category || category,
          packageSize: item.packageSize || '1 Adet',
          priceTry: Number(item.priceTry) || 0,
          unitPriceText: item.unitPriceText || '',
          availabilityNote: item.availabilityNote || 'Web sonucu',
        })),
        sources: [],
      };

      const savedAt = setBothCaches(regionalCacheKey, payload);
      return res.json({ ...payload, lastUpdatedAt: savedAt });
    } catch {
      const stale = getStaleCached<Record<string, unknown>>(regionalCacheKey);
      if (stale) {
        return res.json({
          ...stale.data,
          fromCache: true,
          isStale: true,
          lastUpdatedAt: stale.fetchedAt,
          staleWarning:
            'Web arama servisi geçici olarak yanıt vermediği için önbellekteki son veriler gösteriliyor (güncel olmayabilir).',
        });
      }
      return res.status(503).json({
        error: `${market} için web fiyat sorgusu geçici olarak yoğun. Canlı API bağlı A101, BİM, ŞOK, Migros, CarrefourSA, Tarım Kredi veya Hakmar'ı kullanabilirsiniz.`,
      });
    }
  } catch (err) {
    if (reqAbort.signal.aborted) {
      return res.status(499).json({ error: 'İstek iptal edildi.' });
    }
    return res.status(502).json({ error: formatMarketApiError(err) });
  }
});

app.post('/api/recipes/generate', async (req, res) => {
  const reqAbort = bindRequestAbort(req);

  try {
    const marketId = String(req.body?.marketId || 'a101').trim();
    const market = String(req.body?.market || 'A101').trim();
    const cityName = String(req.body?.cityName || 'İstanbul').trim();
    const mealTypeRaw = String(req.body?.mealType || 'kahvalti').trim();
    const mealType: MealType =
      mealTypeRaw === 'ogle' || mealTypeRaw === 'aksam' ? mealTypeRaw : 'kahvalti';
    const preferences = Array.isArray(req.body?.preferences)
      ? req.body.preferences.map((p: unknown) => String(p))
      : [];
    const servings = Math.max(1, Math.min(8, Number(req.body?.servings) || 2));
    const maxBudgetTry = req.body?.maxBudgetTry ? Number(req.body?.maxBudgetTry) : null;
    const pantryNote = String(req.body?.pantryNote || '').trim();
    const useAi = Boolean(req.body?.useAi) || pantryNote.length > 0;
    const latitude = Number(req.body?.latitude) || 41.0082;
    const longitude = Number(req.body?.longitude) || 28.9784;

    // Step 1: Select recipe blueprints (AI is ONLY called if custom recipe / pantryNote is requested)
    let blueprints = selectCuratedBlueprints(mealType, preferences);
    let generationMode: 'catalog_deterministic' | 'ai_recipe_deterministic_pricing' =
      'catalog_deterministic';

    if (useAi) {
      blueprints = await generateCustomRecipeBlueprintsWithAi({
        mealType,
        preferences,
        pantryNote,
        signal: reqAbort.signal,
      });
      generationMode = 'ai_recipe_deterministic_pricing';
    }

    // Step 2: Match ingredients & compute costs strictly with TypeScript against real market API (ZERO AI!)
    const pricing = await matchAndPriceRecipes({
      blueprints,
      marketId,
      marketName: market,
      cityName,
      mealType,
      servings,
      latitude,
      longitude,
      signal: reqAbort.signal,
    });

    const sortedRecipes = [...pricing.recipes];
    if (maxBudgetTry && maxBudgetTry > 0) {
      sortedRecipes.sort((a, b) => {
        const aWithin = a.portionCostTry <= maxBudgetTry ? 0 : 1;
        const bWithin = b.portionCostTry <= maxBudgetTry ? 0 : 1;
        if (aWithin !== bWithin) return aWithin - bWithin;
        return a.portionCostTry - b.portionCostTry;
      });
    }

    const priceSourceNote = MARKET_ID_TO_API_KEY[marketId]
      ? `${market} (${cityName}) canlı API ürünleriyle ${pricing.matchedProductsCount} malzeme doğrudan eşleştirildi` +
        (pricing.unmatchedIngredientsTotal > 0
          ? `, ${pricing.unmatchedIngredientsTotal} malzeme mağazada bulunamadı`
          : '')
      : `${market} için canlı API bağlantısı olmadığından ürünler eşleştirilemedi (tahmini fiyat üretilmedi)`;

    return res.json({
      market,
      mealType,
      servings,
      fetchedAt: new Date().toISOString(),
      lastUpdatedAt: pricing.lastUpdatedAt,
      isStale: pricing.isStale,
      staleWarning: pricing.isStale
        ? 'Bazı ürün fiyatları market API geçici kesintisi nedeniyle önbellekteki son kayıttan alındı (güncel olmayabilir).'
        : undefined,
      generationMode,
      priceSourceNote,
      recipes: sortedRecipes,
      sources: MARKET_ID_TO_API_KEY[marketId]
        ? [
            {
              title: 'Market Fiyatı Resmi Veri Portalı (marketfiyati.org.tr)',
              uri: 'https://marketfiyati.org.tr',
            },
          ]
        : [],
    });
  } catch (err) {
    if (reqAbort.signal.aborted) {
      return res.status(499).json({ error: 'Tarif isteği iptal edildi.' });
    }
    if (err instanceof AiServiceUnavailableError) {
      return res.status(err.statusCode).json({
        error: err.message,
        aiUnavailable: true,
      });
    }
    return res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Tarif maliyeti hesaplanırken beklenmeyen bir hata oluştu.',
    });
  }
});

app.post('/api/basket/compare', async (req, res) => {
  const reqAbort = bindRequestAbort(req);

  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const latitude = Number(req.body?.latitude) || 41.0082;
    const longitude = Number(req.body?.longitude) || 28.9784;

    if (items.length === 0) {
      return res
        .status(400)
        .json({ error: 'Karşılaştırma için alışveriş listenizde en az 1 ürün olmalıdır.' });
    }

    const MARKET_NAME_STRIP_RE = /\((?:bim|bİM|a101|şok|sok|migros|carrefoursa|tarım kredi|hakmar|kim market|snowy)\)/gi;

    interface BasketItemSpec {
      displayName: string;
      queryText: string;
      baseKeyword: string;
      expandedKeywords: string[];
      targetQuantity: ReturnType<typeof extractUnitFromText> | null;
      quantity: number;
    }

    const itemSpecs: BasketItemSpec[] = items.map(
      (item: { name?: string; packageSize?: string; quantity?: number }) => {
        const rawName = String(item.name || 'Gıda')
          .replace(MARKET_NAME_STRIP_RE, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const pkgText = String(item.packageSize || '').trim();
        const qty = Math.max(1, Number(item.quantity) || 1);

        const parsedTarget =
          (pkgText ? extractUnitFromText(pkgText) : null) ||
          extractUnitFromText(rawName);
        const targetQuantity =
          parsedTarget && parsedTarget.family !== 'unknown'
            ? parsedTarget
            : extractUnitFromText(rawName);

        const cleanSearchBase = rawName
          .replace(/\([^)]*\)/g, ' ')
          .replace(/\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|l|adet)/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const words = cleanSearchBase.split(' ').filter((w) => w.length > 1);
        const baseKeyword = words.slice(0, 3).join(' ') || cleanSearchBase || rawName;
        const expandedKeywords = expandIngredientSearchKeywords(baseKeyword, [baseKeyword]).slice(0, 2);

        return {
          displayName: String(item.name || baseKeyword),
          queryText: `${rawName} ${pkgText}`.trim(),
          baseKeyword,
          expandedKeywords,
          targetQuantity:
            targetQuantity.family !== 'unknown' ? targetQuantity : null,
          quantity: qty,
        };
      },
    );

    const basketCacheKey = `basket:${itemSpecs
      .map((s) => `${s.queryText.toLowerCase()}x${s.quantity}`)
      .join('|')}:${latitude.toFixed(2)},${longitude.toFixed(2)}`;

    try {
      // Query expanded keywords for each item and merge unique products per item (ZERO AI!)
      const searchResults: MarketFiyatiProduct[][] = await Promise.all(
        itemSpecs.map(async (spec) => {
          const batches = await Promise.all(
            spec.expandedKeywords.map((kw: string) =>
              queryMarketFiyatiApi(kw, latitude, longitude, 25, 45, reqAbort.signal),
            ),
          );
          const merged = new Map<string, MarketFiyatiProduct>();
          for (const list of batches) {
            for (const prod of list) {
              if (!merged.has(prod.id)) {
                merged.set(prod.id, prod);
              }
            }
          }
          return Array.from(merged.values());
        }),
      );

      const activeMarketKeys = Object.keys(MARKET_KEY_TO_NAME);
      const comparisons = activeMarketKeys.map((marketKey) => {
        const marketName = MARKET_KEY_TO_NAME[marketKey];
        let totalTry = 0;
        let shelfTotalTry = 0;
        let matchedCount = 0;
        const itemPrices: Array<{
          name: string;
          matchedProduct: string;
          brand?: string;
          packageSize: string;
          shelfPriceTry: number;
          priceTry: number;
          unitPriceTry: number;
          unitPriceLabel: string;
          weightNormalized: boolean;
          matchNote: string;
        }> = [];

        itemSpecs.forEach((spec, idx: number) => {
          const candidates = searchResults[idx] || [];
          const best = pickBestProductForMarket({
            products: candidates,
            marketApiKey: marketKey,
            queryText: spec.queryText,
            targetQuantity: spec.targetQuantity,
            preferredUnitFamily:
              spec.targetQuantity && spec.targetQuantity.family !== 'unknown'
                ? spec.targetQuantity.family
                : undefined,
          });

          if (best && typeof best.depot.price === 'number') {
            matchedCount++;
            const shelfLine = Number((best.depot.price * spec.quantity).toFixed(2));
            shelfTotalTry += shelfLine;

            let comparableLine = shelfLine;
            let weightNormalized = false;

            if (
              spec.targetQuantity &&
              spec.targetQuantity.family !== 'unknown' &&
              best.parsedQuantity.family === spec.targetQuantity.family &&
              best.parsedQuantity.value > 0
            ) {
              const ratio = spec.targetQuantity.value / best.parsedQuantity.value;
              comparableLine = Number((shelfLine * ratio).toFixed(2));
              weightNormalized = Math.abs(ratio - 1) > 0.03;
            }

            totalTry += comparableLine;

            const prodBrand =
              best.product.brand && best.product.brand !== 'Markasız'
                ? best.product.brand
                : undefined;

            const requestedNorm = normalizeTr(spec.queryText);
            const brandNote =
              prodBrand &&
              requestedNorm.includes(normalizeTr(prodBrand))
                ? 'Aynı marka'
                : prodBrand
                  ? `Marka: ${prodBrand}`
                  : '';

            const sizeNote = weightNormalized
              ? `Raf paketi: ${best.packageSize} (${shelfLine.toFixed(2).replace('.', ',')} ₺) → İstenen miktara oranlandı`
              : `Paket: ${best.packageSize}`;

            const matchNote = [brandNote, sizeNote, `Birim: ${best.unitPrice.formatted}`]
              .filter(Boolean)
              .join(' · ');

            itemPrices.push({
              name: spec.displayName,
              matchedProduct: best.product.title,
              brand: prodBrand,
              packageSize: best.packageSize,
              shelfPriceTry: shelfLine,
              priceTry: comparableLine,
              unitPriceTry: best.unitPrice.unitPriceTry,
              unitPriceLabel: best.unitPrice.formatted,
              weightNormalized,
              matchNote,
            });
          }
        });

        const missingCount = itemSpecs.length - matchedCount;
        return {
          marketName,
          totalTry: Number(totalTry.toFixed(2)),
          shelfTotalTry: Number(shelfTotalTry.toFixed(2)),
          matchedCount,
          missingNotes:
            missingCount === 0
              ? 'Tüm ürünler birim fiyat ve gramaj bazında eşleşti'
              : `${matchedCount}/${itemSpecs.length} ürün bu zincirde bulundu`,
          itemPrices,
        };
      });

      const nonEmpty = comparisons.filter((c) => c.matchedCount > 0);
      nonEmpty.sort((a, b) => {
        if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
        return a.totalTry - b.totalTry;
      });

      const payload = {
        cheapestMarket: nonEmpty[0]?.marketName || 'A101',
        comparisons: nonEmpty,
        sources: [
          {
            title: 'Market Fiyatı Resmi Veri Portalı (marketfiyati.org.tr)',
            uri: 'https://marketfiyati.org.tr',
          },
        ],
      };

      const savedAt = setBothCaches(basketCacheKey, payload);
      return res.json({
        ...payload,
        fetchedAt: savedAt,
        lastUpdatedAt: savedAt,
        isStale: false,
      });
    } catch (err) {
      if (reqAbort.signal.aborted) throw err;
      const stale = getStaleCached<Record<string, unknown>>(basketCacheKey);
      if (stale) {
        return res.json({
          ...stale.data,
          fetchedAt: new Date().toISOString(),
          lastUpdatedAt: stale.fetchedAt,
          isStale: true,
          staleWarning:
            'Market veri kaynağına geçici olarak ulaşılamadığı için son başarılı karşılaştırma önbellekten gösteriliyor (güncel olmayabilir).',
        });
      }
      throw err;
    }
  } catch (err) {
    if (reqAbort.signal.aborted) {
      return res.status(499).json({ error: 'Sepet karşılaştırması iptal edildi.' });
    }
    return res.status(502).json({ error: formatMarketApiError(err) });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sofram server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
