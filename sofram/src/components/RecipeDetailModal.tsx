import { AlertTriangle, Check, Clock, Plus, ShoppingBag, Users, X } from 'lucide-react';
import { GeneratedRecipe, RecipeIngredient } from '../types';
import { formatTry } from '../constants';

interface RecipeDetailModalProps {
  recipe: GeneratedRecipe | null;
  marketName: string;
  mealImage: string;
  onClose: () => void;
  onAddAllIngredients: (recipe: GeneratedRecipe) => void;
  onAddSingleIngredient: (ing: RecipeIngredient, recipeTitle: string) => void;
  addedRecipeIds: Set<string>;
}

export function RecipeDetailModal({
  recipe,
  marketName,
  mealImage,
  onClose,
  onAddAllIngredients,
  onAddSingleIngredient,
  addedRecipeIds,
}: RecipeDetailModalProps) {
  if (!recipe) return null;

  const isAdded = addedRecipeIds.has(recipe.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-6 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl sm:rounded-xl bg-[#F5FBF6] shadow-2xl border border-[#122017]/10">
        <div className="flex items-center justify-between border-b border-[#122017]/10 bg-white px-5 py-4">
          <div className="min-w-0 pr-4">
            <p className="text-xs text-[#4E5D53]">
              {marketName} Gerçek Fiyatlarıyla · {recipe.prepMinutes} dk · {recipe.servings} Kişilik
            </p>
            <h2 className="font-display text-xl font-semibold text-[#122017] truncate">
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tarifi kapat"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#4E5D53] hover:bg-[#EAF4EC] hover:text-[#122017] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className="md:col-span-5 overflow-hidden rounded-lg bg-[#EAF4EC] border border-[#141414]/8">
              <img
                src={mealImage}
                alt={recipe.title}
                referrerPolicy="no-referrer"
                className="h-48 md:h-full w-full object-cover"
              />
            </div>

            <div className="md:col-span-7 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-sm leading-relaxed text-[#4E5D53]">
                  {recipe.summary}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4E5D53]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {recipe.prepMinutes} dakika
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {recipe.servings} porsiyon
                  </span>
                  <span className="tabular-nums">
                    ~{recipe.caloriesPerServing} kcal / porsiyon
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#122017]/10 pt-4">
                <div>
                  <p className="text-xs text-[#4E5D53]">Eşleşen Tarif Maliyeti</p>
                  <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#1E8E3E]">
                    {formatTry(recipe.portionCostTry)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#4E5D53]">{marketName} Paket Toplamı</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#122017]">
                    {formatTry(recipe.totalPackageCostTry)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {recipe.unmatchedCount > 0 && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold">
                  {recipe.unmatchedCount} malzeme {marketName} canlı verisinde bulunamadı:{' '}
                </span>
                <span>{recipe.unmatchedIngredients.join(', ')}. </span>
                <span>Bu ürünler için tahmini fiyat üretilmedi ve toplam maliyete eklenmedi.</span>
              </div>
            </div>
          )}

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="text-base font-semibold text-[#122017]">
                Malzeme Listesi ve {marketName} Raf Fiyatları ({recipe.matchedCount}/{recipe.ingredients.length} Eşleşme)
              </h3>
              <button
                type="button"
                disabled={recipe.matchedCount === 0}
                onClick={() => onAddAllIngredients(recipe)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  isAdded
                    ? 'bg-[#1E8E3E]/12 text-[#167430]'
                    : 'bg-[#1E8E3E] text-white hover:bg-[#167430]'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Eşleşenler Eklendi</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>Eşleşenleri Sepete Ekle</span>
                  </>
                )}
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#122017]/10 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#122017]/8 bg-[#EAF4EC]/70 text-xs text-[#4E5D53]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Malzeme & Miktar</th>
                      <th className="px-4 py-2.5 font-medium">{marketName} Ürün Karşılığı</th>
                      <th className="px-4 py-2.5 font-medium text-right">Paket Fiyatı</th>
                      <th className="px-4 py-2.5 font-medium text-right">Tarif Payı</th>
                      <th className="px-3 py-2.5 text-right font-medium">Ekle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#122017]/8">
                    {recipe.ingredients.map((ing, idx) => (
                      <tr key={`${ing.name}-${idx}`} className="hover:bg-[#F5FBF6]">
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#122017]">{ing.name}</div>
                          <div className="text-xs text-[#4E5D53]">{ing.amount}</div>
                        </td>
                        <td className="px-4 py-3">
                          {ing.matched ? (
                            <>
                              <div className="text-[#122017]">{ing.marketProductMatch}</div>
                              <div className="text-xs text-[#4E5D53]">
                                {ing.packageSize}
                                {ing.productCode ? ` · Kod: ${ing.productCode}` : ''}
                                {ing.depotName ? ` · ${ing.depotName}` : ''}
                                {ing.priceNote ? ` · ${ing.priceNote}` : ''}
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-amber-800">
                              {ing.unmatchedReason || `${marketName} verisinde bulunamadı`}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#4E5D53]">
                          {ing.matched && ing.packagePriceTry !== null ? (
                            <div>
                              <span>{formatTry(ing.packagePriceTry)}</span>
                              {ing.discountlessPrice && ing.discountlessPrice > ing.packagePriceTry && (
                                <div className="text-[11px] line-through">
                                  {formatTry(ing.discountlessPrice)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#4E5D53]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#122017]">
                          {ing.matched && ing.usedCostTry !== null ? (
                            formatTry(ing.usedCostTry)
                          ) : (
                            <span className="text-xs font-normal text-amber-800">Eşleşmedi</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            disabled={!ing.matched}
                            onClick={() => onAddSingleIngredient(ing, recipe.title)}
                            aria-label={`${ing.name} sepete ekle`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#122017]/15 bg-white text-[#122017] hover:border-[#1E8E3E] hover:text-[#1E8E3E] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#122017] mb-3">
              Adım Adım Yapılışı
            </h3>
            <ol className="space-y-2.5">
              {recipe.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex gap-3.5 rounded-lg border border-[#122017]/8 bg-white p-3.5 text-sm leading-relaxed text-[#122017]"
                >
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1E8E3E] pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
