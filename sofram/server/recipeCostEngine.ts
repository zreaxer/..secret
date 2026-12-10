import type {
  GeneratedRecipe,
  MealType,
  RecipeIngredient,
} from '../src/types';
import {
  fetchIngredientCandidateProducts,
  MARKET_ID_TO_API_KEY,
} from './marketDataService';
import type { IngredientUnit, RecipeBlueprint } from './curatedRecipes';
import {
  calculateUnitPrice,
  expandIngredientSearchKeywords,
  getProducePieceWeightG,
  parsePackageQuantity,
  scoreProductForQuery,
} from './productMatcher';

function unitToFamily(unit: IngredientUnit): 'mass_g' | 'vol_ml' | 'count' {
  if (unit === 'g') return 'mass_g';
  if (unit === 'ml') return 'vol_ml';
  return 'count';
}

function formatRequiredAmount(amount: number, unit: IngredientUnit): string {
  if (unit === 'g' && amount >= 1000) {
    return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)} kg`;
  }
  if (unit === 'ml' && amount >= 1000) {
    return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)} L`;
  }
  return `${Number.isInteger(amount) ? amount : Number(amount.toFixed(1))} ${unit}`;
}

function formatPackageMassOrVol(value: number, family: 'mass_g' | 'vol_ml'): string {
  if (family === 'mass_g') {
    return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 2)} kg` : `${Math.round(value)} g`;
  }
  return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 2)} L` : `${Math.round(value)} ml`;
}

export interface DeterministicRecipePricingResult {
  recipes: GeneratedRecipe[];
  isStale: boolean;
  lastUpdatedAt: string;
  matchedProductsCount: number;
  unmatchedIngredientsTotal: number;
}

export async function matchAndPriceRecipes(params: {
  blueprints: RecipeBlueprint[];
  marketId: string;
  marketName: string;
  cityName: string;
  mealType: MealType;
  servings: number;
  latitude: number;
  longitude: number;
  signal?: AbortSignal;
}): Promise<DeterministicRecipePricingResult> {
  const {
    blueprints,
    marketId,
    marketName,
    cityName,
    mealType,
    servings,
    latitude,
    longitude,
    signal,
  } = params;

  const apiMarketKey = MARKET_ID_TO_API_KEY[marketId];

  type CandidateItem = Awaited<
    ReturnType<typeof fetchIngredientCandidateProducts>
  >['products'][number];

  interface ScoredCandidate {
    item: CandidateItem;
    score: number;
    unitPriceTry: number;
  }

  // Deduplicate all ingredient search requests by normalized name + expanded keywords + unit
  const uniqueQuerySpecs = new Map<
    string,
    { name: string; unit: IngredientUnit; keywords: string[] }
  >();

  for (const bp of blueprints) {
    for (const ing of bp.ingredients) {
      const expanded = expandIngredientSearchKeywords(ing.name, ing.searchKeywords);
      const specKey = `${ing.name.toLowerCase()}::${ing.unit}::${expanded.join('|').toLowerCase()}`;
      if (!uniqueQuerySpecs.has(specKey)) {
        uniqueQuerySpecs.set(specKey, {
          name: ing.name,
          unit: ing.unit,
          keywords: expanded,
        });
      }
    }
  }

  let anyStale = false;
  let oldestOrLatestUpdate = new Date().toISOString();

  // Fetch & score live market candidates per unique ingredient (ZERO AI!)
  const candidateStore = new Map<string, CandidateItem[]>();

  if (apiMarketKey) {
    const entries = Array.from(uniqueQuerySpecs.entries());
    await Promise.all(
      entries.map(async ([specKey, spec]) => {
        const reqFamily = unitToFamily(spec.unit);
        const queryLabel = `${spec.name} ${spec.keywords[0] || ''}`.trim();

        for (const kw of spec.keywords) {
          if (signal?.aborted) {
            throw new Error('İstek kullanıcı tarafından iptal edildi.');
          }
          try {
            const res = await fetchIngredientCandidateProducts({
              keyword: kw,
              marketApiKey: apiMarketKey,
              latitude,
              longitude,
              signal,
            });
            if (res.isStale) anyStale = true;
            if (res.lastUpdatedAt) oldestOrLatestUpdate = res.lastUpdatedAt;

            const scored: ScoredCandidate[] = [];
            for (const item of res.products) {
              const preferredFam =
                reqFamily === 'count' && getProducePieceWeightG(spec.name) !== null
                  ? 'mass_g'
                  : reqFamily;
              const score = scoreProductForQuery({
                product: item.product,
                depot: item.depot,
                queryText: queryLabel,
                preferredUnitFamily: preferredFam,
              });
              if (score === null) continue;

              const parsedQty = parsePackageQuantity(
                item.packageSize,
                item.product.title,
                preferredFam,
              );
              const unitInfo = calculateUnitPrice(item.depot.price ?? 0, parsedQty);
              scored.push({
                item,
                score,
                unitPriceTry: unitInfo.unitPriceTry,
              });
            }

            if (scored.length > 0) {
              scored.sort((a, b) => b.score - a.score);
              const topScore = scored[0].score;
              const topTier = scored.filter((s) => topScore - s.score <= 12);
              topTier.sort((a, b) => a.unitPriceTry - b.unitPriceTry);
              candidateStore.set(
                specKey,
                topTier.map((s) => s.item),
              );
              return;
            }
          } catch (err) {
            if (signal?.aborted) throw err;
            // Continue to next fallback keyword; if none match, ingredient stays unmatched
          }
        }
        candidateStore.set(specKey, []);
      }),
    );
  }

  let totalMatchedProductsCount = 0;
  let totalUnmatchedCount = 0;

  const recipes: GeneratedRecipe[] = blueprints.map((bp) => {
    const ingredients: RecipeIngredient[] = [];
    const unmatchedNames: string[] = [];

    for (const ing of bp.ingredients) {
      const totalRequired = ing.amountPerServing * servings;
      const amountDisplay = formatRequiredAmount(totalRequired, ing.unit);
      const expanded = expandIngredientSearchKeywords(ing.name, ing.searchKeywords);
      const specKey = `${ing.name.toLowerCase()}::${ing.unit}::${expanded.join('|').toLowerCase()}`;
      const candidates = candidateStore.get(specKey) || [];

      if (!apiMarketKey) {
        unmatchedNames.push(ing.name);
        totalUnmatchedCount++;
        ingredients.push({
          name: ing.name,
          amount: amountDisplay,
          matched: false,
          marketProductMatch: null,
          productCode: null,
          packageSize: null,
          packagePriceTry: null,
          discountlessPrice: null,
          usedCostTry: null,
          depotName: null,
          indexTime: null,
          priceNote: '',
          unmatchedReason: `${marketName} için canlı API bağlantısı bulunmuyor; tahmini fiyat üretilmedi.`,
        });
        continue;
      }

      if (candidates.length === 0) {
        unmatchedNames.push(ing.name);
        totalUnmatchedCount++;
        ingredients.push({
          name: ing.name,
          amount: amountDisplay,
          matched: false,
          marketProductMatch: null,
          productCode: null,
          packageSize: null,
          packagePriceTry: null,
          discountlessPrice: null,
          usedCostTry: null,
          depotName: null,
          indexTime: null,
          priceNote: '',
          unmatchedReason: `${marketName} (${cityName}) canlı verisinde eşleşen ürün bulunamadı.`,
        });
        continue;
      }

      const chosen = candidates[0];
      const pkgPrice = Number((chosen.depot.price ?? 0).toFixed(2));
      const discountless =
        chosen.depot.discount && typeof chosen.depot.discountlessPrice === 'number'
          ? Number(chosen.depot.discountlessPrice.toFixed(2))
          : null;

      const reqFamily = unitToFamily(ing.unit);
      const produceGramsPerPiece =
        ing.unit === 'adet'
          ? getProducePieceWeightG(`${ing.name} ${chosen.product.title}`)
          : null;
      const pkgPreferredFamily =
        reqFamily === 'count' && produceGramsPerPiece !== null ? 'mass_g' : reqFamily;
      const parsedPkg = parsePackageQuantity(
        chosen.packageSize,
        chosen.product.title,
        pkgPreferredFamily,
      );

      let usedCost = pkgPrice;
      let priceNote = '';

      if (parsedPkg.family === reqFamily && parsedPkg.value > 0) {
        const ratio = totalRequired / parsedPkg.value;
        usedCost = Number((pkgPrice * ratio).toFixed(2));
        if (ratio > 1) {
          const packsNeeded = Math.ceil(ratio);
          priceNote = `${packsNeeded} paket gerekir (${amountDisplay} kullanım payı)`;
        } else {
          const pct = Math.max(1, Math.round(ratio * 100));
          priceNote = `Paketin %${pct}'i kullanılıyor (${amountDisplay} / ${chosen.packageSize})`;
        }
      } else if (
        ing.unit === 'adet' &&
        produceGramsPerPiece !== null &&
        parsedPkg.family === 'mass_g' &&
        parsedPkg.value > 0
      ) {
        const estimatedGrams = totalRequired * produceGramsPerPiece;
        const ratio = estimatedGrams / parsedPkg.value;
        usedCost = Number((pkgPrice * ratio).toFixed(2));
        const pct = Math.max(1, Math.round(ratio * 100));
        const pkgMassLabel = formatPackageMassOrVol(parsedPkg.value, 'mass_g');
        priceNote = `${amountDisplay} (≈ ${Math.round(estimatedGrams)} g) / ${pkgMassLabel} paket · %${pct} kullanım payı`;
      } else {
        usedCost = pkgPrice;
        priceNote = 'Paket birimi uyuşmadığından tam paket fiyatı esas alındı';
      }

      totalMatchedProductsCount++;
      ingredients.push({
        name: ing.name,
        amount: amountDisplay,
        matched: true,
        marketProductMatch: chosen.product.title,
        productCode: chosen.productCode,
        packageSize: chosen.packageSize,
        packagePriceTry: pkgPrice,
        discountlessPrice: discountless,
        usedCostTry: usedCost,
        depotName: chosen.depot.depotName || marketName,
        indexTime: chosen.depot.indexTime || null,
        priceNote,
      });
    }

    const portionCostTry = Number(
      ingredients
        .reduce((sum, i) => sum + (i.matched && i.usedCostTry !== null ? i.usedCostTry : 0), 0)
        .toFixed(2),
    );
    const totalPackageCostTry = Number(
      ingredients
        .reduce(
          (sum, i) => sum + (i.matched && i.packagePriceTry !== null ? i.packagePriceTry : 0),
          0,
        )
        .toFixed(2),
    );

    return {
      id: `${bp.id}-${marketId}-${servings}`,
      title: bp.title,
      mealType,
      prepMinutes: bp.prepMinutes,
      servings,
      caloriesPerServing: bp.caloriesPerServing,
      summary: bp.summary,
      tags: bp.tags,
      portionCostTry,
      totalPackageCostTry,
      matchedCount: ingredients.filter((i) => i.matched).length,
      unmatchedCount: unmatchedNames.length,
      unmatchedIngredients: unmatchedNames,
      ingredients,
      steps: bp.steps,
    };
  });

  return {
    recipes,
    isStale: anyStale,
    lastUpdatedAt: oldestOrLatestUpdate,
    matchedProductsCount: totalMatchedProductsCount,
    unmatchedIngredientsTotal: totalUnmatchedCount,
  };
}
