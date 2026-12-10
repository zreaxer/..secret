import { Check, Minus, Plus, Scale, Trash2, X } from 'lucide-react';
import { BasketItem } from '../types';
import { formatTry } from '../constants';

interface BasketDrawerProps {
  open: boolean;
  items: BasketItem[];
  onClose: () => void;
  onToggleChecked: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onCompareBasket: () => void;
}

export function BasketDrawer({
  open,
  items,
  onClose,
  onToggleChecked,
  onUpdateQuantity,
  onRemoveItem,
  onClearAll,
  onCompareBasket,
}: BasketDrawerProps) {
  if (!open) return null;

  const totalEstimate = items.reduce(
    (sum, item) => sum + item.estimatedPriceTry * item.quantity,
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Alışveriş Listem"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F5FBF6] shadow-2xl border-l border-[#122017]/10">
        <div className="flex items-center justify-between border-b border-[#122017]/10 px-5 py-4 bg-white">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#122017]">
              Alışveriş Listem
            </h2>
            <p className="text-xs text-[#4E5D53]">
              {items.length} kalem ürün · Tahmini tutar{' '}
              <span className="font-mono tabular-nums font-medium text-[#122017]">
                {formatTry(totalEstimate)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Listeyi kapat"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#4E5D53] hover:bg-[#EAF4EC] hover:text-[#122017] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-sm font-medium text-[#122017]">
                Alışveriş listeniz şu an boş
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#4E5D53]">
                Market fiyatlarından tek tek ürün ekleyebilir veya oluşturduğunuz tariflerin tüm malzemelerini tek tıkla listeye aktarabilirsiniz.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#122017]/8">
              {items.map((item) => (
                <li key={item.id} className="py-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleChecked(item.id)}
                    aria-label={item.checked ? 'Alınmadı olarak işaretle' : 'Alındı olarak işaretle'}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      item.checked
                        ? 'border-[#1E8E3E] bg-[#1E8E3E] text-white'
                        : 'border-[#122017]/25 bg-white hover:border-[#1E8E3E]'
                    }`}
                  >
                    {item.checked && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        item.checked ? 'line-through text-[#4E5D53]' : 'text-[#122017]'
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4E5D53]">
                      {item.selectedMarket} · {item.packageSize}
                      {item.recipeTitle ? ` · ${item.recipeTitle}` : ''}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-[#122017]/12 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label="Adet azalt"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#4E5D53] hover:text-[#122017] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-medium tabular-nums text-[#122017]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label="Adet artır"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#4E5D53] hover:text-[#122017] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#122017]">
                          {formatTry(item.estimatedPriceTry * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label="Ürünü listeden çıkar"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4E5D53] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#122017]/10 bg-white px-5 py-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#4E5D53]">Tahmini Paket Toplamı</span>
              <span className="font-mono text-base font-bold tabular-nums text-[#122017]">
                {formatTry(totalEstimate)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onCompareBasket}
                className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1E8E3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#167430] transition-colors cursor-pointer"
              >
                <Scale className="h-4 w-4 shrink-0" />
                <span>Marketlerde Karşılaştır</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#122017]/15 bg-white px-3.5 py-2.5 text-xs font-medium text-[#4E5D53] hover:text-[#122017] hover:bg-[#EAF4EC] transition-colors cursor-pointer"
              >
                Temizle
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
