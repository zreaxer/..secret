import type { DepotInfo, MarketFiyatiProduct } from './marketDataService';
import {
  extractProductCode,
  inferPackageSize,
  pickBestDepotForMarket,
} from './marketDataService';

export type UnitFamily = 'mass_g' | 'vol_ml' | 'count' | 'unknown';

export interface ParsedQuantity {
  value: number;
  family: UnitFamily;
}

export interface UnitPriceInfo {
  unitPriceTry: number;
  unitLabel: '₺/kg' | '₺/L' | '₺/Adet' | '₺/Paket';
  formatted: string;
}

// Standard Turkish culinary average weights for fresh produce when recipes specify "adet"
// and supermarkets sell by kg/g.
export const PRODUCE_PIECE_WEIGHT_G: Array<{ match: RegExp; gramsPerPiece: number; label: string }> = [
  { match: /\bdomates\b/i, gramsPerPiece: 130, label: 'orta boy domates' },
  { match: /\b(yeşil biber|sivri biber|çarliston biber|köy biberi|biber)\b/i, gramsPerPiece: 35, label: 'biber' },
  { match: /\b(kuru soğan|soğan)\b/i, gramsPerPiece: 110, label: 'orta boy soğan' },
  { match: /\bpatates\b/i, gramsPerPiece: 170, label: 'orta boy patates' },
  { match: /\bsalatalık\b/i, gramsPerPiece: 120, label: 'salatalık' },
  { match: /\bhavuç\b/i, gramsPerPiece: 90, label: 'havuç' },
  { match: /\blimon\b/i, gramsPerPiece: 90, label: 'limon' },
];

export function getProducePieceWeightG(nameOrQuery: string): number | null {
  const lower = nameOrQuery.toLocaleLowerCase('tr-TR');
  if (lower.includes('salça') || lower.includes('sos') || lower.includes('toz') || lower.includes('pul')) {
    return null;
  }
  for (const rule of PRODUCE_PIECE_WEIGHT_G) {
    if (rule.match.test(lower)) {
      return rule.gramsPerPiece;
    }
  }
  return null;
}

export function normalizeTr(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractUnitFromText(
  text: string,
  preferredFamily?: 'mass_g' | 'vol_ml' | 'count',
): ParsedQuantity {
  const lower = normalizeTr(text).replace(/,/g, '.');

  // Support multi-pack forms like "6x180 ml" or "4 x 250 g"
  const multiMatch = lower.match(
    /(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|gr|g|ml|lt|l|adet)\b/,
  );
  if (multiMatch) {
    const count = parseFloat(multiMatch[1]);
    const each = parseFloat(multiMatch[2]);
    const unit = multiMatch[3];
    const total = count * each;
    if (unit === 'kg') return { value: total * 1000, family: 'mass_g' };
    if (unit === 'gr' || unit === 'g') return { value: total, family: 'mass_g' };
    if (unit === 'lt' || unit === 'l') return { value: total * 1000, family: 'vol_ml' };
    if (unit === 'ml') return { value: total, family: 'vol_ml' };
    if (unit === 'adet') return { value: total, family: 'count' };
  }

  const kgMatch = lower.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  const gMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:gr|g)\b/);
  const lMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lt|l)\b/);
  const mlMatch = lower.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  const countMatch = lower.match(/(\d+)\s*(?:adet|'li|'lı|'lu|'lü|li|lı|lu|lü)\b/);

  if (preferredFamily === 'count' && countMatch) {
    return { value: parseFloat(countMatch[1]), family: 'count' };
  }
  if (preferredFamily === 'mass_g') {
    if (kgMatch) return { value: parseFloat(kgMatch[1]) * 1000, family: 'mass_g' };
    if (gMatch) return { value: parseFloat(gMatch[1]), family: 'mass_g' };
  }
  if (preferredFamily === 'vol_ml') {
    if (lMatch) return { value: parseFloat(lMatch[1]) * 1000, family: 'vol_ml' };
    if (mlMatch) return { value: parseFloat(mlMatch[1]), family: 'vol_ml' };
  }

  if (kgMatch) return { value: parseFloat(kgMatch[1]) * 1000, family: 'mass_g' };
  if (gMatch) return { value: parseFloat(gMatch[1]), family: 'mass_g' };
  if (lMatch) return { value: parseFloat(lMatch[1]) * 1000, family: 'vol_ml' };
  if (mlMatch) return { value: parseFloat(mlMatch[1]), family: 'vol_ml' };
  if (countMatch) return { value: parseFloat(countMatch[1]), family: 'count' };

  return { value: 1, family: 'unknown' };
}

export function parsePackageQuantity(
  packageSize: string,
  title: string,
  preferredFamily?: 'mass_g' | 'vol_ml' | 'count',
): ParsedQuantity {
  const fromPkg = extractUnitFromText(packageSize, preferredFamily);
  if (fromPkg.family !== 'unknown') {
    return fromPkg;
  }
  return extractUnitFromText(title, preferredFamily);
}

export function calculateUnitPrice(
  shelfPriceTry: number,
  parsedQty: ParsedQuantity,
): UnitPriceInfo {
  if (parsedQty.family === 'mass_g' && parsedQty.value > 0) {
    const unitPriceTry = Number(((shelfPriceTry / parsedQty.value) * 1000).toFixed(2));
    return {
      unitPriceTry,
      unitLabel: '₺/kg',
      formatted: `${unitPriceTry.toFixed(2).replace('.', ',')} ₺/kg`,
    };
  }
  if (parsedQty.family === 'vol_ml' && parsedQty.value > 0) {
    const unitPriceTry = Number(((shelfPriceTry / parsedQty.value) * 1000).toFixed(2));
    return {
      unitPriceTry,
      unitLabel: '₺/L',
      formatted: `${unitPriceTry.toFixed(2).replace('.', ',')} ₺/L`,
    };
  }
  if (parsedQty.family === 'count' && parsedQty.value > 0) {
    const unitPriceTry = Number((shelfPriceTry / parsedQty.value).toFixed(2));
    return {
      unitPriceTry,
      unitLabel: '₺/Adet',
      formatted: `${unitPriceTry.toFixed(2).replace('.', ',')} ₺/Adet`,
    };
  }
  const unitPriceTry = Number(shelfPriceTry.toFixed(2));
  return {
    unitPriceTry,
    unitLabel: '₺/Paket',
    formatted: `${unitPriceTry.toFixed(2).replace('.', ',')} ₺/Paket`,
  };
}

/**
 * Expands generic ingredient search terms into marketfiyati.org.tr queries that actually return
 * the intended staple/produce item instead of processed sauces or snacks.
 */
export function expandIngredientSearchKeywords(
  ingredientName: string,
  rawKeywords: string[],
): string[] {
  const combined = normalizeTr(`${ingredientName} ${rawKeywords.join(' ')}`);
  const out: string[] = [];
  const pushUnique = (kw: string) => {
    const clean = kw.trim();
    if (clean && !out.includes(clean)) out.push(clean);
  };

  if (
    combined.includes('domates') &&
    !combined.includes('salça') &&
    !combined.includes('sos') &&
    !combined.includes('kurutul')
  ) {
    for (const kw of ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates']) {
      pushUnique(kw);
    }
  }

  if (
    (combined.includes('biber') || combined.includes('yeşil biber')) &&
    !combined.includes('salça') &&
    !combined.includes('turşu') &&
    !combined.includes('zeytin') &&
    !combined.includes('pul') &&
    !combined.includes('kara') &&
    !combined.includes('toz') &&
    !combined.includes('sos')
  ) {
    for (const kw of ['sivri biber', 'çarliston biber', 'yeşil biber', 'köy biberi']) {
      pushUnique(kw);
    }
  }

  if (
    combined.includes('soğan') &&
    !combined.includes('arpacık') &&
    !combined.includes('taze soğan') &&
    !combined.includes('yeşil soğan') &&
    !combined.includes('toz')
  ) {
    for (const kw of ['soğan 1 kg', 'kuru soğan', 'soğan']) {
      pushUnique(kw);
    }
  }

  if (
    /\bpatates\b/.test(combined) &&
    !combined.includes('cips') &&
    !combined.includes('nişasta')
  ) {
    for (const kw of ['patates 1 kg', 'patates']) {
      pushUnique(kw);
    }
  }

  if (
    (/\byağ\b/.test(combined) || combined.includes('sıvı yağ') || combined.includes('ayçiçek')) &&
    !combined.includes('tereyağ') &&
    !combined.includes('zeytinyağ') &&
    !combined.includes('balık')
  ) {
    pushUnique('ayçiçek yağı');
  }

  if (combined.includes('tereyağ') && !combined.includes('bisküvi')) {
    for (const kw of ['tereyağı', 'tereyağ', 'sütaş tereyağı']) {
      pushUnique(kw);
    }
  }

  if (
    /\bsüt\b/.test(combined) &&
    !combined.includes('çilek') &&
    !combined.includes('muz') &&
    !combined.includes('kakao') &&
    !combined.includes('çikolata') &&
    !combined.includes('mısır')
  ) {
    pushUnique('süt 1 lt');
  }

  for (const kw of rawKeywords) {
    pushUnique(kw);
  }
  return out;
}

const PROCESSED_OR_DERIVATIVE_EXCLUSIONS: Array<{
  triggerInProduct: RegExp;
  allowOnlyIfQueryHas: RegExp;
}> = [
  { triggerInProduct: /\b(yağ çözücü|deterjan|sprey|temizleyici|temizlik|yumuşatıcı|çamaşır|bulaşık|sabun|şampuan)\b/i, allowOnlyIfQueryHas: /\b(deterjan|temizlik|sabun|şampuan)\b/i },
  { triggerInProduct: /\bsalça(sı)?\b/i, allowOnlyIfQueryHas: /\bsalça/i },
  { triggerInProduct: /\bzeytin(i|li)?\b/i, allowOnlyIfQueryHas: /\bzeytin/i },
  { triggerInProduct: /\bturşu(su)?\b/i, allowOnlyIfQueryHas: /\bturşu/i },
  { triggerInProduct: /\b(sosu|soslu|ketçap|mayonez)\b/i, allowOnlyIfQueryHas: /\b(sos|ketçap|mayonez)\b/i },
  { triggerInProduct: /\bcips(i)?\b/i, allowOnlyIfQueryHas: /\bcips/i },
  { triggerInProduct: /\bbıldırcın\b/i, allowOnlyIfQueryHas: /\bbıldırcın/i },
  { triggerInProduct: /\b(kinder|sürpriz|oyuncak|çikolatalı yumurta)\b/i, allowOnlyIfQueryHas: /\b(kinder|sürpriz|oyuncak)\b/i },
  { triggerInProduct: /\b(çilekli|muzlu|kakaolu|çikolatalı|vanilyalı|ballı|aromalı|barista)\b/i, allowOnlyIfQueryHas: /\b(çilek|muz|kakao|çikolata|vanilya|bal|aroma|barista)\b/i },
  { triggerInProduct: /\b(süt tozu|süt reçeli|sütlü tatlı)\b/i, allowOnlyIfQueryHas: /\b(toz|reçel|tatlı)\b/i },
  { triggerInProduct: /\b(badem sütü|soya sütü|yulaf sütü|hindistan cevizi sütü)\b/i, allowOnlyIfQueryHas: /\b(badem|soya|yulaf|hindistan)\b/i },
  { triggerInProduct: /\b(kurutulmuş|toz|baharat|bulyon|çorba|püre|konserve)\b/i, allowOnlyIfQueryHas: /\b(kurutulmuş|toz|baharat|bulyon|çorba|püre|konserve)\b/i },
  { triggerInProduct: /\b(bisküvi|kurabiye|kraker|kek|gofret)\b/i, allowOnlyIfQueryHas: /\b(bisküvi|kurabiye|kraker|kek|gofret)\b/i },
  { triggerInProduct: /\b(közlenmiş|köz)\b/i, allowOnlyIfQueryHas: /\b(köz|közlenmiş)\b/i },
];

export function isProductExcludedForQuery(
  product: MarketFiyatiProduct,
  queryText: string,
): boolean {
  const q = normalizeTr(queryText);
  const titleAndCat = normalizeTr(
    `${product.title} ${product.main_category || ''} ${product.menu_category || ''}`,
  );

  for (const rule of PROCESSED_OR_DERIVATIVE_EXCLUSIONS) {
    if (rule.triggerInProduct.test(titleAndCat) && !rule.allowOnlyIfQueryHas.test(q)) {
      return true;
    }
  }

  // Exclude "süt mısır" or "sütlü çikolata" when querying plain "süt"
  if (/\bsüt\b/.test(q) && !q.includes('mısır') && titleAndCat.includes('mısır')) {
    return true;
  }

  // Exclude "margarin" when querying "tereyağı" (check title only, since main_category is "Tereyağı ve Margarin")
  const titleOnly = normalizeTr(product.title);
  if (q.includes('tereyağ') && !q.includes('margarin') && titleOnly.includes('margarin')) {
    return true;
  }

  // Exclude "balık yağı" / "bebek yağı" when querying cooking oil
  if (
    (q.includes('yağ') || q.includes('ayçiçek')) &&
    (titleAndCat.includes('bebek') || titleAndCat.includes('saç') || titleAndCat.includes('vücut'))
  ) {
    return true;
  }

  return false;
}

const KNOWN_VARIANT_TOKENS = [
  'tam yağlı',
  'yarım yağlı',
  'az yağlı',
  'yağsız',
  'laktozsuz',
  'organik',
  'gezen tavuk',
  'süzme',
  'klasik',
  'tuzsuz',
  'tuzlu',
  'salkım',
  'kokteyl',
  'pembe',
  'sivri',
  'çarliston',
  'kapya',
  'arpacık',
  'taze',
  'kuru',
  'sızma',
  'riviera',
  'light',
];

export function scoreProductForQuery(params: {
  product: MarketFiyatiProduct;
  depot: DepotInfo;
  queryText: string;
  targetQuantity?: ParsedQuantity | null;
  preferredUnitFamily?: UnitFamily;
}): number | null {
  const { product, depot, queryText, targetQuantity, preferredUnitFamily } = params;
  if (isProductExcludedForQuery(product, queryText)) {
    return null;
  }

  const qNorm = normalizeTr(queryText);
  const titleNorm = normalizeTr(product.title);
  const brandNorm = normalizeTr(product.brand || '');
  const catNorm = normalizeTr(`${product.main_category || ''} ${product.menu_category || ''}`);

  let score = 0;

  // Token overlap with query words (excluding pure numbers/units)
  const qTokens = qNorm
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|l|adet)\b/g, ' ')
    .split(/[\s,./+-]+/)
    .filter((t) => t.length >= 2);

  let matchedTokenCount = 0;
  for (const tok of qTokens) {
    if (titleNorm.includes(tok) || brandNorm.includes(tok)) {
      matchedTokenCount++;
      score += 20;
    }
  }

  if (qTokens.length > 0 && matchedTokenCount === 0) {
    return null;
  }

  // Exact brand match bonus if query mentions a brand
  if (brandNorm && brandNorm !== 'markasız' && qNorm.includes(brandNorm)) {
    score += 45;
  }

  // Variant fidelity (e.g. organik, laktozsuz, süzme, tam yağlı)
  for (const variant of KNOWN_VARIANT_TOKENS) {
    const qHas = qNorm.includes(variant);
    const pHas = titleNorm.includes(variant);
    if (qHas && pHas) {
      score += 35;
    } else if (!qHas && pHas && (variant === 'arpacık' || variant === 'taze' || variant === 'laktozsuz')) {
      // Mild penalty when user asked for plain "soğan" or "süt" and candidate is specialty/arpacık
      score -= 22;
    }
  }

  // Category alignment for fresh produce
  const isProduceQuery =
    /\b(domates|biber|soğan|patates|salatalık|muz|limon|havuç)\b/.test(qNorm) &&
    !qNorm.includes('salça');
  if (isProduceQuery) {
    if (catNorm.includes('sebze') || catNorm.includes('meyve')) {
      score += 40;
    } else {
      score -= 40;
    }
  }

  // Egg query should align with Yumurta category
  if (qNorm.includes('yumurta')) {
    if (catNorm.includes('yumurta')) {
      score += 35;
    } else {
      score -= 35;
    }
  }

  // Milk query should align with Süt category
  if (/\bsüt\b/.test(qNorm)) {
    if (catNorm.includes('süt')) {
      score += 30;
    } else {
      score -= 25;
    }
  }

  // Package unit family & weight closeness
  const pkgSizeStr = inferPackageSize(product);
  const pkgQty = parsePackageQuantity(
    pkgSizeStr,
    product.title,
    preferredUnitFamily && preferredUnitFamily !== 'unknown'
      ? preferredUnitFamily
      : targetQuantity && targetQuantity.family !== 'unknown'
        ? targetQuantity.family
        : undefined,
  );

  if (targetQuantity && targetQuantity.family !== 'unknown') {
    if (pkgQty.family === targetQuantity.family && pkgQty.value > 0) {
      score += 25;
      const ratio =
        Math.max(pkgQty.value, targetQuantity.value) /
        Math.min(pkgQty.value, targetQuantity.value);
      if (ratio <= 1.05) {
        score += 30; // exact or near-exact weight match
      } else if (ratio <= 1.6) {
        score += 18;
      } else if (ratio <= 2.2) {
        score += 8;
      } else if (ratio >= 4) {
        score -= 18; // e.g., 200 ml vs 1 L (5x mismatch)
      }
    } else if (pkgQty.family !== 'unknown') {
      score -= 15;
    }
  } else if (preferredUnitFamily && preferredUnitFamily !== 'unknown') {
    if (pkgQty.family === preferredUnitFamily) {
      score += 15;
    }
  }

  // Tie-break gently toward lower unit price within the same relevance tier
  const unitInfo = calculateUnitPrice(depot.price ?? 0, pkgQty);
  return score - Math.min(10, unitInfo.unitPriceTry / 500);
}

export interface ScoredMarketMatch {
  product: MarketFiyatiProduct;
  depot: DepotInfo;
  productCode: string;
  packageSize: string;
  parsedQuantity: ParsedQuantity;
  unitPrice: UnitPriceInfo;
  score: number;
}

export function pickBestProductForMarket(params: {
  products: MarketFiyatiProduct[];
  marketApiKey: string;
  queryText: string;
  targetQuantity?: ParsedQuantity | null;
  preferredUnitFamily?: UnitFamily;
}): ScoredMarketMatch | null {
  const { products, marketApiKey, queryText, targetQuantity, preferredUnitFamily } = params;
  const candidates: ScoredMarketMatch[] = [];

  for (const prod of products) {
    const depot = pickBestDepotForMarket(prod.productDepotInfoList, marketApiKey);
    if (!depot || typeof depot.price !== 'number' || depot.price <= 0) continue;

    const score = scoreProductForQuery({
      product: prod,
      depot,
      queryText,
      targetQuantity,
      preferredUnitFamily,
    });
    if (score === null) continue;

    const packageSize = inferPackageSize(prod);
    const prefFam =
      preferredUnitFamily && preferredUnitFamily !== 'unknown'
        ? preferredUnitFamily
        : targetQuantity && targetQuantity.family !== 'unknown'
          ? targetQuantity.family
          : undefined;
    const parsedQuantity = parsePackageQuantity(packageSize, prod.title, prefFam);
    const unitPrice = calculateUnitPrice(depot.price, parsedQuantity);

    candidates.push({
      product: prod,
      depot,
      productCode: extractProductCode(prod),
      packageSize,
      parsedQuantity,
      unitPrice,
      score,
    });
  }

  if (candidates.length === 0) return null;

  // Pick the highest relevance score; if scores are within 12 points (equivalent match),
  // prefer the lower unit price so the customer gets the best value for the exact same product type.
  candidates.sort((a, b) => b.score - a.score);
  const topScore = candidates[0].score;
  const topTier = candidates.filter((c) => topScore - c.score <= 12);
  topTier.sort((a, b) => a.unitPrice.unitPriceTry - b.unitPrice.unitPriceTry);
  return topTier[0];
}
