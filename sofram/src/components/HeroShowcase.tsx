import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Scale,
  ShieldCheck,
  ShoppingBasket,
  Store,
} from 'lucide-react';
import { CITIES, HERO_IMAGE, MARKET_CHAINS } from '../constants';
import { MarketId } from '../types';
import { BrandLogo } from './BrandLogo';

interface HeroShowcaseProps {
  selectedMarketId: MarketId;
  onSelectMarket: (id: MarketId) => void;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  userDisplayName: string;
  userEmail: string;
}

const HERO_BENEFITS = [
  '7 Büyük Marketin Canlı Fiyatları',
  'Akıllı Sepet ve Karşılaştırma',
  'Gerçek Tarif Maliyetleri',
  'Güncel Fiyat Analizi',
];

export function HeroShowcase({
  selectedMarketId,
  onSelectMarket,
  selectedCityId,
  onSelectCity,
  userDisplayName,
  userEmail,
}: HeroShowcaseProps) {
  const selectedMarket =
    MARKET_CHAINS.find((m) => m.id === selectedMarketId) || MARKET_CHAINS[0];
  const selectedCity =
    CITIES.find((c) => c.id === selectedCityId) || CITIES[0];

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-12">
      <div className="overflow-hidden rounded-3xl border border-[#122017]/10 bg-white shadow-[0_20px_50px_rgba(16,42,24,0.08)]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left Visual Grocery Panel */}
          <div className="relative order-2 md:order-1 md:col-span-6 flex flex-col justify-between overflow-hidden bg-[#102418] p-6 sm:p-8 lg:p-10 text-white min-h-[360px] md:min-h-[480px]">
            <img
              src={HERO_IMAGE}
              alt="Taze sebze ve mutfak alışverişi"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#0B1C11]/90 via-[#102618]/80 to-[#0B1910]/90"
            />

            <div className="relative z-10 flex flex-col justify-between h-full gap-7">
              <div>
                <BrandLogo variant="dark" showTagline />

                <h1 className="mt-7 font-display text-[clamp(1.85rem,3.3vw,2.65rem)] font-bold leading-[1.12] tracking-tight text-white">
                  Tüm Marketlerin Fiyatlarını Karşılaştırın,{' '}
                  <span className="text-[#7BE028]">Daha Az Ödeyin!</span>
                </h1>

                <ul className="mt-6 space-y-3">
                  {HERO_BENEFITS.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-center gap-2.5 text-sm sm:text-[15px] font-medium text-white/95"
                    >
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-[#7BE028]"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-white/15 bg-[#112418]/85 px-4 py-3.5 backdrop-blur-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-semibold text-white">
                    En Uygun Fiyat Her Zaman Sizinle!
                  </p>
                  <p className="mt-0.5 text-xs text-white/75">
                    Aktif seçim:{' '}
                    <strong className="text-[#7BE028]">
                      {selectedMarket.name}
                    </strong>{' '}
                    · {selectedCity.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => scrollToSection('market-fiyatlari')}
                  className="rounded-lg bg-white/12 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Fiyatlara Git
                </button>
              </div>
            </div>
          </div>

          {/* Right Authenticated Preferences Card */}
          <div className="order-1 md:order-2 md:col-span-6 flex items-center justify-center bg-gradient-to-b from-[#F5FBF6] to-[#EDF7EF] p-4 sm:p-7 lg:p-9">
            <div className="w-full max-w-[440px] rounded-2xl border border-[#122017]/8 bg-white p-6 sm:p-8 shadow-[0_14px_34px_rgba(16,42,24,0.07)]">
              <div className="flex justify-center">
                <BrandLogo variant="light" showTagline />
              </div>

              <div className="mt-5 text-center">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#122017]">
                  Hoş Geldin, {userDisplayName}
                </h2>
                <p className="mt-1 text-xs text-[#4E5D53] truncate">{userEmail}</p>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#4E5D53]">
                  Şehir ve market tercihinizi seçerek canlı raf fiyatlı haftalık yemek planınıza başlayın.
                </p>
              </div>

              <div className="mt-6 space-y-3.5">
                <div>
                  <label htmlFor="hero-city-select" className="sr-only">
                    Şehir Seçimi
                  </label>
                  <div className="relative flex items-center rounded-xl border border-[#122017]/15 bg-white px-3.5 focus-within:border-[#1E8E3E]">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[#4E5D53]"
                      aria-hidden="true"
                    />
                    <select
                      id="hero-city-select"
                      value={selectedCityId}
                      onChange={(e) => onSelectCity(e.target.value)}
                      className="h-12 w-full bg-transparent pl-2.5 text-sm font-medium text-[#122017] focus:outline-none cursor-pointer"
                    >
                      {CITIES.map((city) => (
                        <option key={city.id} value={city.id}>
                          Şehir: {city.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="hero-market-select" className="sr-only">
                    Market Zinciri Seçimi
                  </label>
                  <div className="relative flex items-center rounded-xl border border-[#122017]/15 bg-white px-3.5 focus-within:border-[#1E8E3E]">
                    <Store
                      className="h-4 w-4 shrink-0 text-[#4E5D53]"
                      aria-hidden="true"
                    />
                    <select
                      id="hero-market-select"
                      value={selectedMarketId}
                      onChange={(e) => onSelectMarket(e.target.value as MarketId)}
                      className="h-12 w-full bg-transparent pl-2.5 text-sm font-medium text-[#122017] focus:outline-none cursor-pointer"
                    >
                      {MARKET_CHAINS.map((chain) => (
                        <option key={chain.id} value={chain.id}>
                          Market: {chain.name}
                          {chain.isLiveApi ? ' (Canlı API)' : ' (Web)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('tarif-olustur')}
                  className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E8E3E] px-5 text-sm font-semibold text-white hover:bg-[#167430] transition-colors cursor-pointer shadow-sm"
                >
                  <span>Bu Hafta Ne Yesem? Planla</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToSection('market-fiyatlari')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#122017]/15 bg-white px-3 py-2 text-xs font-semibold text-[#122017] hover:bg-[#F5FBF6] hover:border-[#1E8E3E]/40 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingBasket className="h-3.5 w-3.5 text-[#1E8E3E]" aria-hidden="true" />
                    <span>Canlı Fiyatlar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('sepet-karsilastir')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#122017]/15 bg-white px-3 py-2 text-xs font-semibold text-[#122017] hover:bg-[#F5FBF6] hover:border-[#1E8E3E]/40 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Scale className="h-3.5 w-3.5 text-[#1E8E3E]" aria-hidden="true" />
                    <span>Sepet Kıyasla</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Mint Trust Bar */}
        <div className="border-t border-[#1E8E3E]/12 bg-[#EAF6ED] px-5 py-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium text-[#2A4232]">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1E8E3E]" aria-hidden="true" />
              <span>Güvenli ve Hızlı</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-[#1E8E3E]" aria-hidden="true" />
              <span>Gerçek Zamanlı Fiyatlar</span>
            </div>
            <div className="flex items-center justify-center sm:justify-end gap-2">
              <Store className="h-4 w-4 shrink-0 text-[#1E8E3E]" aria-hidden="true" />
              <span>Türkiye&apos;nin Tüm Marketleri</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
