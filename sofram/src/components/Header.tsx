import { LogOut, ShoppingBag } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  basketCount: number;
  onOpenBasket: () => void;
  userDisplayName: string;
  onSignOut: () => void;
}

export function Header({
  basketCount,
  onOpenBasket,
  userDisplayName,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#122017]/8 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 sm:gap-8 px-4 py-3 sm:px-6">
        <a
          href="#top"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E8E3E]"
        >
          <BrandLogo variant="compact" showTagline={false} />
        </a>

        <nav
          aria-label="Ana menü"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4E5D53]"
        >
          <a
            href="#market-fiyatlari"
            className="hover:text-[#1E8E3E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Market Fiyatları
          </a>
          <a
            href="#tarif-olustur"
            className="hover:text-[#1E8E3E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Haftalık Tarif
          </a>
          <a
            href="#sepet-karsilastir"
            className="hover:text-[#1E8E3E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Sepet Karşılaştır
          </a>
          <a
            href="#nasil-calisir"
            className="hover:text-[#1E8E3E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Nasıl Çalışır
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBasket}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1E8E3E] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#167430] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E8E3E]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Alışveriş Listem</span>
            <span className="tabular-nums font-mono text-xs opacity-95">({basketCount})</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={`${userDisplayName} hesabından çıkış yap`}
            aria-label="Çıkış Yap"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#122017]/15 bg-white px-3 py-2 text-xs font-semibold text-[#122017] hover:bg-[#F5FBF6] hover:border-red-300 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Çıkış Yap</span>
          </button>
        </div>
      </div>
    </header>
  );
}
