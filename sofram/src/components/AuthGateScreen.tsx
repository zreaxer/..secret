import { useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChefHat,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Tag,
  TrendingUp,
  User,
} from 'lucide-react';
import { HERO_IMAGE } from '../constants';
import { auth, googleProvider } from '../firebase';
import { BrandLogo } from './BrandLogo';

const LEFT_BENEFITS = [
  {
    icon: Tag,
    line1: '7 Büyük Marketin',
    line2: 'Canlı Fiyatları',
  },
  {
    icon: TrendingUp,
    line1: 'Akıllı Sepet',
    line2: 'Karşılaştırması',
  },
  {
    icon: ChefHat,
    line1: 'Gerçek Tarif Maliyetleri',
  },
  {
    icon: Bell,
    line1: 'Fiyat Değişikliklerinden',
    line2: 'Anında Haberdar Olun',
  },
];

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google giriş penceresi kapatıldı. Devam etmek için tekrar deneyin.';
    case 'auth/popup-blocked':
      return 'Tarayıcınız açılır pencereyi engelledi. Açılır pencerelere izin verip tekrar deneyin.';
    case 'auth/operation-not-allowed':
      return 'E-posta/Şifre girişi henüz Firebase Console üzerinden etkinleştirilmemiş (Authentication → Sign-in method → E-posta/Şifre). Şimdilik aşağıdaki "Google ile Giriş Yap" butonunu kullanabilirsiniz.';
    case 'auth/invalid-email':
      return 'Lütfen geçerli bir e-posta adresi girin.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-posta adresi veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresiyle kayıtlı bir hesap zaten var. Giriş yapmayı deneyin.';
    case 'auth/weak-password':
      return 'Şifreniz en az 6 karakter uzunluğunda olmalıdır.';
    case 'auth/too-many-requests':
      return 'Çok fazla başarısız deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.';
    case 'auth/unauthorized-domain':
      return 'Bu alan adı henüz Firebase Auth yetkili alan adlarına eklenmemiş.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmış.';
    default:
      return 'Oturum açılırken bir hata oluştu. Lütfen tekrar deneyin.';
  }
}

export function AuthGateScreen() {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function applyAuthPersistence() {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence,
    );
  }

  async function handleGoogleSignIn() {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await applyAuthPersistence();
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password) {
      setErrorMessage('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }

    if (authMode === 'register' && cleanName.length < 2) {
      setErrorMessage('Lütfen adınızı ve soyadınızı girin.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      await applyAuthPersistence();
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user);
        setInfoMessage(
          'Hesabınız oluşturuldu ve doğrulama bağlantısı e-postanıza gönderildi.',
        );
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    if (submitting) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Şifre sıfırlama bağlantısı için önce e-posta adresinizi yazın.');
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoMessage(
        `${cleanEmail} adresine şifre sıfırlama bağlantısı gönderildi.`,
      );
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FFFFFF] text-[#122017] flex items-center">
      {/* Full-bleed bright embedded backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src={HERO_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center scale-[1.01] brightness-[1.15] contrast-[1.04] saturate-[1.12]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/75 via-40% to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-transparent to-[#1B3322]/55" />

        {/* Subtle warm peach/terracotta & emerald botanical leaf corner accents matching reference */}
        <svg
          viewBox="0 0 180 180"
          className="hidden lg:block absolute -left-8 top-4 h-36 w-36 text-[#F2A687]/45 -rotate-12"
          fill="currentColor"
        >
          <path d="M90 15C130 20 160 55 155 100C150 140 110 165 65 155C25 145 15 105 30 65C45 30 65 12 90 15Z" />
        </svg>
        <svg
          viewBox="0 0 220 220"
          className="hidden lg:block absolute -right-10 -bottom-10 h-60 w-60 text-[#138F75]/45 rotate-12"
          fill="currentColor"
        >
          <path d="M120 20C170 30 200 85 190 140C180 190 125 215 70 195C25 178 10 125 30 75C50 30 85 14 120 20Z" />
        </svg>
        <svg
          viewBox="0 0 180 180"
          className="hidden lg:block absolute right-14 -bottom-12 h-44 w-44 text-[#E3714C]/40 -rotate-12"
          fill="currentColor"
        >
          <path d="M90 15C130 20 160 55 155 100C150 140 110 165 65 155C25 145 15 105 30 65C45 30 65 12 90 15Z" />
        </svg>
      </div>

      <main className="relative z-10 mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center min-h-[calc(100vh-3.5rem)]">
          {/* LEFT + CENTER SHOWCASE */}
          <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col justify-between self-stretch py-2 lg:py-3">
            {/* Top-left Brand + Bold Headline + Coral-Teal Highlight Pill */}
            <div className="max-w-xl">
              <div className="inline-flex flex-col">
                <BrandLogo variant="light" layout="horizontal" size="lg" showTagline />
              </div>

              <h1 className="mt-6 sm:mt-8 font-display text-[clamp(2.1rem,3.6vw,3.15rem)] font-extrabold leading-[1.10] tracking-tight text-[#122017] text-balance">
                Tüm Marketlerin
                <br />
                Fiyatlarını Karşılaştırın,
                <br />
                <span className="mt-2 inline-flex items-center gap-2.5">
                  <span className="relative inline-flex flex-col rounded-2xl bg-gradient-to-r from-[#E3714C] via-[#9E8859] to-[#138F75] px-6 pt-1 pb-2 text-white shadow-[0_14px_30px_rgba(19,143,117,0.30)] -rotate-1">
                    <span className="font-handwriting text-[clamp(2.5rem,4.2vw,3.65rem)] font-bold leading-[0.98] tracking-normal">
                      Daha Az Ödeyin!
                    </span>
                    <svg
                      viewBox="0 0 220 10"
                      className="mt-0.5 h-2 w-full text-white/85"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M6 7.5C64 2 150 2 214 6.5"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <svg
                    viewBox="0 0 28 32"
                    className="h-8 w-8 text-[#E3714C]"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 10L16 4M6 17L22 15M5 24L18 28"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
            </div>

            {/* Middle Split: 4 Stacked White Feature Items + Authentic Frosted 7 Market Brand Tiles */}
            <div className="my-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <ul className="sm:col-span-5 divide-y divide-[#122017]/12 max-w-[270px]">
                {LEFT_BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.line1}
                      className="flex items-center gap-4 py-3 first:pt-1 last:pb-1"
                    >
                      <Icon
                        className="h-6 w-6 shrink-0 text-[#0E8570]"
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <span className="text-[15px] font-medium leading-[1.3] text-[#122017]">
                        {item.line1}
                        {item.line2 && (
                          <>
                            <br />
                            {item.line2}
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Authentic Frosted Translucent 7 Market Logos Cluster matching reference */}
              <div
                aria-label="Canlı fiyat sunan 7 market zinciri"
                className="sm:col-span-7 flex flex-col items-center justify-center gap-2 py-2 lg:-translate-y-4"
              >
                {/* Row 1: A101, BİM, ŞOK */}
                <div className="flex items-center justify-center gap-3">
                  {/* A101 */}
                  <div className="rounded-[20px] border border-white/65 bg-white/40 p-1.5 backdrop-blur-md shadow-[0_14px_30px_rgba(16,42,24,0.18)] -rotate-8 translate-y-3">
                    <div className="flex h-14 w-16 items-center justify-center rounded-[14px] bg-[#00AEEF] shadow-inner">
                      <span className="font-display text-[15px] font-black tracking-tight text-white">
                        A·101
                      </span>
                    </div>
                  </div>

                  {/* BİM */}
                  <div className="rounded-[20px] border border-white/65 bg-white/40 p-1.5 backdrop-blur-md shadow-[0_16px_32px_rgba(16,42,24,0.20)] rotate-1 -translate-y-1">
                    <div className="flex h-14 w-16 items-center justify-center rounded-[14px] bg-[#E31E24] shadow-inner">
                      <span className="font-display text-[17px] font-black tracking-tight text-white">
                        BİM
                      </span>
                    </div>
                  </div>

                  {/* ŞOK */}
                  <div className="rounded-[20px] border border-white/65 bg-white/40 p-1.5 backdrop-blur-md shadow-[0_14px_30px_rgba(16,42,24,0.18)] rotate-8 translate-y-3">
                    <div className="relative flex h-14 w-16 items-center justify-center overflow-hidden rounded-[14px] bg-[#FFE100] shadow-inner">
                      {/* Iconic ŞOK red starburst splash behind bold navy ŞOK */}
                      <svg
                        viewBox="0 0 64 56"
                        className="absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <path
                          d="M32 6L37 18L49 12L44 24L57 28L44 33L50 44L37 39L32 50L27 39L14 44L20 33L7 28L20 24L15 12L27 18Z"
                          fill="#E31E24"
                        />
                      </svg>
                      <span className="relative z-10 font-display text-[17px] font-black tracking-tight text-[#00337C] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
                        ŞOK
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 2: CarrefourSA, Migros, Tarım Kredi Kooperatifi */}
                <div className="flex items-center justify-center gap-3">
                  {/* CarrefourSA */}
                  <div className="rounded-[20px] border border-white/65 bg-white/45 p-1.5 backdrop-blur-md shadow-[0_14px_30px_rgba(16,42,24,0.18)] -rotate-3 translate-y-1">
                    <div className="flex h-15 w-19 flex-col items-center justify-center rounded-[14px] bg-white px-1 shadow-inner">
                      <svg viewBox="0 0 40 28" className="h-6 w-9" aria-hidden="true">
                        <path d="M20 2L6 14L20 26L15 14Z" fill="#E31E24" />
                        <path
                          d="M21 2L34 14L21 26C17 22 17 18 22 14C17 10 17 6 21 2Z"
                          fill="#004E9E"
                        />
                      </svg>
                      <span className="mt-0.5 text-[9px] font-extrabold tracking-tight leading-none text-[#004E9E]">
                        Carrefour<span className="text-[#0099D9]">SA</span>
                      </span>
                    </div>
                  </div>

                  {/* Migros */}
                  <div className="rounded-[20px] border border-white/70 bg-white/50 p-1.5 backdrop-blur-md shadow-[0_18px_36px_rgba(16,42,24,0.22)] rotate-1 -translate-y-2">
                    <div className="flex h-15 w-16 flex-col items-center justify-center rounded-[14px] bg-white px-1 shadow-inner">
                      <svg viewBox="0 0 36 24" className="h-6 w-8" aria-hidden="true">
                        <path
                          d="M4 22V4H10L18 14L26 4H32V22H26V12L18 21L10 12V22H4Z"
                          fill="#FF6B00"
                        />
                      </svg>
                      <span className="mt-0.5 text-[9px] font-black tracking-wide leading-none text-[#FF6B00]">
                        MİGROS
                      </span>
                    </div>
                  </div>

                  {/* Tarım Kredi Kooperatifi */}
                  <div className="rounded-[20px] border border-white/65 bg-white/45 p-1.5 backdrop-blur-md shadow-[0_14px_30px_rgba(16,42,24,0.18)] rotate-4 translate-y-1">
                    <div className="flex h-15 w-19 flex-col items-center justify-center rounded-[14px] bg-white px-1 shadow-inner">
                      <svg viewBox="0 0 36 28" className="h-6 w-8" aria-hidden="true">
                        <circle cx="18" cy="14" r="11" fill="#1B7A37" />
                        <circle cx="18" cy="14" r="7.5" fill="#FFFFFF" />
                        <path d="M18 8L21 15H15L18 8Z" fill="#E67E22" />
                        <path d="M13 17C15 19 21 19 23 17" stroke="#1B7A37" strokeWidth="2" fill="none" />
                      </svg>
                      <span className="mt-0.5 text-[7.5px] font-extrabold tracking-tight leading-none text-[#1B7A37] text-center">
                        TARIM KREDİ
                        <br />
                        KOOPERATİFİ
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 3: Hakmar */}
                <div className="flex items-center justify-center">
                  <div className="rounded-[20px] border border-white/65 bg-white/45 p-1.5 backdrop-blur-md shadow-[0_14px_28px_rgba(16,42,24,0.18)] -rotate-2">
                    <div className="flex h-13 w-22 items-center justify-center rounded-[14px] bg-white px-2 shadow-inner">
                      <span className="font-display text-[15px] font-extrabold tracking-tight text-[#1E8E3E]">
                        hakmar
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom-Left Handwritten "Akıllı alışveriş, mutlu aile!" + Heart + Quiet Trust Line */}
            <div className="space-y-3 pt-1">
              <div className="inline-flex items-end gap-2 -rotate-3 select-none">
                <div className="flex flex-col">
                  <p className="font-handwriting text-[28px] sm:text-[32px] font-bold leading-[0.95] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                    Akıllı alışveriş,
                    <br />
                    mutlu aile!
                  </p>
                  <svg
                    viewBox="0 0 180 14"
                    className="mt-1 h-3 w-36 text-white/95 drop-shadow-xs"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 9C48 3 125 2 176 7"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <svg
                  viewBox="0 0 36 32"
                  className="mb-2 h-7 w-7 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M18 28C18 28 4 19 4 10.5C4 6.5 7.2 3.5 11 3.5C13.7 3.5 16.2 5 18 7.5C19.8 5 22.3 3.5 25 3.5C28.8 3.5 32 6.5 32 10.5C32 19 18 28 18 28Z"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#7BE028]" aria-hidden="true" />
                  <span>Güvenli ve Hızlı</span>
                </span>
                <span aria-hidden="true" className="text-white/60">
                  |
                </span>
                <span>Her Zaman Güncel</span>
              </div>
            </div>
          </div>

          {/* RIGHT FLOATING WHITE AUTH CARD */}
          <div className="order-1 lg:order-2 lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[436px] rounded-[28px] border border-white bg-white/98 backdrop-blur-sm p-6 sm:p-8 shadow-[0_24px_65px_rgba(16,42,24,0.16)]">
              {/* Top-Right Register / Login Link */}
              <div className="flex items-center justify-end text-xs">
                <span className="text-[#4E5D53]">
                  {authMode === 'login' ? 'Hesabınız yok mu?' : 'Zaten hesabınız var mı?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className="ml-1.5 inline-flex items-center gap-1 font-semibold text-[#E3714C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{authMode === 'login' ? 'Kayıt Ol' : 'Giriş Yap'}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-2 flex flex-col items-center">
                <BrandLogo variant="light" layout="stacked" size="md" showTagline />
              </div>

              <div className="mt-4 text-center">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#122017]">
                  {authMode === 'login' ? 'Hesabınıza Giriş Yapın' : 'Yeni Hesap Oluşturun'}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#4E5D53]">
                  Fiyatları takip etmek ve sepet oluşturmak için giriş yapın.
                </p>
              </div>

              {/* Segmented Tab Bar */}
              <div
                role="tablist"
                aria-label="Hesap işlemi"
                className="mt-5 grid grid-cols-2 rounded-xl bg-[#F3F5F4] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white text-[#138F75] border-b-2 border-[#138F75] shadow-xs'
                      : 'text-[#4E5D53] hover:text-[#122017]'
                  }`}
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>E-posta ile Giriş</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  onClick={() => {
                    setAuthMode('register');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-white text-[#138F75] border-b-2 border-[#138F75] shadow-xs'
                      : 'text-[#4E5D53] hover:text-[#122017]'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Yeni Kayıt</span>
                </button>
              </div>

              <form onSubmit={(e) => void handleEmailSubmit(e)} className="mt-4 space-y-3">
                {authMode === 'register' && (
                  <div className="relative flex items-center rounded-xl border border-[#E2E8E4] bg-[#FAFBFA] px-3.5 focus-within:border-[#138F75] focus-within:bg-white">
                    <User className="h-4 w-4 shrink-0 text-[#4E5D53]" aria-hidden="true" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Adınız Soyadınız"
                      aria-label="Adınız Soyadınız"
                      autoComplete="name"
                      className="h-11 w-full bg-transparent pl-2.5 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:outline-none"
                    />
                  </div>
                )}

                <div className="relative flex items-center rounded-xl border border-[#E2E8E4] bg-[#FAFBFA] px-3.5 focus-within:border-[#138F75] focus-within:bg-white">
                  <Mail className="h-4 w-4 shrink-0 text-[#4E5D53]" aria-hidden="true" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="E-posta Adresiniz"
                    aria-label="E-posta Adresiniz"
                    autoComplete="email"
                    className="h-11 w-full bg-transparent pl-2.5 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center rounded-xl border border-[#E2E8E4] bg-[#FAFBFA] px-3.5 focus-within:border-[#138F75] focus-within:bg-white">
                  <Lock className="h-4 w-4 shrink-0 text-[#4E5D53]" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Şifreniz"
                    aria-label="Şifreniz"
                    autoComplete={
                      authMode === 'register' ? 'new-password' : 'current-password'
                    }
                    className="h-11 w-full bg-transparent pl-2.5 pr-8 text-sm text-[#122017] placeholder:text-[#4E5D53]/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="text-[#4E5D53] hover:text-[#122017] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#4E5D53] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#122017]/25 accent-[#138F75] cursor-pointer"
                    />
                    <span>Beni Hatırla</span>
                  </label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      disabled={submitting}
                      className="font-semibold text-[#138F75] hover:underline cursor-pointer"
                    >
                      Şifremi Unuttum?
                    </button>
                  )}
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-[#138F75]/25 bg-[#E8F6F2] px-3 py-2.5 text-xs leading-relaxed text-[#0E6B57]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138F75]" aria-hidden="true" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#16977D] to-[#117D67] px-5 text-sm font-semibold text-white hover:from-[#127D67] hover:to-[#0E6956] disabled:opacity-60 transition-colors cursor-pointer shadow-[0_8px_20px_rgba(19,143,117,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#138F75]"
                >
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'İşlem Yapılıyor...'
                      : authMode === 'login'
                        ? 'Giriş Yap'
                        : 'Kayıt Ol'}
                  </span>
                </button>
              </form>

              <div className="relative my-4 flex items-center">
                <div className="flex-grow border-t border-[#122017]/10" />
                <span className="mx-3 shrink-0 text-xs text-[#4E5D53]">veya</span>
                <div className="flex-grow border-t border-[#122017]/10" />
              </div>

              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2E8E4] bg-white px-4 text-sm font-semibold text-[#122017] hover:bg-[#F5FBF6] hover:border-[#138F75]/40 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Google ile Giriş Yap</span>
              </button>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#4E5D53]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#138F75]" aria-hidden="true" />
                <span>Verileriniz güvende</span>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
