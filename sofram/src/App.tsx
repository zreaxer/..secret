import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CITIES, HERO_IMAGE, MARKET_CHAINS } from './constants';
import {
  auth,
  BLUEPRINT_LIMITS,
  createSafeDocId,
  db,
  handleFirestoreError,
  OperationType,
  truncateText,
} from './firebase';
import {
  BasketCompareResponse,
  BasketItem,
  GeneratedRecipe,
  MarketFoodItem,
  MarketId,
  RecipeIngredient,
} from './types';
import { AuthGateScreen } from './components/AuthGateScreen';
import { BrandLogo } from './components/BrandLogo';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { MarketPricesSection } from './components/MarketPricesSection';
import { RecipePlannerSection } from './components/RecipePlannerSection';
import { BasketComparisonSection } from './components/BasketComparisonSection';
import { BasketDrawer } from './components/BasketDrawer';
import { RecipeDetailModal } from './components/RecipeDetailModal';

function toPositivePrice(price: number): number {
  if (!Number.isFinite(price) || price < 0) return 0;
  return Math.min(BLUEPRINT_LIMITS.PRICE_MAX, Number(price.toFixed(2)));
}

function clampQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.max(
    BLUEPRINT_LIMITS.QUANTITY_MIN,
    Math.min(BLUEPRINT_LIMITS.QUANTITY_MAX, Math.round(qty)),
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileReady, setProfileReady] = useState<boolean>(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [selectedMarketId, setSelectedMarketId] = useState<MarketId>('bim');
  const [selectedCityId, setSelectedCityId] = useState<string>('istanbul');
  const [basketItems, setBasketItems] = useState<BasketItem[]>([]);

  const [basketOpen, setBasketOpen] = useState<boolean>(false);
  const [activeRecipe, setActiveRecipe] = useState<{
    recipe: GeneratedRecipe;
    mealImage: string;
  } | null>(null);
  const [addedRecipeIds, setAddedRecipeIds] = useState<Set<string>>(new Set());

  const [comparison, setComparison] = useState<BasketCompareResponse | null>(null);
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  function reportFirestoreError(
    error: unknown,
    operationType: OperationType,
    path: string | null,
  ) {
    try {
      handleFirestoreError(error, operationType, path);
    } catch (wrapped) {
      setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileReady(false);
        setBasketItems([]);
        setComparison(null);
        setActiveRecipe(null);
        setBasketOpen(false);
        setAddedRecipeIds(new Set());
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid || null;
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !user) return;
    let cancelled = false;
    setProfileReady(false);

    async function syncUserProfile() {
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid!);
      const safeDisplayName = truncateText(
        user!.displayName || user!.email?.split('@')[0] || 'Kullanıcı',
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
        'Kullanıcı',
      );
      const safeEmail = truncateText(
        user!.email || '',
        BLUEPRINT_LIMITS.EMAIL_MAX,
        'user@example.com',
      );
      const safePhoto =
        user!.photoURL && user!.photoURL.trim()
          ? truncateText(user!.photoURL, BLUEPRINT_LIMITS.PHOTO_URL_MAX, '')
          : '';

      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;

        if (!snap.exists()) {
          const newProfile: Record<string, unknown> = {
            uid,
            displayName: safeDisplayName,
            email: safeEmail,
            selectedMarketId: 'bim',
            selectedCityId: 'istanbul',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (safePhoto) {
            newProfile.photoURL = safePhoto;
          }
          await setDoc(userRef, newProfile);
          if (!cancelled) {
            setSelectedMarketId('bim');
            setSelectedCityId('istanbul');
          }
        } else {
          const data = snap.data();
          const savedMarket = data.selectedMarketId as MarketId | undefined;
          const savedCity = data.selectedCityId as string | undefined;

          if (savedMarket && MARKET_CHAINS.some((m) => m.id === savedMarket)) {
            setSelectedMarketId(savedMarket);
          }
          if (savedCity && CITIES.some((c) => c.id === savedCity)) {
            setSelectedCityId(savedCity);
          }

          const needsProfileMetaSync =
            data.displayName !== safeDisplayName ||
            data.email !== safeEmail ||
            (safePhoto && data.photoURL !== safePhoto);

          if (needsProfileMetaSync) {
            const patch: Record<string, unknown> = {
              displayName: safeDisplayName,
              email: safeEmail,
              updatedAt: serverTimestamp(),
            };
            if (safePhoto) {
              patch.photoURL = safePhoto;
            }
            await updateDoc(userRef, patch);
          }
        }

        if (!cancelled) {
          setProfileReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          reportFirestoreError(err, OperationType.WRITE, userPath);
        }
      }
    }

    void syncUserProfile();

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, emailVerified, user]);

  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !profileReady) return;

    const basketPath = `users/${uid}/basket`;
    const basketQuery = query(
      collection(db, 'users', uid, 'basket'),
      where('ownerId', '==', uid),
      limit(50),
    );

    const unsubscribe = onSnapshot(
      basketQuery,
      (snapshot) => {
        const docsWithTime = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAt =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0;
          const item: BasketItem = {
            id: docSnap.id,
            name: typeof data.name === 'string' ? data.name : 'Ürün',
            amount: typeof data.amount === 'string' ? data.amount : '1 Adet',
            recipeTitle:
              typeof data.recipeTitle === 'string' ? data.recipeTitle : undefined,
            selectedMarket:
              typeof data.selectedMarket === 'string' ? data.selectedMarket : 'BİM',
            estimatedPriceTry:
              typeof data.estimatedPriceTry === 'number' ? data.estimatedPriceTry : 0,
            packageSize:
              typeof data.packageSize === 'string' ? data.packageSize : '1 Paket',
            checked: Boolean(data.checked),
            quantity:
              typeof data.quantity === 'number' ? clampQuantity(data.quantity) : 1,
          };
          return { item, createdAt };
        });

        docsWithTime.sort((a, b) => a.createdAt - b.createdAt);
        setBasketItems(docsWithTime.map((entry) => entry.item));
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, basketPath);
      },
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified, profileReady]);

  const selectedMarket = useMemo(
    () => MARKET_CHAINS.find((m) => m.id === selectedMarketId) || MARKET_CHAINS[0],
    [selectedMarketId],
  );

  const selectedCity = useMemo(
    () => CITIES.find((c) => c.id === selectedCityId) || CITIES[0],
    [selectedCityId],
  );

  const totalBasketCount = useMemo(
    () => basketItems.reduce((sum, item) => sum + item.quantity, 0),
    [basketItems],
  );

  async function handleSelectMarket(nextMarketId: MarketId) {
    if (nextMarketId === selectedMarketId) return;
    setSelectedMarketId(nextMarketId);
    if (!uid || !profileReady) return;
    const userPath = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        selectedMarketId: nextMarketId,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  async function handleSelectCity(nextCityId: string) {
    if (nextCityId === selectedCityId) return;
    setSelectedCityId(nextCityId);
    if (!uid || !profileReady) return;
    const userPath = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        selectedCityId: truncateText(nextCityId, BLUEPRINT_LIMITS.CITY_ID_MAX, 'istanbul'),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  async function addItemToBasket(
    newItem: Omit<BasketItem, 'id' | 'checked' | 'quantity'>,
  ) {
    if (!uid || !profileReady) return;
    const safeName = truncateText(newItem.name, BLUEPRINT_LIMITS.BASKET_NAME_MAX, 'Ürün');
    const safeMarket = truncateText(
      newItem.selectedMarket,
      BLUEPRINT_LIMITS.MARKET_NAME_MAX,
      'BİM',
    );
    const existing = basketItems.find(
      (item) =>
        item.name.toLowerCase() === safeName.toLowerCase() &&
        item.selectedMarket === safeMarket,
    );

    if (existing) {
      const nextQty = clampQuantity(existing.quantity + 1);
      if (nextQty === existing.quantity) return;
      const itemPath = `users/${uid}/basket/${existing.id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'basket', existing.id), {
          quantity: nextQty,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportFirestoreError(err, OperationType.UPDATE, itemPath);
      }
      return;
    }

    if (basketItems.length >= 50) return;

    const itemId = createSafeDocId('item');
    const itemPath = `users/${uid}/basket/${itemId}`;
    const payload: Record<string, unknown> = {
      ownerId: uid,
      name: safeName,
      amount: truncateText(newItem.amount, BLUEPRINT_LIMITS.AMOUNT_MAX, '1 Adet'),
      selectedMarket: safeMarket,
      estimatedPriceTry: toPositivePrice(newItem.estimatedPriceTry),
      packageSize: truncateText(
        newItem.packageSize,
        BLUEPRINT_LIMITS.PACKAGE_SIZE_MAX,
        '1 Paket',
      ),
      checked: false,
      quantity: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (newItem.recipeTitle && newItem.recipeTitle.trim()) {
      payload.recipeTitle = truncateText(
        newItem.recipeTitle,
        BLUEPRINT_LIMITS.RECIPE_TITLE_MAX,
      );
    }

    try {
      await setDoc(doc(db, 'users', uid, 'basket', itemId), payload);
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, itemPath);
    }
  }

  function handleAddMarketItem(item: MarketFoodItem, marketName: string) {
    void addItemToBasket({
      name: `${item.name} (${item.brandOrLabel})`,
      amount: item.packageSize,
      selectedMarket: marketName,
      estimatedPriceTry: item.priceTry,
      packageSize: item.packageSize,
    });
  }

  function handleAddSingleIngredient(ing: RecipeIngredient, recipeTitle: string) {
    if (!ing.matched || ing.packagePriceTry === null) return;
    void addItemToBasket({
      name: ing.marketProductMatch || ing.name,
      amount: ing.amount,
      recipeTitle,
      selectedMarket: selectedMarket.name,
      estimatedPriceTry: ing.packagePriceTry,
      packageSize: ing.packageSize || '1 Paket',
    });
  }

  async function handleAddAllIngredients(recipe: GeneratedRecipe) {
    if (!uid || !profileReady) return;
    const batch = writeBatch(db);
    let remainingSlots = Math.max(0, 50 - basketItems.length);
    let writeCount = 0;

    for (const ing of recipe.ingredients) {
      if (!ing.matched || ing.packagePriceTry === null) continue;
      if (remainingSlots <= 0) break;

      const itemName = truncateText(
        ing.marketProductMatch || ing.name,
        BLUEPRINT_LIMITS.BASKET_NAME_MAX,
        'Malzeme',
      );
      const alreadyInBasket = basketItems.some(
        (i) =>
          i.name.toLowerCase() === itemName.toLowerCase() &&
          i.selectedMarket === selectedMarket.name,
      );
      if (alreadyInBasket) continue;

      const itemId = createSafeDocId('item');
      const payload: Record<string, unknown> = {
        ownerId: uid,
        name: itemName,
        amount: truncateText(ing.amount, BLUEPRINT_LIMITS.AMOUNT_MAX, '1 Adet'),
        recipeTitle: truncateText(recipe.title, BLUEPRINT_LIMITS.RECIPE_TITLE_MAX, 'Tarif'),
        selectedMarket: truncateText(
          selectedMarket.name,
          BLUEPRINT_LIMITS.MARKET_NAME_MAX,
          'BİM',
        ),
        estimatedPriceTry: toPositivePrice(ing.packagePriceTry),
        packageSize: truncateText(
          ing.packageSize || '1 Paket',
          BLUEPRINT_LIMITS.PACKAGE_SIZE_MAX,
          '1 Paket',
        ),
        checked: false,
        quantity: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'users', uid, 'basket', itemId), payload);
      remainingSlots -= 1;
      writeCount += 1;
    }

    if (writeCount > 0) {
      try {
        await batch.commit();
      } catch (err) {
        reportFirestoreError(err, OperationType.WRITE, `users/${uid}/basket`);
        return;
      }
    }

    setAddedRecipeIds((prev) => new Set(prev).add(recipe.id));
  }

  async function handleToggleChecked(id: string) {
    if (!uid || !profileReady) return;
    const target = basketItems.find((item) => item.id === id);
    if (!target) return;
    const itemPath = `users/${uid}/basket/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'basket', id), {
        checked: !target.checked,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, itemPath);
    }
  }

  async function handleUpdateQuantity(id: string, delta: number) {
    if (!uid || !profileReady) return;
    const target = basketItems.find((item) => item.id === id);
    if (!target) return;
    const itemPath = `users/${uid}/basket/${id}`;
    const rawNext = target.quantity + delta;
    if (rawNext <= 0) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'basket', id));
      } catch (err) {
        reportFirestoreError(err, OperationType.DELETE, itemPath);
      }
      return;
    }

    const nextQty = clampQuantity(rawNext);
    if (nextQty === target.quantity) return;
    try {
      await updateDoc(doc(db, 'users', uid, 'basket', id), {
        quantity: nextQty,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, itemPath);
    }
  }

  async function handleRemoveItem(id: string) {
    if (!uid || !profileReady) return;
    const itemPath = `users/${uid}/basket/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'basket', id));
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, itemPath);
    }
  }

  async function handleClearAll() {
    if (!uid || !profileReady || basketItems.length === 0) {
      setComparison(null);
      return;
    }
    const batch = writeBatch(db);
    for (const item of basketItems) {
      batch.delete(doc(db, 'users', uid, 'basket', item.id));
    }
    try {
      await batch.commit();
      setComparison(null);
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `users/${uid}/basket`);
    }
  }

  async function handleSignOut() {
    setBasketOpen(false);
    setActiveRecipe(null);
    setComparison(null);
    setProfileReady(false);
    await signOut(auth);
  }

  async function handleCompareBasket() {
    if (basketItems.length === 0) return;
    setBasketOpen(false);
    const el = document.getElementById('sepet-karsilastir');
    if (el) el.scrollIntoView({ behavior: 'smooth' });

    setCompareLoading(true);
    setCompareError(null);
    try {
      const res = await fetch('/api/basket/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: basketItems.map((i) => ({
            name: i.name,
            packageSize: i.packageSize,
            quantity: i.quantity,
          })),
          latitude: selectedCity.latitude,
          longitude: selectedCity.longitude,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Sepet karşılaştırması yapılamadı.');
      }
      setComparison(json as BasketCompareResponse);
    } catch (err) {
      setCompareError(
        err instanceof Error ? err.message : 'Karşılaştırma sırasında hata oluştu.',
      );
    } finally {
      setCompareLoading(false);
    }
  }

  // 1. Auth Initialization Gate
  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5FBF6] p-6 text-[#122017]">
        <BrandLogo variant="light" showTagline />
        <p className="mt-5 text-sm font-medium text-[#4E5D53]">
          Oturum durumu kontrol ediliyor...
        </p>
      </div>
    );
  }

  // 2. Strict Unauthenticated Gate (No app access without sign-in)
  if (!user) {
    return <AuthGateScreen />;
  }

  // 3. Verified Email Gate
  if (!user.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5FBF6] p-6 text-[#122017]">
        <div className="w-full max-w-md rounded-3xl border border-[#122017]/10 bg-white p-7 text-center shadow-[0_20px_50px_rgba(16,42,24,0.08)]">
          <div className="flex justify-center">
            <BrandLogo variant="light" showTagline={false} />
          </div>
          <h1 className="mt-5 font-display text-xl font-bold text-[#122017]">
            E-posta Doğrulaması Gerekli
          </h1>
          <p className="mt-2 text-sm text-[#4E5D53]">
            <strong className="text-[#122017]">{user.email}</strong> adresine gönderilen doğrulama bağlantısına tıkladıktan sonra devam edebilirsiniz.
          </p>
          {verificationStatus && (
            <p className="mt-3 rounded-xl bg-[#EBF7EE] px-3 py-2 text-xs text-[#14652B]">
              {verificationStatus}
            </p>
          )}
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                void (async () => {
                  try {
                    await user.reload();
                    await user.getIdToken(true);
                    if (auth.currentUser?.emailVerified) {
                      setUser({ ...auth.currentUser } as User);
                    } else {
                      setVerificationStatus(
                        'Henüz doğrulanmamış görünüyor. E-postadaki bağlantıya tıklayıp tekrar deneyin.',
                      );
                    }
                  } catch {
                    setVerificationStatus('Doğrulama durumu kontrol edilemedi.');
                  }
                })();
              }}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#1E8E3E] px-5 text-sm font-semibold text-white hover:bg-[#167430] transition-colors cursor-pointer"
            >
              Doğruladım, Devam Et
            </button>
            <button
              type="button"
              onClick={() => {
                void (async () => {
                  try {
                    await sendEmailVerification(user);
                    setVerificationStatus('Doğrulama e-postası yeniden gönderildi.');
                  } catch {
                    setVerificationStatus(
                      'Doğrulama e-postası gönderilemedi. Kısa süre sonra tekrar deneyin.',
                    );
                  }
                })();
              }}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#122017]/15 bg-white px-5 text-sm font-semibold text-[#122017] hover:bg-[#F5FBF6] transition-colors cursor-pointer"
            >
              Doğrulama Bağlantısını Tekrar Gönder
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl text-xs font-semibold text-[#4E5D53] hover:text-[#122017] cursor-pointer"
            >
              Giriş Ekranına Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayName = user.displayName || user.email?.split('@')[0] || 'Kullanıcı';

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F5FBF6] text-[#122017]">
      <Header
        basketCount={totalBasketCount}
        onOpenBasket={() => setBasketOpen(true)}
        userDisplayName={displayName}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        <HeroShowcase
          selectedMarketId={selectedMarketId}
          onSelectMarket={(id) => void handleSelectMarket(id)}
          selectedCityId={selectedCityId}
          onSelectCity={(cityId) => void handleSelectCity(cityId)}
          userDisplayName={displayName}
          userEmail={user.email || ''}
        />

        <MarketPricesSection
          selectedMarketId={selectedMarketId}
          onSelectMarket={(id) => void handleSelectMarket(id)}
          selectedCityId={selectedCityId}
          onSelectCity={(cityId) => void handleSelectCity(cityId)}
          onAddToBasket={handleAddMarketItem}
        />

        <RecipePlannerSection
          selectedMarketId={selectedMarketId}
          onSelectMarket={(id) => void handleSelectMarket(id)}
          selectedCityId={selectedCityId}
          onOpenRecipe={(recipe, mealImage) =>
            setActiveRecipe({ recipe, mealImage })
          }
          onAddAllIngredients={(recipe) => void handleAddAllIngredients(recipe)}
          addedRecipeIds={addedRecipeIds}
        />

        <BasketComparisonSection
          basketItems={basketItems}
          comparison={comparison}
          loading={compareLoading}
          error={compareError}
          onCompare={handleCompareBasket}
          onOpenBasket={() => setBasketOpen(true)}
        />

        {/* Architecture & Google Play Roadmap Section */}
        <section
          id="nasil-calisir"
          className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 border-t border-[#122017]/8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1E8E3E]">
              04. Canlı Veri Altyapısı ve Yol Haritası
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#122017]">
              Aktif API Bağlantısı ve Mobil Hazırlığı
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#122017]/8 bg-white p-6 shadow-[0_8px_24px_rgba(16,42,24,0.04)]">
              <p className="font-mono text-xs font-semibold text-[#1E8E3E]">
                01. Doğrudan Market Fiyatı API
              </p>
              <h3 className="mt-2 font-display text-base font-bold text-[#122017]">
                Kota Sorunu Olmayan Canlı Fiyatlar
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5D53]">
                Market fiyatları ve sepet karşılaştırması yapay zekâ kotası harcamadan doğrudan resmi şube veri kaynağından gramaj, ürün kodu ve indirim bilgisiyle çekilir.
              </p>
            </div>

            <div className="rounded-2xl border border-[#122017]/8 bg-white p-6 shadow-[0_8px_24px_rgba(16,42,24,0.04)]">
              <p className="font-mono text-xs font-semibold text-[#1E8E3E]">
                02. Yerel Marketler İçin Broşür Akışı
              </p>
              <h3 className="mt-2 font-display text-base font-bold text-[#122017]">
                Kim Market ve Snowy Genişlemesi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5D53]">
                Henüz merkezi API’de yer almayan yerel zincirler (Kim Market, Snowy) için haftalık broşür tarayıcısı ekleyerek aynı kataloğa otomatik aktarabilirsiniz.
              </p>
            </div>

            <div className="rounded-2xl border border-[#122017]/8 bg-white p-6 shadow-[0_8px_24px_rgba(16,42,24,0.04)]">
              <p className="font-mono text-xs font-semibold text-[#1E8E3E]">
                03. Mobil ve Google Play Yayını
              </p>
              <h3 className="mt-2 font-display text-base font-bold text-[#122017]">
                Tek Kod Tabanından Android Paketleme
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5D53]">
                Telefon, tablet ve masaüstü için duyarlı tasarlanan Bu Hafta Ne Yesem? uygulamasını PWA + TWA veya Capacitor ile doğrudan Google Play Store paketi (AAB) haline getirebilirsiniz.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#122017]/8 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-6 sm:px-6 text-xs text-[#4E5D53]">
          <div>
            <span className="font-display text-sm font-bold text-[#122017]">
              Bu Hafta <span className="text-[#1E8E3E]">Ne Yesem?</span>
            </span>
            <span aria-hidden="true"> · </span>
            <span>Akıllı Alışveriş ve Haftalık Mutfak Planlayıcı</span>
          </div>
          <p>
            Canlı fiyatlar resmi şube verilerinden 5 dakikada bir yenilenir.
          </p>
        </div>
      </footer>

      <BasketDrawer
        open={basketOpen}
        items={basketItems}
        onClose={() => setBasketOpen(false)}
        onToggleChecked={(id) => void handleToggleChecked(id)}
        onUpdateQuantity={(id, delta) => void handleUpdateQuantity(id, delta)}
        onRemoveItem={(id) => void handleRemoveItem(id)}
        onClearAll={() => void handleClearAll()}
        onCompareBasket={handleCompareBasket}
      />

      <RecipeDetailModal
        recipe={activeRecipe?.recipe || null}
        marketName={selectedMarket.name}
        mealImage={activeRecipe?.mealImage || HERO_IMAGE}
        onClose={() => setActiveRecipe(null)}
        onAddAllIngredients={(recipe) => void handleAddAllIngredients(recipe)}
        onAddSingleIngredient={handleAddSingleIngredient}
        addedRecipeIds={addedRecipeIds}
      />
    </div>
  );
}
