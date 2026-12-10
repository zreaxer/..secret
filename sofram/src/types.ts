export type MarketId =
  | 'bim'
  | 'a101'
  | 'sok'
  | 'migros'
  | 'carrefoursa'
  | 'tarim_kredi'
  | 'hakmar'
  | 'kim'
  | 'snowy';

export interface MarketChain {
  id: MarketId;
  name: string;
  shortName: string;
  apiMarketKey?: string;
  isLiveApi: boolean;
  coverageNote: string;
  catalogHint: string;
}

export interface CityOption {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export type MealType = 'kahvalti' | 'ogle' | 'aksam';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MarketFoodItem {
  id: string;
  productCode?: string;
  name: string;
  brandOrLabel: string;
  category: string;
  packageSize: string;
  priceTry: number;
  discountlessPrice?: number;
  discountRatio?: number;
  unitPriceText: string;
  availabilityNote: string;
  depotName?: string;
  depotId?: string;
  indexTime?: string;
  imageUrl?: string;
}

export interface MarketPricesResponse {
  market: string;
  category: string;
  fetchedAt: string;
  lastUpdatedAt: string;
  fromCache: boolean;
  isStale: boolean;
  staleWarning?: string;
  sourceType: 'live_api' | 'web_grounding';
  items: MarketFoodItem[];
  sources: GroundingSource[];
  note: string;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  matched: boolean;
  marketProductMatch: string | null;
  productCode: string | null;
  packageSize: string | null;
  packagePriceTry: number | null;
  discountlessPrice: number | null;
  usedCostTry: number | null;
  depotName: string | null;
  indexTime: string | null;
  priceNote: string;
  unmatchedReason?: string;
}

export interface GeneratedRecipe {
  id: string;
  title: string;
  mealType: MealType;
  prepMinutes: number;
  servings: number;
  caloriesPerServing: number;
  summary: string;
  tags: string[];
  portionCostTry: number;
  totalPackageCostTry: number;
  matchedCount: number;
  unmatchedCount: number;
  unmatchedIngredients: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface RecipesGenerateResponse {
  market: string;
  mealType: MealType;
  servings: number;
  fetchedAt: string;
  lastUpdatedAt: string;
  isStale: boolean;
  staleWarning?: string;
  generationMode: 'catalog_deterministic' | 'ai_recipe_deterministic_pricing';
  priceSourceNote: string;
  recipes: GeneratedRecipe[];
  sources: GroundingSource[];
}

export interface BasketItem {
  id: string;
  name: string;
  amount: string;
  recipeTitle?: string;
  selectedMarket: string;
  estimatedPriceTry: number;
  packageSize: string;
  checked: boolean;
  quantity: number;
}

export interface MarketBasketComparison {
  marketName: string;
  totalTry: number;
  shelfTotalTry?: number;
  matchedCount: number;
  missingNotes: string;
  itemPrices: {
    name: string;
    matchedProduct: string;
    brand?: string;
    packageSize?: string;
    shelfPriceTry?: number;
    priceTry: number;
    unitPriceTry?: number;
    unitPriceLabel?: string;
    weightNormalized?: boolean;
    matchNote?: string;
  }[];
}

export interface BasketCompareResponse {
  fetchedAt: string;
  lastUpdatedAt: string;
  isStale: boolean;
  staleWarning?: string;
  cheapestMarket: string;
  comparisons: MarketBasketComparison[];
  sources: GroundingSource[];
}
