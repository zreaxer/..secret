import type { MealType } from '../src/types';

export type IngredientUnit = 'g' | 'ml' | 'adet';

export interface RecipeIngredientBlueprint {
  name: string;
  amountPerServing: number;
  unit: IngredientUnit;
  displayAmountMultiplier?: (totalAmount: number) => string;
  searchKeywords: string[];
}

export interface RecipeBlueprint {
  id: string;
  title: string;
  mealType: MealType;
  prepMinutes: number;
  caloriesPerServing: number;
  summary: string;
  tags: string[];
  ingredients: RecipeIngredientBlueprint[];
  steps: string[];
}

export const CURATED_RECIPES: RecipeBlueprint[] = [
  // KAHVALTI
  {
    id: 'kahvalti-menemen',
    title: 'Klasik Domatesli Biberli Menemen',
    mealType: 'kahvalti',
    prepMinutes: 15,
    caloriesPerServing: 290,
    summary:
      'Taze domates ve sivri biberin tereyağıyla buluştuğu, protein açısından zengin hızlı Türk kahvaltısı.',
    tags: ['Ekonomik', 'Pratik (15-20 Dk)', 'Vejetaryen', 'Glutensiz', 'Tek Tencere'],
    ingredients: [
      { name: 'Yumurta', amountPerServing: 2, unit: 'adet', searchKeywords: ['yumurta'] },
      { name: 'Domates', amountPerServing: 150, unit: 'g', searchKeywords: ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates'] },
      { name: 'Yeşil Biber', amountPerServing: 50, unit: 'g', searchKeywords: ['sivri biber', 'çarliston biber', 'yeşil biber', 'köy biberi'] },
      { name: 'Tereyağı', amountPerServing: 15, unit: 'g', searchKeywords: ['tereyağı'] },
      { name: 'Beyaz Peynir', amountPerServing: 40, unit: 'g', searchKeywords: ['beyaz peynir', 'süzme peynir'] },
    ],
    steps: [
      'Domateslerin kabuklarını soyup küp küp doğrayın, yeşil biberleri ince halkalar halinde kesin.',
      'Tavada tereyağını eritip biberleri 2-3 dakika yumuşayana kadar soteleyin.',
      'Doğranmış domatesleri ekleyip suyunu hafif çekene kadar orta ateşte 6-7 dakika pişirin.',
      'Yumurtaları doğrudan tavaya kırıp beyazları pişene kadar karıştırın veya bütün bırakın.',
      'Yanında beyaz peynir ile sıcak servis edin.',
    ],
  },
  {
    id: 'kahvalti-peynirli-omlet',
    title: 'Beyaz Peynirli ve Sütlü Çırpılmış Omlet',
    mealType: 'kahvalti',
    prepMinutes: 12,
    caloriesPerServing: 340,
    summary:
      'Az sütle kabaran yumuşak omlet; yüksek proteinli ve dakikalar içinde hazır sabah öğünü.',
    tags: ['Yüksek Protein', 'Pratik (15-20 Dk)', 'Fit & Hafif', 'Vejetaryen', 'Glutensiz'],
    ingredients: [
      { name: 'Yumurta', amountPerServing: 2, unit: 'adet', searchKeywords: ['yumurta'] },
      { name: 'Süt', amountPerServing: 50, unit: 'ml', searchKeywords: ['süt 1 lt', 'süt'] },
      { name: 'Beyaz Peynir', amountPerServing: 60, unit: 'g', searchKeywords: ['beyaz peynir', 'süzme peynir'] },
      { name: 'Tereyağı', amountPerServing: 10, unit: 'g', searchKeywords: ['tereyağı'] },
      { name: 'Siyah Zeytin', amountPerServing: 30, unit: 'g', searchKeywords: ['siyah zeytin', 'zeytin'] },
    ],
    steps: [
      'Yumurtaları süt ile bir kasede pürüzsüz olana kadar çırpın.',
      'Yapışmaz tavada tereyağını kısık ateşte eritin.',
      'Yumurta karışımını dökün; kenarları toparlanınca ufalanmış beyaz peyniri bir yarısına serpin.',
      'Omleti ikiye katlayıp 1 dakika daha dinlendirdikten sonra siyah zeytin eşliğinde servis edin.',
    ],
  },
  {
    id: 'kahvalti-sucuklu-yumurta',
    title: 'Sucuklu Sahanda Yumurta ve Kahvaltı Tabağı',
    mealType: 'kahvalti',
    prepMinutes: 15,
    caloriesPerServing: 430,
    summary:
      'Hafta sonu sofralarının vazgeçilmezi sucuklu yumurta, kaşar ve domates eşliğinde doyurucu öğün.',
    tags: ['Yüksek Protein', 'Klasik Ev Yemeği', 'Pratik (15-20 Dk)', 'Tek Tencere'],
    ingredients: [
      { name: 'Dana Sucuk', amountPerServing: 60, unit: 'g', searchKeywords: ['sucuk'] },
      { name: 'Yumurta', amountPerServing: 2, unit: 'adet', searchKeywords: ['yumurta'] },
      { name: 'Kaşar Peyniri', amountPerServing: 40, unit: 'g', searchKeywords: ['kaşar peyniri', 'kaşar'] },
      { name: 'Domates', amountPerServing: 100, unit: 'g', searchKeywords: ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates'] },
      { name: 'Ekmek', amountPerServing: 1, unit: 'adet', searchKeywords: ['ekmek', 'tost ekmeği'] },
    ],
    steps: [
      'Sucukları yarım santim kalınlığında dilimleyin ve soğuk tavaya alın.',
      'Orta ateşte sucuklar kendi yağını salıp hafif kızarana kadar çevirin.',
      'Yumurtaları sucukların arasına kırın ve kapağı kapatıp 3 dakika pişirin.',
      'Dilimlenmiş domates, kaşar peyniri ve ekmek ile servis edin.',
    ],
  },
  {
    id: 'kahvalti-yulafli-kase',
    title: 'Sütlü Muzlu ve Yoğurtlu Fit Kahvaltı Kasesi',
    mealType: 'kahvalti',
    prepMinutes: 10,
    caloriesPerServing: 310,
    summary:
      'Pişirme gerektirmeyen, lif ve kalsiyum yönünden dengeli hafif sabah kasesi.',
    tags: ['Fit & Hafif', 'Pratik (15-20 Dk)', 'Ekonomik', 'Vejetaryen'],
    ingredients: [
      { name: 'Yulaf Ezmesi', amountPerServing: 50, unit: 'g', searchKeywords: ['yulaf ezmesi', 'yulaf'] },
      { name: 'Süt', amountPerServing: 150, unit: 'ml', searchKeywords: ['süt 1 lt', 'süt'] },
      { name: 'Yoğurt', amountPerServing: 80, unit: 'g', searchKeywords: ['yoğurt'] },
      { name: 'Muz', amountPerServing: 100, unit: 'g', searchKeywords: ['muz'] },
    ],
    steps: [
      'Yulaf ezmesini süt ile küçük bir tencerede 4 dakika yumuşayana kadar pişirin (veya soğuk sütle 10 dk bekletin).',
      'Kaseye alıp üzerine yoğurt ekleyin.',
      'Dilimlediğiniz muzları yerleştirip hemen tüketin.',
    ],
  },

  // ÖĞLE YEMEĞİ
  {
    id: 'ogle-mercimek-corbasi',
    title: 'Süzme Kırmızı Mercimek Çorbası',
    mealType: 'ogle',
    prepMinutes: 25,
    caloriesPerServing: 320,
    summary:
      'Kuru soğan, patates ve salçayla kıvam alan, en ekonomik ve besleyici öğle yemeği klasiği.',
    tags: ['Ekonomik', 'Klasik Ev Yemeği', 'Vejetaryen', 'Glutensiz', 'Tek Tencere'],
    ingredients: [
      { name: 'Kırmızı Mercimek', amountPerServing: 70, unit: 'g', searchKeywords: ['kırmızı mercimek', 'mercimek'] },
      { name: 'Kuru Soğan', amountPerServing: 50, unit: 'g', searchKeywords: ['soğan 1 kg', 'kuru soğan', 'soğan'] },
      { name: 'Patates', amountPerServing: 70, unit: 'g', searchKeywords: ['patates'] },
      { name: 'Domates Salçası', amountPerServing: 15, unit: 'g', searchKeywords: ['domates salçası', 'salça'] },
      { name: 'Ayçiçek Yağı', amountPerServing: 15, unit: 'ml', searchKeywords: ['ayçiçek yağı', 'zeytinyağı'] },
    ],
    steps: [
      'Soğanı ve patatesi iri doğrayıp yağda 3-4 dakika kavurun.',
      'Salçayı ekleyip kokusu çıkana kadar karıştırın, yıkanmış kırmızı mercimeği ilave edin.',
      'Kişi başı 2 su bardağı sıcak su ekleyip mercimekler dağılana kadar yaklaşık 18 dakika pişirin.',
      'Blenderdan geçirip pürüzsüz kıvama getirin ve sıcak servis edin.',
    ],
  },
  {
    id: 'ogle-tavuklu-pilav',
    title: 'Tereyağlı Tavuk Göğsü ve Pirinç Pilavı',
    mealType: 'ogle',
    prepMinutes: 30,
    caloriesPerServing: 540,
    summary:
      'Sporcu ve çalışanlar için yüksek proteinli, doyurucu ve hesaplı öğle menüsü.',
    tags: ['Yüksek Protein', 'Klasik Ev Yemeği', 'Glutensiz', 'Ekonomik'],
    ingredients: [
      { name: 'Tavuk Göğsü', amountPerServing: 160, unit: 'g', searchKeywords: ['tavuk göğsü', 'tavuk bonfile', 'tavuk'] },
      { name: 'Pirinç', amountPerServing: 80, unit: 'g', searchKeywords: ['pirinç'] },
      { name: 'Tereyağı', amountPerServing: 15, unit: 'g', searchKeywords: ['tereyağı'] },
      { name: 'Yoğurt', amountPerServing: 100, unit: 'g', searchKeywords: ['yoğurt'] },
    ],
    steps: [
      'Tavuk göğsünü haşlayıp didikleyin veya küp doğrayıp tavada soteleyin; suyunu pilav için ayırın.',
      'Yıkanmış pirinci tereyağında şeffaflaşana kadar 3 dakika kavurun.',
      '1 ölçü pirince 1.5 ölçü sıcak tavuk suyu ekleyip kısık ateşte suyunu çekene kadar pişirin.',
      'Pilavı 10 dakika demlendirip didiklenmiş tavuk ve yoğurt eşliğinde servis edin.',
    ],
  },
  {
    id: 'ogle-ton-balikli-makarna',
    title: 'Ton Balıklı ve Domates Soslu Pratik Makarna',
    mealType: 'ogle',
    prepMinutes: 18,
    caloriesPerServing: 470,
    summary:
      '18 dakikada hazırlanan, yüksek proteinli ve yoğun öğünlerde kurtarıcı makarna.',
    tags: ['Pratik (15-20 Dk)', 'Yüksek Protein', 'Ekonomik'],
    ingredients: [
      { name: 'Makarna', amountPerServing: 100, unit: 'g', searchKeywords: ['makarna', 'spagetti', 'burgu makarna'] },
      { name: 'Ton Balığı Konservesi', amountPerServing: 80, unit: 'g', searchKeywords: ['ton balığı'] },
      { name: 'Domates', amountPerServing: 100, unit: 'g', searchKeywords: ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates'] },
      { name: 'Zeytinyağı', amountPerServing: 15, unit: 'ml', searchKeywords: ['zeytinyağı'] },
    ],
    steps: [
      'Makarnayı bol kaynar tuzlu suda paket üzerindeki süreye göre haşlayıp süzün.',
      'Ayrı bir tavada rendelenmiş domatesleri zeytinyağında 5 dakika sos kıvamına getirin.',
      'Süzülmüş ton balığını ve haşlanmış makarnayı sosa ekleyip 1 dakika harmanlayın.',
    ],
  },
  {
    id: 'ogle-nohut-salatasi',
    title: 'Zeytinyağlı Sebzeli Fit Nohut Kasesi',
    mealType: 'ogle',
    prepMinutes: 20,
    caloriesPerServing: 390,
    summary:
      'Bitkisel protein zengini, hafif ve tok tutan zeytinyağlı öğle kasesi.',
    tags: ['Fit & Hafif', 'Vejetaryen', 'Glutensiz', 'Ekonomik'],
    ingredients: [
      { name: 'Nohut', amountPerServing: 90, unit: 'g', searchKeywords: ['nohut'] },
      { name: 'Domates', amountPerServing: 120, unit: 'g', searchKeywords: ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates'] },
      { name: 'Yeşil Biber', amountPerServing: 50, unit: 'g', searchKeywords: ['sivri biber', 'çarliston biber', 'yeşil biber', 'köy biberi'] },
      { name: 'Zeytinyağı', amountPerServing: 20, unit: 'ml', searchKeywords: ['zeytinyağı'] },
      { name: 'Yoğurt', amountPerServing: 100, unit: 'g', searchKeywords: ['yoğurt'] },
    ],
    steps: [
      'Nohutu önceden ıslatıp haşlayın (veya haşlanmış konserve nohut kullanın).',
      'Domates ve biberleri küçük küpler halinde doğrayın.',
      'Nohut, sebzeler ve zeytinyağını karıştırıp yanında yoğurtla servis edin.',
    ],
  },

  // AKŞAM YEMEĞİ
  {
    id: 'aksam-kiymali-makarna',
    title: 'Salçalı Kıymalı Ev Usulü Makarna ve Yoğurt',
    mealType: 'aksam',
    prepMinutes: 25,
    caloriesPerServing: 580,
    summary:
      'Kıyma ve domates salçasıyla zenginleşen, ekonomik ve herkesin sevdiği akşam sofrası.',
    tags: ['Ekonomik', 'Klasik Ev Yemeği', 'Pratik (15-20 Dk)'],
    ingredients: [
      { name: 'Dana Kıyma', amountPerServing: 100, unit: 'g', searchKeywords: ['dana kıyma', 'kıyma'] },
      { name: 'Makarna', amountPerServing: 100, unit: 'g', searchKeywords: ['makarna'] },
      { name: 'Domates Salçası', amountPerServing: 20, unit: 'g', searchKeywords: ['domates salçası', 'salça'] },
      { name: 'Kuru Soğan', amountPerServing: 50, unit: 'g', searchKeywords: ['soğan 1 kg', 'kuru soğan', 'soğan'] },
      { name: 'Yoğurt', amountPerServing: 120, unit: 'g', searchKeywords: ['yoğurt'] },
    ],
    steps: [
      'Yemeklik doğranmış soğanı yağda pembeleştirip dana kıymayı ekleyin ve suyunu salıp çekene kadar kavurun.',
      'Domates salçasını ve yarım çay bardağı sıcak suyu ekleyip 5 dakika sosu pişirin.',
      'Haşlanmış makarnayı sosa karıştırın; üzerine yoğurt ekleyerek servis edin.',
    ],
  },
  {
    id: 'aksam-firin-tavuk-patates',
    title: 'Soslu Fırın Tavuk Göğsü ve Patates',
    mealType: 'aksam',
    prepMinutes: 40,
    caloriesPerServing: 490,
    summary:
      'Tek tepside hazırlanan, yüksek proteinli ve az bulaşık çıkaran pratik akşam yemeği.',
    tags: ['Yüksek Protein', 'Klasik Ev Yemeği', 'Glutensiz', 'Tek Tencere'],
    ingredients: [
      { name: 'Tavuk Göğsü', amountPerServing: 180, unit: 'g', searchKeywords: ['tavuk göğsü', 'tavuk but', 'tavuk'] },
      { name: 'Patates', amountPerServing: 180, unit: 'g', searchKeywords: ['patates'] },
      { name: 'Domates Salçası', amountPerServing: 15, unit: 'g', searchKeywords: ['domates salçası', 'salça'] },
      { name: 'Ayçiçek Yağı', amountPerServing: 20, unit: 'ml', searchKeywords: ['ayçiçek yağı', 'zeytinyağı'] },
      { name: 'Kuru Soğan', amountPerServing: 50, unit: 'g', searchKeywords: ['soğan 1 kg', 'kuru soğan', 'soğan'] },
    ],
    steps: [
      'Patatesleri elma dilimi, tavuk göğsünü iri küpler halinde doğrayın.',
      'Salça, yağ ve yarım çay bardağı suyu çırpıp sos hazırlayın, tavuk ve patateslerle harmanlayın.',
      '200°C önceden ısıtılmış fırında yaklaşık 30-35 dakika üzeri kızarana kadar pişirin.',
    ],
  },
  {
    id: 'aksam-kiymali-patates',
    title: 'Kıymalı Patates Yemeği ve Pirinç Pilavı',
    mealType: 'aksam',
    prepMinutes: 35,
    caloriesPerServing: 560,
    summary:
      'Anne mutfağının vazgeçilmez tencere yemeği; doyurucu, bereketli ve bütçe dostu.',
    tags: ['Klasik Ev Yemeği', 'Ekonomik', 'Glutensiz', 'Tek Tencere'],
    ingredients: [
      { name: 'Dana Kıyma', amountPerServing: 90, unit: 'g', searchKeywords: ['dana kıyma', 'kıyma'] },
      { name: 'Patates', amountPerServing: 200, unit: 'g', searchKeywords: ['patates'] },
      { name: 'Kuru Soğan', amountPerServing: 60, unit: 'g', searchKeywords: ['soğan 1 kg', 'kuru soğan', 'soğan'] },
      { name: 'Domates Salçası', amountPerServing: 20, unit: 'g', searchKeywords: ['domates salçası', 'salça'] },
      { name: 'Pirinç', amountPerServing: 70, unit: 'g', searchKeywords: ['pirinç'] },
    ],
    steps: [
      'Soğanı yağda kavurup kıymayı ekleyin; ardından salçayı ilave ederek kokusunu çıkarın.',
      'Küp doğranmış patatesleri tencereye alıp üzerini geçecek kadar sıcak su ekleyin ve 20 dakika pişirin.',
      'Ayrı bir tencerede pirinç pilavını pişirip birlikte sıcak servis edin.',
    ],
  },
  {
    id: 'aksam-sebzeli-mercimek-bulgur',
    title: 'Sebzeli Yeşil Mercimekli Bulgur Pilavı ve Yoğurt',
    mealType: 'aksam',
    prepMinutes: 30,
    caloriesPerServing: 410,
    summary:
      'Et kullanmadan yüksek protein ve lif sağlayan hafif, ekonomik akşam tencere yemeği.',
    tags: ['Fit & Hafif', 'Vejetaryen', 'Ekonomik', 'Tek Tencere'],
    ingredients: [
      { name: 'Pilavlık Bulgur', amountPerServing: 80, unit: 'g', searchKeywords: ['bulgur', 'pilavlık bulgur'] },
      { name: 'Yeşil Mercimek', amountPerServing: 50, unit: 'g', searchKeywords: ['yeşil mercimek', 'mercimek'] },
      { name: 'Domates', amountPerServing: 100, unit: 'g', searchKeywords: ['domates 1 kg', 'salkım domates', 'kokteyl domates', 'pembe domates'] },
      { name: 'Kuru Soğan', amountPerServing: 50, unit: 'g', searchKeywords: ['soğan 1 kg', 'kuru soğan', 'soğan'] },
      { name: 'Yoğurt', amountPerServing: 120, unit: 'g', searchKeywords: ['yoğurt'] },
    ],
    steps: [
      'Yeşil mercimeği ayrı bir kapta 15 dakika diri kalacak şekilde haşlayıp süzün.',
      'Soğanı ve doğranmış domatesleri tencerede soteleyin, bulguru ekleyip 2 dakika kavurun.',
      'Haşlanmış mercimek ve 2 katı sıcak suyu ekleyip kısık ateşte 15 dakika pişirin; yoğurtla servis edin.',
    ],
  },
];

export function selectCuratedBlueprints(
  mealType: MealType,
  preferences: string[],
): RecipeBlueprint[] {
  const sameMeal = CURATED_RECIPES.filter((r) => r.mealType === mealType);
  if (sameMeal.length === 0) return CURATED_RECIPES.slice(0, 3);

  const scored = sameMeal.map((recipe) => {
    let score = 0;
    for (const pref of preferences) {
      if (recipe.tags.includes(pref)) {
        score += 2;
      }
    }
    return { recipe, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.recipe);
}
