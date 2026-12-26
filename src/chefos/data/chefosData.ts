/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AutomationEvent,
  BranchSnapshot,
  ChefOsState,
  DeliveryChannel,
  DietaryTag,
  IngredientStock,
  KdsStation,
  KdsTicket,
  KitchenOrder,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  OpenAccountDebt,
  RestaurantTable,
  SupplierAccount,
  SupplierLedgerEntry,
  WaiterStaff,
} from '../types/chefos';

export const CHEFOS_STORAGE_KEY = 'chefos_horeca_state_v3';

export const COURIERS = ['Emre Kaya', 'Kaan Tunç', 'Burak Sarı', 'Deniz Yılmaz'];

export const WAITERS = ['Murat K.', 'Canan Ç.', 'Ahmet D.', 'Selin A.'];

export const COMPLIMENTARY_REASONS = [
  'Müşteri Memnuniyeti',
  'Müdavim İkramı',
  'Gecikme Telafisi',
  'Yönetici İkramı',
  'Hatalı Sipariş',
] as const;

export const DEFAULT_COMMISSIONS: Record<DeliveryChannel, number> = {
  'Trendyol Yemek': 11,
  Getir: 12,
  Yemeksepeti: 10,
  'Telefon Siparişi': 0,
};

export function createBaseIngredients(): IngredientStock[] {
  return [
    { id: 'ing-et', code: 'HM-001', name: 'Dana Yaprak Döner / Et', currentQty: 18500, minQty: 6000, unit: 'gr', costPerUnit: 0.62, supplier: 'Anadolu Et Entegre', lastUpdated: '25.12.2026' },
    { id: 'ing-antrikot', code: 'HM-002', name: 'Dana Antrikot', currentQty: 9200, minQty: 4000, unit: 'gr', costPerUnit: 0.78, supplier: 'Anadolu Et Entegre', lastUpdated: '25.12.2026' },
    { id: 'ing-kiyma', code: 'HM-003', name: 'Dana-Kuzu Zırh Kıyma', currentQty: 12400, minQty: 5000, unit: 'gr', costPerUnit: 0.54, supplier: 'Anadolu Et Entegre', lastUpdated: '25.12.2026' },
    { id: 'ing-pide', code: 'HM-004', name: 'Tırnak Pide', currentQty: 140, minQty: 40, unit: 'adet', costPerUnit: 8, supplier: 'Taş Fırın Ekmek', lastUpdated: '25.12.2026' },
    { id: 'ing-tereyagi', code: 'HM-005', name: 'Trabzon Tereyağı', currentQty: 5400, minQty: 2000, unit: 'gr', costPerUnit: 0.36, supplier: 'Karadeniz Süt', lastUpdated: '25.12.2026' },
    { id: 'ing-yogurt', code: 'HM-006', name: 'Süzme Yoğurt', currentQty: 7800, minQty: 2500, unit: 'gr', costPerUnit: 0.14, supplier: 'Sütaş HORECA', lastUpdated: '25.12.2026' },
    { id: 'ing-kasar', code: 'HM-007', name: 'Taze Kaşar Peyniri', currentQty: 4600, minQty: 2500, unit: 'gr', costPerUnit: 0.32, supplier: 'Karadeniz Süt', lastUpdated: '25.12.2026' },
    { id: 'ing-domates', code: 'HM-008', name: 'Domates Sos & Salça', currentQty: 6200, minQty: 2000, unit: 'gr', costPerUnit: 0.09, supplier: 'Ege Gıda Toptan', lastUpdated: '25.12.2026' },
    { id: 'ing-humus', code: 'HM-009', name: 'Nohut & Tahin Harcı', currentQty: 3800, minQty: 1200, unit: 'gr', costPerUnit: 0.18, supplier: 'Ege Gıda Toptan', lastUpdated: '25.12.2026' },
    { id: 'ing-kunefe', code: 'HM-010', name: 'Künefe (Kadayıf & Peynir)', currentQty: 48, minQty: 15, unit: 'adet', costPerUnit: 58, supplier: 'Hatay Tatlı Evi', lastUpdated: '25.12.2026' },
    { id: 'ing-sutlac', code: 'HM-011', name: 'Fırın Sütlaç (Güveç)', currentQty: 36, minQty: 12, unit: 'adet', costPerUnit: 34, supplier: 'Saray Tatlı Atölye', lastUpdated: '25.12.2026' },
    { id: 'ing-icecek', code: 'HM-012', name: 'Kutu İçecek (330ml)', currentQty: 210, minQty: 60, unit: 'adet', costPerUnit: 18, supplier: 'İçecek Dağıtım A.Ş.', lastUpdated: '25.12.2026' },
    { id: 'ing-ayran', code: 'HM-013', name: 'Ayran (300ml)', currentQty: 165, minQty: 50, unit: 'adet', costPerUnit: 11, supplier: 'Sütaş HORECA', lastUpdated: '25.12.2026' },
    { id: 'ing-kahve', code: 'HM-014', name: 'Türk Kahvesi Çekilmiş', currentQty: 2400, minQty: 600, unit: 'gr', costPerUnit: 0.65, supplier: 'Kurukahveci Toptan', lastUpdated: '25.12.2026' },
  ];
}

export function createBaseSupplierAccounts(): SupplierAccount[] {
  return [
    {
      id: 'sup-anadolu-et',
      supplierName: 'Anadolu Et Entegre',
      phone: '0216 441 18 90',
      taxId: '0680412290',
      totalDebt: 14500,
      totalPurchased: 22500,
      totalPaid: 8000,
      lastActivity: '25.12.2026',
    },
    {
      id: 'sup-karadeniz-sut',
      supplierName: 'Karadeniz Süt',
      phone: '0216 322 44 10',
      taxId: '4910382214',
      totalDebt: 3800,
      totalPurchased: 6800,
      totalPaid: 3000,
      lastActivity: '25.12.2026',
    },
    {
      id: 'sup-sutas',
      supplierName: 'Sütaş HORECA',
      phone: '0850 222 10 40',
      taxId: '7850129940',
      totalDebt: 2400,
      totalPurchased: 2400,
      totalPaid: 0,
      lastActivity: '24.12.2026',
    },
    {
      id: 'sup-ege-gida',
      supplierName: 'Ege Gıda Toptan',
      phone: '0212 511 09 33',
      taxId: '3240981123',
      totalDebt: 1950,
      totalPurchased: 1950,
      totalPaid: 0,
      lastActivity: '24.12.2026',
    },
    {
      id: 'sup-tas-firin',
      supplierName: 'Taş Fırın Ekmek',
      phone: '0216 345 77 12',
      totalDebt: 0,
      totalPurchased: 1120,
      totalPaid: 1120,
      lastActivity: '25.12.2026',
    },
    {
      id: 'sup-hatay-tatli',
      supplierName: 'Hatay Tatlı Evi',
      phone: '0216 588 61 05',
      totalDebt: 1650,
      totalPurchased: 1650,
      totalPaid: 0,
      lastActivity: '23.12.2026',
    },
    {
      id: 'sup-icecek',
      supplierName: 'İçecek Dağıtım A.Ş.',
      phone: '0850 200 33 44',
      totalDebt: 0,
      totalPurchased: 3600,
      totalPaid: 3600,
      lastActivity: '22.12.2026',
    },
  ];
}

export function createBaseSupplierLedger(): SupplierLedgerEntry[] {
  return [
    {
      id: 'sl-1',
      date: '25.12.2026 11:20',
      supplierId: 'sup-anadolu-et',
      supplierName: 'Anadolu Et Entegre',
      type: 'Alım (Borç)',
      docNo: 'IRS-2026-412',
      description: 'Dana Yaprak Döner (+20 kg) · Dana Antrikot (+10 kg)',
      amount: 14500,
    },
    {
      id: 'sl-2',
      date: '25.12.2026 09:45',
      supplierId: 'sup-karadeniz-sut',
      supplierName: 'Karadeniz Süt',
      type: 'Kasa Ödemesi',
      docNo: 'TED-108',
      description: 'Kısmi tedarikçi cari ödemesi',
      paymentChannel: 'Nakit',
      amount: 3000,
    },
    {
      id: 'sl-3',
      date: '24.12.2026 16:10',
      supplierId: 'sup-sutas',
      supplierName: 'Sütaş HORECA',
      type: 'Alım (Borç)',
      docNo: 'IRS-2026-398',
      description: 'Süzme Yoğurt (+10 kg) · Ayran 300ml (+100 adet)',
      amount: 2400,
    },
  ];
}

export function ensureSupplierAccounts(
  existing: SupplierAccount[] | undefined,
  ingredients: IngredientStock[]
): SupplierAccount[] {
  const base = existing && existing.length > 0 ? [...existing] : createBaseSupplierAccounts();
  ingredients.forEach((ing) => {
    if (!base.some((s) => s.supplierName.toLowerCase() === ing.supplier.toLowerCase())) {
      base.push({
        id: `sup-${ing.supplier.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        supplierName: ing.supplier,
        totalDebt: 0,
        totalPurchased: 0,
        totalPaid: 0,
        lastActivity: ing.lastUpdated,
      });
    }
  });
  return base;
}

export const MENU_QR_META: Record<
  string,
  {
    description: string;
    calories: number;
    allergens: string[];
    portions: { label: string; multiplier: number }[];
  }
> = {
  'mn-corba': {
    description: 'Taş değirmen kırmızı mercimek, tereyağlı nane ve limon eşliğinde günlük sıcak servis.',
    calories: 210,
    allergens: ['Süt', 'Gluten'],
    portions: [
      { label: 'Kase', multiplier: 1 },
      { label: 'Büyük Kase', multiplier: 1.35 },
    ],
  },
  'mn-humus': {
    description: 'Sıcak toprak güveçte tahinli nohut püresi, çıtır pastırma dilimleri ve dolmalık fıstık.',
    calories: 380,
    allergens: ['Susam', 'Süt'],
    portions: [
      { label: 'Tek Porsiyon', multiplier: 1 },
      { label: 'Paylaşımlık (1.5x)', multiplier: 1.5 },
    ],
  },
  'mn-iclikofte': {
    description: 'İnce bulgur kabuğu, cevizli ve baharatlı kuzu-dana kıyma dolgulu el yapımı sıcak servis.',
    calories: 440,
    allergens: ['Gluten', 'Ceviz'],
    portions: [
      { label: '2 Adet', multiplier: 1 },
      { label: '4 Adet', multiplier: 1.9 },
    ],
  },
  'mn-iskender': {
    description: 'Yaprak dana döner, çıtır tırnak pide küpleri, özel domates sosu, süzme yoğurt ve kızgın Trabzon tereyağı.',
    calories: 785,
    allergens: ['Gluten', 'Süt'],
    portions: [
      { label: '1 Porsiyon', multiplier: 1 },
      { label: '1.5 Porsiyon', multiplier: 1.4 },
      { label: 'Duble (2x)', multiplier: 1.85 },
    ],
  },
  'mn-adana': {
    description: 'Zırh kıyması, kapya biber ve özel baharatlarla meşe kömüründe pişirilen klasik Adana kebap.',
    calories: 640,
    allergens: ['Gluten'],
    portions: [
      { label: '1 Porsiyon', multiplier: 1 },
      { label: '1.5 Porsiyon', multiplier: 1.4 },
      { label: 'Duble (2x)', multiplier: 1.8 },
    ],
  },
  'mn-beyti': {
    description: 'Lavaş içine sarılı zırh kebabı, özel domates sosu, sarımsaklı yoğurt ve eritilmiş tereyağı.',
    calories: 720,
    allergens: ['Gluten', 'Süt'],
    portions: [
      { label: '1 Porsiyon', multiplier: 1 },
      { label: '1.5 Porsiyon', multiplier: 1.4 },
    ],
  },
  'mn-karisik': {
    description: 'Dana antrikot dilimleri, Adana kebap, köfte, közlenmiş biber-domates ve sıcak lavaş tabağı.',
    calories: 1080,
    allergens: ['Gluten', 'Süt'],
    portions: [
      { label: '1 Kişilik', multiplier: 1 },
      { label: '2 Kişilik Tepsi', multiplier: 1.85 },
    ],
  },
  'mn-antrikot': {
    description: '28 gün dinlendirilmiş 240 gr dana antrikot, baharatlı tereyağı, ızgara kuşkonmaz ve deniz tuzu.',
    calories: 690,
    allergens: ['Süt'],
    portions: [
      { label: '240 gr Standart', multiplier: 1 },
      { label: '350 gr Şef Kesim', multiplier: 1.4 },
    ],
  },
  'mn-pide': {
    description: 'Taş fırında kızarmış çıtır hamur üzerinde kavurma parçaları, taze kaşar peyniri ve tereyağı.',
    calories: 820,
    allergens: ['Gluten', 'Süt'],
    portions: [
      { label: 'Tek Porsiyon', multiplier: 1 },
      { label: '1.5 Porsiyon', multiplier: 1.35 },
    ],
  },
  'mn-kasarli-kofte': {
    description: 'İçi eriyen taze kaşar dolgulu ızgara kasap köfte, közlenmiş sebze ve tırnak pide ile.',
    calories: 615,
    allergens: ['Gluten', 'Süt'],
    portions: [
      { label: '1 Porsiyon (5 Adet)', multiplier: 1 },
      { label: '1.5 Porsiyon (8 Adet)', multiplier: 1.4 },
    ],
  },
  'mn-ayran': {
    description: 'Günlük çiftlik yoğurdundan hazırlanan bol köpüklü geleneksel soğuk ayran (300 ml).',
    calories: 115,
    allergens: ['Süt'],
    portions: [
      { label: 'Standart (300ml)', multiplier: 1 },
      { label: 'Bakır Kupa (500ml)', multiplier: 1.4 },
    ],
  },
  'mn-kola': {
    description: 'Soğuk servis edilen kutu Coca-Cola, dilim limon ve isteğe bağlı buz ile (330 ml).',
    calories: 139,
    allergens: [],
    portions: [{ label: 'Kutu (330ml)', multiplier: 1 }],
  },
  'mn-salgam': {
    description: 'Adana usulü mor havuç fermente şalgam suyu; acılı veya acısız servis seçeneği.',
    calories: 32,
    allergens: ['Gluten (İz)'],
    portions: [
      { label: 'Bardak (300ml)', multiplier: 1 },
      { label: 'Sürahi (1 Lt)', multiplier: 2.6 },
    ],
  },
  'mn-kahve': {
    description: 'Bakır cezvede köz tadında ağır ateşte pişirilen taze çekilmiş Türk kahvesi ve lokum.',
    calories: 18,
    allergens: [],
    portions: [
      { label: 'Tek Fincan', multiplier: 1 },
      { label: 'Duble Fincan', multiplier: 1.6 },
    ],
  },
  'mn-kunefe': {
    description: 'Sıcak bakır tavada Hatay tel kadayıfı, eriyen tuzsuz peynir, hafif şerbet ve bol Antep fıstığı.',
    calories: 560,
    allergens: ['Gluten', 'Süt', 'Antep Fıstığı'],
    portions: [
      { label: '1 Porsiyon', multiplier: 1 },
      { label: 'Paylaşımlık (1.5x)', multiplier: 1.45 },
    ],
  },
  'mn-sutlac': {
    description: 'Taş fırında üstü karamelize edilmiş günlük süt, pirinç ve kavrulmuş fındık serpmeli sütlaç.',
    calories: 340,
    allergens: ['Süt', 'Fındık'],
    portions: [{ label: 'Güveç Porsiyon', multiplier: 1 }],
  },
  'mn-burger': {
    description: '180 gr el yapımı dana köfte, karamelize soğan, eritilmiş cheddar peyniri, turşu ve ev yapımı brioche ekmeği.',
    calories: 760,
    allergens: ['Gluten', 'Süt', 'Yumurta'],
    portions: [
      { label: 'Tek Köfte (180 gr)', multiplier: 1 },
      { label: 'Double (360 gr)', multiplier: 1.45 },
    ],
  },
  'mn-patates': {
    description: 'Çıtır dışı yumuşak içi kalın kesim baharatlı patates kızartması, özel sarımsaklı mayo ve ketçap ile.',
    calories: 390,
    allergens: ['Yumurta'],
    portions: [
      { label: 'Standart Sepet', multiplier: 1 },
      { label: 'Büyük Paylaşım', multiplier: 1.5 },
    ],
  },
  'mn-cay': {
    description: 'Taze demlenmiş Karadeniz siyah çayı; ince belli cam bardak veya kupa seçeneğiyle.',
    calories: 2,
    allergens: [],
    portions: [
      { label: 'İnce Belli', multiplier: 1 },
      { label: 'Kupa Bardak', multiplier: 1.6 },
    ],
  },
};

export const GRILL_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-pisme',
    title: 'Pişme Derecesi',
    required: true,
    multiSelect: false,
    options: [
      { label: 'Az', extraPrice: 0 },
      { label: 'Orta', extraPrice: 0 },
      { label: 'Çok', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-icecek',
    title: 'İçecek Seçimi (Yanında Avantajlı)',
    required: false,
    multiSelect: false,
    options: [
      { label: 'İçeceksiz', extraPrice: 0 },
      { label: 'Yayık Ayran', extraPrice: 40 },
      { label: 'Coca-Cola', extraPrice: 55 },
      { label: 'Adana Şalgam', extraPrice: 35 },
    ],
  },
  {
    id: 'mg-ekstra',
    title: 'Ücretli Ekstra Özellikler',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Ekstra Kaşar', extraPrice: 50 },
      { label: 'Bol Tereyağı Sos', extraPrice: 35 },
      { label: 'Közlenmiş Biber & Domates', extraPrice: 40 },
    ],
  },
];

export const PIDE_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-icecek',
    title: 'İçecek Seçimi',
    required: false,
    multiSelect: false,
    options: [
      { label: 'İçeceksiz', extraPrice: 0 },
      { label: 'Yayık Ayran', extraPrice: 40 },
      { label: 'Coca-Cola', extraPrice: 55 },
    ],
  },
  {
    id: 'mg-ekstra',
    title: 'Ücretli Ekstra Özellikler',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Ekstra Kaşar', extraPrice: 50 },
      { label: 'Yumurta Kırma', extraPrice: 25 },
      { label: 'Bol Tereyağı', extraPrice: 30 },
    ],
  },
];

export const PRODUCT_SMART_OPTIONS: Record<string, string[]> = {
  // Çorba & Başlangıçlar
  'mn-corba': [
    'Limonlu',
    'Kıtır Ekmekli',
    'Ekmeksiz',
    'Pul Biberli',
    'Naneli',
    'Tereyağ Soslu',
    'Az Tuzlu',
    'Önce Gelsin',
  ],
  'mn-humus': [
    'Pastırmalı',
    'Pastırmasız',
    'Bol Tereyağlı',
    'Acılı',
    'Sıcak Servis',
    'Ekstra Lavaş',
    'Önce Gelsin',
  ],
  'mn-iclikofte': [
    'Kızartma',
    'Haşlama',
    'Limonlu',
    'Acılı',
    'Önce Gelsin',
  ],
  'mn-patates': [
    'Çıtır',
    'Tuzsuz',
    'Baharatlı',
    'Ketçaplı',
    'Mayonezli',
    'Sarımsaklı Soslu',
    'Ortaya Servis',
  ],

  // Kebaplar & Ana Yemekler
  'mn-iskender': [
    'Bol Tereyağlı',
    'Az Tereyağlı',
    'Bol Soslu',
    'Az Soslu',
    'Yoğurtsuz',
    'Ekstra Yoğurt',
    'Pidesi Az',
    'Önce Gelsin',
  ],
  'mn-adana': [
    'Az Pişmiş',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Acılı',
    'Az Acılı',
    'Soğansız',
    'Sumaklı Soğanlı',
    'Lavaşlı',
    'Önce Gelsin',
  ],
  'mn-beyti': [
    'Az Pişmiş',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Bol Soslu',
    'Yoğurtsuz',
    'Acılı',
    'Soğansız',
    'Önce Gelsin',
  ],
  'mn-karisik': [
    'Az Pişmiş',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Acılı',
    'Acısız',
    'Soğansız',
    'Köz Biberli',
    'Ortaya Servis',
  ],
  'mn-antrikot': [
    'Az Pişmiş',
    'Orta Az',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Az Tuzlu',
    'Tuzsuz',
    'Baharatlı',
    'Sossuz',
  ],
  'mn-pide': [
    'Çıtır Hamur',
    'Yumuşak Hamur',
    'Bol Kaşarlı',
    'Yumurtalı',
    'Acılı',
    'Soğansız',
    'Dilimlenmiş',
    'Tereyağlı',
  ],
  'mn-kasarli-kofte': [
    'Az Pişmiş',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Acılı',
    'Soğansız',
    'Pilavsız',
    'Ekmeksiz',
    'Önce Gelsin',
  ],
  'mn-burger': [
    'Az Pişmiş',
    'Orta Pişmiş',
    'Çok Pişmiş',
    'Soğansız',
    'Turşusuz',
    'Sossuz',
    'Acılı',
    'İkiye Bölünsün',
  ],

  // Sıcak İçecekler (şeker / süt / dem tercihleri)
  'mn-kahve': [
    'Sade',
    'Az Şekerli',
    'Orta Şekerli',
    'Şekerli',
    'Çifte Kavrulmuş',
    'Sütlü',
    'Su İle',
    'Yemek Sonrası',
  ],
  'mn-cay': [
    'Demli',
    'Orta Demli',
    'Açık',
    'İnce Belli',
    'Kupa Bardak',
    'Limonlu',
    'Şekersiz',
    'Yemek Sonrası',
  ],

  // Soğuk İçecekler (buz / soğukluk / servis tercihleri)
  'mn-ayran': [
    'Soğuk',
    'Az Soğuk',
    'Bol Tuzlu',
    'Az Tuzlu',
    'Tuzsuz',
    'Naneli',
    'Bardakta',
    'Önce Gelsin',
  ],
  'mn-kola': [
    'Buzlu',
    'Buzsuz',
    'Soğuk',
    'Limonlu',
    'Bardak İle',
    'Pipetli',
    'Önce Gelsin',
  ],
  'mn-salgam': [
    'Acılı',
    'Acısız',
    'Buzlu',
    'Buzsuz',
    'Soğuk',
    'Bardakta',
    'Önce Gelsin',
  ],

  // Tatlılar (sunum / şerbet / eşlikçi tercihleri)
  'mn-kunefe': [
    'Bol Fıstıklı',
    'Kaymaklı',
    'Dondurmalı',
    'Az Şerbetli',
    'Bol Şerbetli',
    'Sıcak Servis',
    'Yemek Sonrası',
  ],
  'mn-sutlac': [
    'Bol Fındıklı',
    'Fındıksız',
    'Tarçınlı',
    'Tarçınsız',
    'Soğuk Servis',
    'Yemek Sonrası',
  ],
};

export const ISKENDER_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-iskender-sos',
    title: 'Tereyağı & Sos Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Bol Tereyağlı', extraPrice: 0 },
      { label: 'Az Tereyağlı', extraPrice: 0 },
      { label: 'Bol Soslu', extraPrice: 0 },
      { label: 'Az Soslu', extraPrice: 0 },
      { label: 'Yoğurtsuz', extraPrice: 0 },
      { label: 'Pidesi Az', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-iskender-ekstra',
    title: 'Ücretli Ekstra Özellikler',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Ekstra Yoğurt', extraPrice: 30 },
      { label: 'Közlenmiş Biber & Domates', extraPrice: 40 },
    ],
  },
];

export const HOT_COFFEE_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-seker',
    title: 'Şeker Tercihi',
    required: true,
    multiSelect: false,
    options: [
      { label: 'Sade', extraPrice: 0 },
      { label: 'Az Şekerli', extraPrice: 0 },
      { label: 'Orta Şekerli', extraPrice: 0 },
      { label: 'Şekerli', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-kahve-hazirlik',
    title: 'Hazırlık & Sunum',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Çifte Kavrulmuş', extraPrice: 0 },
      { label: 'Sütlü', extraPrice: 10 },
      { label: 'Su İle', extraPrice: 0 },
      { label: 'Yemek Sonrası', extraPrice: 0 },
    ],
  },
];

export const TEA_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-dem',
    title: 'Dem Tercihi',
    required: false,
    multiSelect: false,
    options: [
      { label: 'Açık', extraPrice: 0 },
      { label: 'Orta Demli', extraPrice: 0 },
      { label: 'Demli', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-cay-sunum',
    title: 'Sunum Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'İnce Belli', extraPrice: 0 },
      { label: 'Limonlu', extraPrice: 0 },
      { label: 'Şekersiz', extraPrice: 0 },
      { label: 'Yemek Sonrası', extraPrice: 0 },
    ],
  },
];

export const COLD_DRINK_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-buz',
    title: 'Buz & Servis Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Buzlu', extraPrice: 0 },
      { label: 'Buzsuz', extraPrice: 0 },
      { label: 'Limonlu', extraPrice: 0 },
      { label: 'Bardak İle', extraPrice: 0 },
      { label: 'Pipetli', extraPrice: 0 },
    ],
  },
];

export const AYRAN_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-ayran',
    title: 'Soğukluk & Tuz Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Soğuk', extraPrice: 0 },
      { label: 'Az Soğuk', extraPrice: 0 },
      { label: 'Bol Tuzlu', extraPrice: 0 },
      { label: 'Tuzsuz', extraPrice: 0 },
      { label: 'Naneli', extraPrice: 0 },
    ],
  },
];

export const SALGAM_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-salgam-aci',
    title: 'Acı Tercihi',
    required: true,
    multiSelect: false,
    options: [
      { label: 'Acılı', extraPrice: 0 },
      { label: 'Acısız', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-salgam-buz',
    title: 'Buz & Servis',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Buzlu', extraPrice: 0 },
      { label: 'Buzsuz', extraPrice: 0 },
      { label: 'Bardakta', extraPrice: 0 },
    ],
  },
];

export const KUNEFE_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-serbet',
    title: 'Şerbet Tercihi',
    required: false,
    multiSelect: false,
    options: [
      { label: 'Az Şerbetli', extraPrice: 0 },
      { label: 'Normal Şerbetli', extraPrice: 0 },
      { label: 'Bol Şerbetli', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-tatli-sunum',
    title: 'Sunum & Ekstralar',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Sıcak Servis', extraPrice: 0 },
      { label: 'Yemek Sonrası', extraPrice: 0 },
      { label: 'Ekstra Kaymak', extraPrice: 45 },
      { label: 'Maraş Dondurma', extraPrice: 40 },
      { label: 'Bol Antep Fıstığı', extraPrice: 35 },
    ],
  },
];

export const SUTLAC_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-sutlac',
    title: 'Sunum Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Bol Fındıklı', extraPrice: 0 },
      { label: 'Fındıksız', extraPrice: 0 },
      { label: 'Tarçınlı', extraPrice: 0 },
      { label: 'Tarçınsız', extraPrice: 0 },
      { label: 'Soğuk Servis', extraPrice: 0 },
    ],
  },
];

export const SOUP_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-corba',
    title: 'Çorba Servis Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Limonlu', extraPrice: 0 },
      { label: 'Kıtır Ekmekli', extraPrice: 0 },
      { label: 'Ekmeksiz', extraPrice: 0 },
      { label: 'Pul Biberli', extraPrice: 0 },
      { label: 'Naneli', extraPrice: 0 },
      { label: 'Tereyağ Soslu', extraPrice: 0 },
      { label: 'Önce Gelsin', extraPrice: 0 },
    ],
  },
];

export const HUMUS_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-humus',
    title: 'Hazırlık & Servis',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Pastırmalı', extraPrice: 0 },
      { label: 'Pastırmasız', extraPrice: 0 },
      { label: 'Acılı', extraPrice: 0 },
      { label: 'Bol Tereyağlı', extraPrice: 0 },
      { label: 'Ekstra Lavaş', extraPrice: 20 },
      { label: 'Önce Gelsin', extraPrice: 0 },
    ],
  },
];

export const ICLIKOFTE_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-icli',
    title: 'Pişirme Usulü',
    required: true,
    multiSelect: false,
    options: [
      { label: 'Kızartma', extraPrice: 0 },
      { label: 'Haşlama', extraPrice: 0 },
    ],
  },
  {
    id: 'mg-icli-servis',
    title: 'Servis Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Limonlu', extraPrice: 0 },
      { label: 'Acılı', extraPrice: 0 },
      { label: 'Önce Gelsin', extraPrice: 0 },
    ],
  },
];

export const FRIES_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mg-patates',
    title: 'Baharat & Sos Tercihi',
    required: false,
    multiSelect: true,
    options: [
      { label: 'Çıtır', extraPrice: 0 },
      { label: 'Tuzsuz', extraPrice: 0 },
      { label: 'Baharatlı', extraPrice: 0 },
      { label: 'Ketçaplı', extraPrice: 0 },
      { label: 'Mayonezli', extraPrice: 0 },
      { label: 'Sarımsaklı Soslu', extraPrice: 0 },
    ],
  },
];

const PRODUCT_MODIFIER_GROUPS_MAP: Record<string, ModifierGroup[]> = {
  'mn-corba': SOUP_MODIFIER_GROUPS,
  'mn-humus': HUMUS_MODIFIER_GROUPS,
  'mn-iclikofte': ICLIKOFTE_MODIFIER_GROUPS,
  'mn-patates': FRIES_MODIFIER_GROUPS,
  'mn-iskender': ISKENDER_MODIFIER_GROUPS,
  'mn-pide': PIDE_MODIFIER_GROUPS,
  'mn-kahve': HOT_COFFEE_MODIFIER_GROUPS,
  'mn-cay': TEA_MODIFIER_GROUPS,
  'mn-ayran': AYRAN_MODIFIER_GROUPS,
  'mn-kola': COLD_DRINK_MODIFIER_GROUPS,
  'mn-salgam': SALGAM_MODIFIER_GROUPS,
  'mn-kunefe': KUNEFE_MODIFIER_GROUPS,
  'mn-sutlac': SUTLAC_MODIFIER_GROUPS,
};

export function getSmartOptionsForItem(item?: MenuItem | null): string[] {
  if (!item) return [];
  if (PRODUCT_SMART_OPTIONS[item.id]) return PRODUCT_SMART_OPTIONS[item.id];
  if (item.category === 'İçecekler') return ['Soğuk', 'Buzlu', 'Buzsuz', 'Önce Gelsin'];
  if (item.category === 'Tatlılar') return ['Sıcak Servis', 'Soğuk Servis', 'Az Şerbetli', 'Yemek Sonrası'];
  if (item.category === 'Başlangıçlar') return ['Az Tuzlu', 'Acılı', 'Önce Gelsin', 'Ortaya Servis'];
  return ['Az Pişmiş', 'Orta Pişmiş', 'Çok Pişmiş', 'Acılı', 'Soğansız', 'Önce Gelsin'];
}

export function getOptionGroupTitle(item?: MenuItem | null): string {
  if (!item) return 'Hazırlık & Servis Tercihi';
  if (item.id === 'mn-kahve') return 'Şeker & Dem Tercihi';
  if (item.id === 'mn-cay') return 'Dem & Sunum Tercihi';
  if (item.id === 'mn-ayran') return 'Soğukluk & Tuz Tercihi';
  if (item.id === 'mn-salgam') return 'Acı & Servis Tercihi';
  if (item.category === 'İçecekler') return 'Buz & Servis Tercihi';
  if (item.category === 'Tatlılar') return 'Sunum & Şerbet Tercihi';
  if (item.category === 'Başlangıçlar') return 'Hazırlık & Servis Tercihi';
  return 'Pişme & Malzeme Tercihi';
}

export const DEFAULT_UPSELL_BY_ITEM: Record<string, string[]> = {
  'mn-iskender': ['mn-kunefe', 'mn-ayran', 'mn-patates'],
  'mn-adana': ['mn-salgam', 'mn-kunefe', 'mn-humus'],
  'mn-beyti': ['mn-ayran', 'mn-kunefe', 'mn-humus'],
  'mn-karisik': ['mn-kunefe', 'mn-ayran', 'mn-humus'],
  'mn-antrikot': ['mn-patates', 'mn-kunefe', 'mn-kola'],
  'mn-burger': ['mn-patates', 'mn-kola', 'mn-kunefe'],
  'mn-pide': ['mn-ayran', 'mn-salgam', 'mn-sutlac'],
  'mn-kasarli-kofte': ['mn-patates', 'mn-ayran', 'mn-sutlac'],
};

const EXTRA_SEED_ITEMS: MenuItem[] = [
  {
    id: 'mn-burger',
    code: 'AY-04',
    name: 'Şef Burger',
    category: 'Ana Yemekler',
    price: 365,
    vatRate: 10,
    availableOptions: PRODUCT_SMART_OPTIONS['mn-burger'],
    recipe: [
      { ingredientId: 'ing-kiyma', qty: 180 },
      { ingredientId: 'ing-kasar', qty: 40 },
      { ingredientId: 'ing-pide', qty: 1 },
    ],
  },
  {
    id: 'mn-patates',
    code: 'BS-04',
    name: 'Çıtır Patates Kızartması',
    category: 'Başlangıçlar',
    price: 110,
    vatRate: 10,
    availableOptions: PRODUCT_SMART_OPTIONS['mn-patates'],
    recipe: [{ ingredientId: 'ing-tereyagi', qty: 15 }],
  },
  {
    id: 'mn-cay',
    code: 'IC-05',
    name: 'Demli Çay',
    category: 'İçecekler',
    price: 25,
    vatRate: 10,
    availableOptions: PRODUCT_SMART_OPTIONS['mn-cay'],
    recipe: [],
  },
];

export const WAITER_STAFF_LIST: WaiterStaff[] = [
  { id: 'ws-1', name: 'Ahmet Garson', pin: '1234', role: 'Kıdemli Garson' },
  { id: 'ws-2', name: 'Murat K.', pin: '2345', role: 'Salon Sorumlusu' },
  { id: 'ws-3', name: 'Canan Ç.', pin: '3456', role: 'Bahçe Sorumlusu' },
  { id: 'ws-4', name: 'Selin A.', pin: '4567', role: 'Servis Personeli' },
];

export function enrichMenuItems(items: MenuItem[]): MenuItem[] {
  const merged = [...items];
  EXTRA_SEED_ITEMS.forEach((extra) => {
    if (!merged.some((m) => m.id === extra.id)) {
      merged.push(extra);
    }
  });

  return merged.map((m) => {
    const meta = MENU_QR_META[m.id];
    const smartOptions = PRODUCT_SMART_OPTIONS[m.id] ?? getSmartOptionsForItem(m);
    const smartModifiers =
      PRODUCT_MODIFIER_GROUPS_MAP[m.id] ??
      (m.category === 'Kebaplar' ||
      m.id === 'mn-antrikot' ||
      m.id === 'mn-kasarli-kofte' ||
      m.id === 'mn-burger'
        ? GRILL_MODIFIER_GROUPS
        : undefined);
    const autoUpsell =
      m.upsellIds ??
      DEFAULT_UPSELL_BY_ITEM[m.id] ??
      (m.category === 'Kebaplar' || m.category === 'Ana Yemekler'
        ? ['mn-kunefe', 'mn-ayran', 'mn-patates']
        : undefined);

    return {
      ...m,
      soldOut: m.soldOut ?? false,
      description: m.description ?? meta?.description ?? 'ChefOS mutfağından taze hazırlanır.',
      calories: m.calories ?? meta?.calories ?? 350,
      allergens: m.allergens ?? meta?.allergens ?? [],
      portions: meta?.portions ?? m.portions ?? [{ label: '1 Porsiyon', multiplier: 1 }],
      availableOptions: smartOptions,
      modifierGroups: smartModifiers,
      upsellIds: autoUpsell,
    };
  });
}

export function enrichOpenAccounts(accounts: OpenAccountDebt[]): OpenAccountDebt[] {
  const merged = [...accounts];
  const seedWallets: OpenAccountDebt[] = [
    {
      id: 'oa-wallet-1',
      customerName: 'Ayşe Demir - Tekno Plaza',
      phone: '0532 884 19 02',
      note: 'Kurumsal öğle cüzdan kartı',
      totalDebt: 0,
      walletBalance: 2000,
      cardCode: 'CHEF-1001',
      lastVisit: '25.12.2026',
    },
    {
      id: 'oa-wallet-2',
      customerName: 'Kemal Arslan - Finans Kule',
      phone: '0533 612 90 44',
      note: 'Ön ödemeli personel bakiye kartı',
      totalDebt: 0,
      walletBalance: 1450,
      cardCode: 'CHEF-1002',
      lastVisit: '24.12.2026',
    },
  ];
  seedWallets.forEach((sw) => {
    if (!merged.some((a) => a.id === sw.id)) {
      merged.push(sw);
    }
  });
  return merged.map((a) => ({
    ...a,
    walletBalance: a.walletBalance ?? 0,
  }));
}

export function createMenuItems(): MenuItem[] {
  const base: MenuItem[] = [
    // Başlangıçlar
    {
      id: 'mn-corba',
      code: 'BS-01',
      name: 'Süzme Mercimek Çorbası',
      category: 'Başlangıçlar',
      price: 115,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-corba'],
      recipe: [
        { ingredientId: 'ing-tereyagi', qty: 15 },
        { ingredientId: 'ing-domates', qty: 40 },
      ],
    },
    {
      id: 'mn-humus',
      code: 'BS-02',
      name: 'Sıcak Pastırmalı Humus',
      category: 'Başlangıçlar',
      price: 165,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-humus'],
      recipe: [
        { ingredientId: 'ing-humus', qty: 160 },
        { ingredientId: 'ing-tereyagi', qty: 25 },
      ],
    },
    {
      id: 'mn-iclikofte',
      code: 'BS-03',
      name: 'İçli Köfte (2 Adet)',
      category: 'Başlangıçlar',
      price: 185,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-iclikofte'],
      recipe: [{ ingredientId: 'ing-kiyma', qty: 80 }],
    },
    // Kebaplar
    {
      id: 'mn-iskender',
      code: 'KB-01',
      name: 'İskender Kebap',
      category: 'Kebaplar',
      price: 420,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-iskender'],
      recipe: [
        { ingredientId: 'ing-et', qty: 150 },
        { ingredientId: 'ing-pide', qty: 1 },
        { ingredientId: 'ing-tereyagi', qty: 50 },
        { ingredientId: 'ing-yogurt', qty: 40 },
        { ingredientId: 'ing-domates', qty: 30 },
      ],
    },
    {
      id: 'mn-adana',
      code: 'KB-02',
      name: 'Adana Kebap',
      category: 'Kebaplar',
      price: 380,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-adana'],
      recipe: [
        { ingredientId: 'ing-kiyma', qty: 180 },
        { ingredientId: 'ing-pide', qty: 1 },
        { ingredientId: 'ing-domates', qty: 30 },
      ],
    },
    {
      id: 'mn-beyti',
      code: 'KB-03',
      name: 'Beyti Sarma',
      category: 'Kebaplar',
      price: 410,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-beyti'],
      recipe: [
        { ingredientId: 'ing-kiyma', qty: 160 },
        { ingredientId: 'ing-pide', qty: 1 },
        { ingredientId: 'ing-yogurt', qty: 50 },
        { ingredientId: 'ing-tereyagi', qty: 35 },
      ],
    },
    {
      id: 'mn-karisik',
      code: 'KB-04',
      name: 'Şefin Karışık Izgara',
      category: 'Kebaplar',
      price: 690,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-karisik'],
      recipe: [
        { ingredientId: 'ing-antrikot', qty: 160 },
        { ingredientId: 'ing-kiyma', qty: 140 },
        { ingredientId: 'ing-pide', qty: 1 },
        { ingredientId: 'ing-tereyagi', qty: 30 },
      ],
    },
    // Ana Yemekler
    {
      id: 'mn-antrikot',
      code: 'AY-01',
      name: 'Dana Antrikot Izgara',
      category: 'Ana Yemekler',
      price: 620,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-antrikot'],
      recipe: [
        { ingredientId: 'ing-antrikot', qty: 240 },
        { ingredientId: 'ing-tereyagi', qty: 30 },
      ],
    },
    {
      id: 'mn-pide',
      code: 'AY-02',
      name: 'Kavurmalı Kaşarlı Pide',
      category: 'Ana Yemekler',
      price: 340,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-pide'],
      recipe: [
        { ingredientId: 'ing-et', qty: 100 },
        { ingredientId: 'ing-kasar', qty: 90 },
        { ingredientId: 'ing-pide', qty: 1 },
        { ingredientId: 'ing-tereyagi', qty: 25 },
      ],
    },
    {
      id: 'mn-kasarli-kofte',
      code: 'AY-03',
      name: 'Kaşarlı Kasap Köfte',
      category: 'Ana Yemekler',
      price: 350,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-kasarli-kofte'],
      recipe: [
        { ingredientId: 'ing-kiyma', qty: 170 },
        { ingredientId: 'ing-kasar', qty: 50 },
        { ingredientId: 'ing-pide', qty: 1 },
      ],
    },
    // İçecekler
    {
      id: 'mn-ayran',
      code: 'IC-01',
      name: 'Ayran (300ml)',
      category: 'İçecekler',
      price: 50,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-ayran'],
      recipe: [{ ingredientId: 'ing-ayran', qty: 1 }],
    },
    {
      id: 'mn-kola',
      code: 'IC-02',
      name: 'Coca-Cola (330ml)',
      category: 'İçecekler',
      price: 65,
      vatRate: 20,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-kola'],
      recipe: [{ ingredientId: 'ing-icecek', qty: 1 }],
    },
    {
      id: 'mn-salgam',
      code: 'IC-03',
      name: 'Adana Şalgam Suyu',
      category: 'İçecekler',
      price: 45,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-salgam'],
      recipe: [{ ingredientId: 'ing-icecek', qty: 1 }],
    },
    {
      id: 'mn-kahve',
      code: 'IC-04',
      name: 'Türk Kahvesi',
      category: 'İçecekler',
      price: 70,
      vatRate: 1,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-kahve'],
      recipe: [{ ingredientId: 'ing-kahve', qty: 8 }],
    },
    // Tatlılar
    {
      id: 'mn-kunefe',
      code: 'TT-01',
      name: 'Hatay Künefe',
      category: 'Tatlılar',
      price: 220,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-kunefe'],
      recipe: [
        { ingredientId: 'ing-kunefe', qty: 1 },
        { ingredientId: 'ing-kasar', qty: 30 },
        { ingredientId: 'ing-tereyagi', qty: 20 },
      ],
    },
    {
      id: 'mn-sutlac',
      code: 'TT-02',
      name: 'Fırın Sütlaç',
      category: 'Tatlılar',
      price: 140,
      vatRate: 10,
      availableOptions: PRODUCT_SMART_OPTIONS['mn-sutlac'],
      recipe: [{ ingredientId: 'ing-sutlac', qty: 1 }],
    },
  ];
  return enrichMenuItems(base);
}

function makeBaseTables(): RestaurantTable[] {
  const now = Date.now();
  return [
    // SALON (8 Tables)
    { id: 's-1', name: 'Salon 1', zone: 'Salon', seats: 4, status: 'empty', waiter: 'Murat K.', guestCount: 0, items: [] },
    {
      id: 's-2', name: 'Salon 2', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Murat K.', openedAt: now - 14 * 60000, guestCount: 3, customerNote: 'Ahmet Bey - Müdavim',
      items: [
        { id: 'i-s2-1', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 2, unitPrice: 420, vatRate: 10, options: ['Bol tereyağlı'], sentToKds: true },
        { id: 'i-s2-2', menuItemId: 'mn-ayran', name: 'Ayran (300ml)', category: 'İçecekler', qty: 2, unitPrice: 50, vatRate: 10, options: [], sentToKds: true },
        { id: 'i-s2-3', menuItemId: 'mn-kunefe', name: 'Hatay Künefe', category: 'Tatlılar', qty: 1, unitPrice: 220, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    {
      id: 's-3', name: 'Salon 3', zone: 'Salon', seats: 6, status: 'bill_requested', waiter: 'Canan Ç.', openedAt: now - 48 * 60000, guestCount: 5, customerNote: 'Yılmaz Ailesi - POS/Nakit parçalı',
      items: [
        { id: 'i-s3-1', menuItemId: 'mn-karisik', name: 'Şefin Karışık Izgara', category: 'Kebaplar', qty: 2, unitPrice: 690, vatRate: 10, options: ['Orta pişmiş'], sentToKds: true },
        { id: 'i-s3-2', menuItemId: 'mn-humus', name: 'Sıcak Pastırmalı Humus', category: 'Başlangıçlar', qty: 1, unitPrice: 165, vatRate: 10, options: [], sentToKds: true },
        { id: 'i-s3-3', menuItemId: 'mn-salgam', name: 'Adana Şalgam Suyu', category: 'İçecekler', qty: 4, unitPrice: 45, vatRate: 10, options: ['Acılı'], sentToKds: true },
        { id: 'i-s3-4', menuItemId: 'mn-sutlac', name: 'Fırın Sütlaç', category: 'Tatlılar', qty: 2, unitPrice: 140, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    {
      id: 's-4', name: 'Salon 4', zone: 'Salon', seats: 4, status: 'delayed', waiter: 'Ahmet D.', openedAt: now - 23 * 60000, guestCount: 2, customerNote: 'Öncelikli servis - sipariş gecikti',
      items: [
        { id: 'i-s4-1', menuItemId: 'mn-antrikot', name: 'Dana Antrikot Izgara', category: 'Ana Yemekler', qty: 2, unitPrice: 620, vatRate: 10, options: ['Az pişmiş'], sentToKds: true },
        { id: 'i-s4-2', menuItemId: 'mn-kola', name: 'Coca-Cola (330ml)', category: 'İçecekler', qty: 2, unitPrice: 65, vatRate: 20, options: ['Buzsuz'], sentToKds: true },
      ],
    },
    {
      id: 's-5', name: 'Salon 5', zone: 'Salon', seats: 2, status: 'occupied', waiter: 'Selin A.', openedAt: now - 9 * 60000, guestCount: 2,
      items: [
        { id: 'i-s5-1', menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', category: 'Ana Yemekler', qty: 2, unitPrice: 340, vatRate: 10, options: ['Soğansız'], sentToKds: true },
        { id: 'i-s5-2', menuItemId: 'mn-ayran', name: 'Ayran (300ml)', category: 'İçecekler', qty: 2, unitPrice: 50, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    { id: 's-6', name: 'Salon 6', zone: 'Salon', seats: 4, status: 'empty', waiter: 'Selin A.', guestCount: 0, items: [] },
    {
      id: 's-7', name: 'Salon 7', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Murat K.', openedAt: now - 12 * 60000, guestCount: 4,
      items: [
        { id: 'i-s7-1', menuItemId: 'mn-adana', name: 'Adana Kebap', category: 'Kebaplar', qty: 3, unitPrice: 380, vatRate: 10, options: ['Acılı'], sentToKds: true },
        { id: 'i-s7-2', menuItemId: 'mn-corba', name: 'Süzme Mercimek Çorbası', category: 'Başlangıçlar', qty: 2, unitPrice: 115, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    { id: 's-8', name: 'Salon 8', zone: 'Salon', seats: 8, status: 'empty', waiter: 'Canan Ç.', guestCount: 0, items: [] },

    // BAHÇE (6 Tables)
    {
      id: 'b-1', name: 'Bahçe 1', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Canan Ç.', openedAt: now - 18 * 60000, guestCount: 3,
      items: [
        { id: 'i-b1-1', menuItemId: 'mn-beyti', name: 'Beyti Sarma', category: 'Kebaplar', qty: 2, unitPrice: 410, vatRate: 10, options: ['Bol tereyağlı'], sentToKds: true },
        { id: 'i-b1-2', menuItemId: 'mn-ayran', name: 'Ayran (300ml)', category: 'İçecekler', qty: 3, unitPrice: 50, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    {
      id: 'b-2', name: 'Bahçe 2', zone: 'Bahçe', seats: 4, status: 'bill_requested', waiter: 'Ahmet D.', openedAt: now - 37 * 60000, guestCount: 2,
      items: [
        { id: 'i-b2-1', menuItemId: 'mn-kasarli-kofte', name: 'Kaşarlı Kasap Köfte', category: 'Ana Yemekler', qty: 2, unitPrice: 350, vatRate: 10, options: ['Orta pişmiş'], sentToKds: true },
        { id: 'i-b2-2', menuItemId: 'mn-kahve', name: 'Türk Kahvesi', category: 'İçecekler', qty: 2, unitPrice: 70, vatRate: 1, options: ['Orta Şekerli'], sentToKds: true },
      ],
    },
    { id: 'b-3', name: 'Bahçe 3', zone: 'Bahçe', seats: 6, status: 'empty', waiter: 'Ahmet D.', guestCount: 0, items: [] },
    {
      id: 'b-4', name: 'Bahçe 4', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Selin A.', openedAt: now - 7 * 60000, guestCount: 4,
      items: [
        { id: 'i-b4-1', menuItemId: 'mn-iclikofte', name: 'İçli Köfte (2 Adet)', category: 'Başlangıçlar', qty: 2, unitPrice: 185, vatRate: 10, options: [], sentToKds: true },
        { id: 'i-b4-2', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 2, unitPrice: 420, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    { id: 'b-5', name: 'Bahçe 5', zone: 'Bahçe', seats: 4, status: 'empty', waiter: 'Murat K.', guestCount: 0, items: [] },
    {
      id: 'b-6', name: 'Bahçe 6', zone: 'Bahçe', seats: 4, status: 'empty', waiter: 'Canan Ç.', guestCount: 0, items: [] },

    // TERAS (4 Tables)
    {
      id: 't-1', name: 'Teras 1', zone: 'Teras', seats: 2, status: 'occupied', waiter: 'Murat K.', openedAt: now - 11 * 60000, guestCount: 2,
      items: [
        { id: 'i-t1-1', menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', category: 'Ana Yemekler', qty: 1, unitPrice: 340, vatRate: 10, options: [], sentToKds: true },
        { id: 'i-t1-2', menuItemId: 'mn-kunefe', name: 'Hatay Künefe', category: 'Tatlılar', qty: 1, unitPrice: 220, vatRate: 10, options: [], sentToKds: true },
      ],
    },
    { id: 't-2', name: 'Teras 2', zone: 'Teras', seats: 4, status: 'empty', waiter: 'Selin A.', guestCount: 0, items: [] },
    {
      id: 't-3', name: 'Teras 3', zone: 'Teras', seats: 6, status: 'empty', waiter: 'Ahmet D.', guestCount: 0, items: [] },
    { id: 't-4', name: 'Teras 4', zone: 'Teras', seats: 4, status: 'empty', waiter: 'Canan Ç.', guestCount: 0, items: [] },
  ];
}

export function createInitialChefOsState(): ChefOsState {
  const now = Date.now();
  return {
    activeScenario: 'default',
    isOffline: false,
    offlineQueue: [],
    criticalStockBannerVisible: false,
    commissionRates: { ...DEFAULT_COMMISSIONS },
    ingredients: createBaseIngredients(),
    menuItems: createMenuItems(),
    tables: makeBaseTables(),
    closedChecks: [
      {
        id: 'cc-1',
        checkNo: 'AD-401',
        closedAt: '18:20',
        sourceName: 'Salon 6',
        channel: 'Masa',
        subtotal: 1240,
        discountAmount: 0,
        complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 1127.27, vat: 112.73 }],
        total: 1240,
        commissionRate: 0,
        commissionAmount: 0,
        payments: { cash: 500, pos: 340, qrAmount: 400, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 4,
        waiterName: 'Selin A.',
        soldItemsSummary: [
          { menuItemId: 'mn-adana', name: 'Adana Kebap', qty: 2, revenue: 760 },
          { menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', qty: 1, revenue: 340 },
          { menuItemId: 'mn-sutlac', name: 'Fırın Sütlaç', qty: 1, revenue: 140 },
        ],
      },
      {
        id: 'cc-2',
        checkNo: 'AD-402',
        closedAt: '18:55',
        sourceName: 'Bahçe 3',
        channel: 'Masa',
        subtotal: 1700,
        discountAmount: 100,
        complimentaryAmount: 0,
        vatBreakdown: [
          { rate: 10, net: 1343.32, vat: 134.33 },
          { rate: 20, net: 101.96, vat: 20.39 },
        ],
        total: 1600,
        commissionRate: 0,
        commissionAmount: 0,
        payments: { cash: 0, pos: 0, qrAmount: 0, mealCard: 1600, mealCardBrand: 'Sodexo', openAccount: 0 },
        itemCount: 6,
        waiterName: 'Ahmet D.',
        soldItemsSummary: [
          { menuItemId: 'mn-iskender', name: 'İskender Kebap', qty: 2, revenue: 840 },
          { menuItemId: 'mn-burger', name: 'Şef Burger', qty: 2, revenue: 730 },
          { menuItemId: 'mn-kola', name: 'Coca-Cola (330ml)', qty: 2, revenue: 130 },
        ],
      },
      {
        id: 'cc-3',
        checkNo: 'PK-208',
        closedAt: '19:10',
        sourceName: 'Trendyol #TY-9914',
        channel: 'Trendyol Yemek',
        subtotal: 810,
        discountAmount: 0,
        complimentaryAmount: 0,
        vatBreakdown: [
          { rate: 10, net: 618.18, vat: 61.82 },
          { rate: 20, net: 108.33, vat: 21.67 },
        ],
        total: 810,
        commissionRate: 11,
        commissionAmount: 89.1,
        payments: { cash: 0, pos: 810, qrAmount: 0, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 4,
        waiterName: 'Emre Kaya',
        soldItemsSummary: [
          { menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', qty: 2, revenue: 680 },
          { menuItemId: 'mn-kola', name: 'Coca-Cola (330ml)', qty: 2, revenue: 130 },
        ],
      },
      {
        id: 'cc-4',
        checkNo: 'PK-209',
        closedAt: '19:22',
        sourceName: 'Getir #GT-418',
        channel: 'Getir',
        subtotal: 760,
        discountAmount: 0,
        complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 690.91, vat: 69.09 }],
        total: 760,
        commissionRate: 12,
        commissionAmount: 91.2,
        payments: { cash: 0, pos: 760, qrAmount: 0, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 2,
        waiterName: 'Kaan Tunç',
        soldItemsSummary: [
          { menuItemId: 'mn-adana', name: 'Adana Kebap', qty: 2, revenue: 760 },
        ],
      },
    ],
    openAccounts: enrichOpenAccounts([
      { id: 'oa-1', customerName: 'Ahmet Bey - Yan Esnaf', phone: '0532 411 22 33', note: 'Haftalık Cuma mutabakatı', totalDebt: 1850, walletBalance: 0, lastVisit: '24.12.2026' },
      { id: 'oa-2', customerName: 'Mehmet Usta - Oto Tamir', phone: '0535 789 45 12', note: 'Aylık cari hesap', totalDebt: 920, walletBalance: 0, lastVisit: '23.12.2026' },
      { id: 'oa-3', customerName: 'Ecz. Selin Hanım', phone: '0542 330 18 90', note: 'Öğle servis açık hesabı', totalDebt: 480, walletBalance: 850, cardCode: 'CHEF-1003', lastVisit: '25.12.2026' },
    ]),
    callerDirectory: [
      { phone: '0532 411 22 33', name: 'Ahmet Bey (Yan Esnaf)', address: 'Atatürk Cad. No:42 Dükkan 3, Kadıköy', district: 'Kadıköy', favoriteNote: 'Acılı ve bol tereyağlı sever' },
      { phone: '0535 789 45 12', name: 'Mehmet Usta', address: 'Sanayi Sok. Oto Blok B-14, Ataşehir', district: 'Ataşehir', favoriteNote: 'İskender yanında buzsuz ayran' },
      { phone: '0542 330 18 90', name: 'Selin Kaya', address: 'Bağdat Cad. Gül Apt. Kat:4 D:9, Suadiye', district: 'Suadiye', favoriteNote: 'Zile basmadan kapıya bırakın' },
      { phone: '0505 612 77 44', name: 'Burak Demir', address: 'Moda Cad. Deniz Sitesi A Blok D:12', district: 'Moda', favoriteNote: 'Soğansız tercih ediyor' },
    ],
    deliveries: [
      {
        id: 'dl-1', orderNo: 'TY-9921', channel: 'Trendyol Yemek', customerName: 'Elif Yılmaz', phone: '0533 210 14 55', address: 'Fenerbahçe Mah. Lale Sok. No:18/4', note: 'Online ödendi', courier: 'Emre Kaya', stage: 'Kuryeye Verildi', createdAt: now - 16 * 60000,
        items: [
          { name: 'İskender Kebap', menuItemId: 'mn-iskender', qty: 2, unitPrice: 420, vatRate: 10, options: ['Bol tereyağlı'] },
          { name: 'Ayran (300ml)', menuItemId: 'mn-ayran', qty: 2, unitPrice: 50, vatRate: 10 },
        ],
        subtotal: 940, commissionRate: 11, commissionAmount: 103.4, paymentLabel: 'Online (Trendyol)',
      },
      {
        id: 'dl-2', orderNo: 'GT-420', channel: 'Getir', customerName: 'Mert Can', phone: '0544 881 02 11', address: 'Acıbadem Cad. Çınar Apt. No:7/2', courier: 'Kaan Tunç', stage: 'Hazırlanıyor', createdAt: now - 6 * 60000,
        items: [
          { name: 'Adana Kebap', menuItemId: 'mn-adana', qty: 2, unitPrice: 380, vatRate: 10, options: ['Acılı', 'Soğansız'] },
          { name: 'Hatay Künefe', menuItemId: 'mn-kunefe', qty: 1, unitPrice: 220, vatRate: 10 },
        ],
        subtotal: 980, commissionRate: 12, commissionAmount: 117.6, paymentLabel: 'Online (Getir)',
      },
      {
        id: 'dl-3', orderNo: 'YS-3112', channel: 'Yemeksepeti', customerName: 'Zeynep Arslan', phone: '0530 654 22 09', address: 'Koşuyolu Mah. Park Evleri C-4', courier: 'Burak Sarı', stage: 'Hazırlanıyor', createdAt: now - 4 * 60000,
        items: [
          { name: 'Kavurmalı Kaşarlı Pide', menuItemId: 'mn-pide', qty: 2, unitPrice: 340, vatRate: 10 },
          { name: 'Coca-Cola (330ml)', menuItemId: 'mn-kola', qty: 2, unitPrice: 65, vatRate: 20 },
        ],
        subtotal: 810, commissionRate: 10, commissionAmount: 81, paymentLabel: 'Kapıda POS',
      },
    ],
    orders: [
      {
        id: 'ord-1', tableId: 's-4', tableName: 'Salon 4', ticketNo: 'M-104', channel: 'Masa', waiterOrCourier: 'Ahmet D.', timestamp: now - 17 * 60000, status: 'preparing',
        items: [
          { id: 'ki-1', name: 'Dana Antrikot Izgara', qty: 2, options: ['Az pişmiş'], done: false, station: 'Izgara / Sıcak' },
          { id: 'ki-2', name: 'Coca-Cola (330ml)', qty: 2, options: ['Buzsuz'], done: true, station: 'Bar / İçecek' },
        ],
      },
      {
        id: 'ord-2', tableId: 's-2', tableName: 'Salon 2', ticketNo: 'M-105', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 9 * 60000, status: 'preparing',
        items: [
          { id: 'ki-3', name: 'İskender Kebap', qty: 2, options: ['Bol tereyağlı'], done: false, station: 'Izgara / Sıcak' },
          { id: 'ki-3b', name: 'Ayran (300ml)', qty: 2, options: [], done: true, station: 'Bar / İçecek' },
          { id: 'ki-4', name: 'Hatay Künefe', qty: 1, options: [], done: false, station: 'Tatlı' },
        ],
      },
      {
        id: 'ord-3', tableId: 'dl-2', tableName: 'Getir #GT-420', ticketNo: 'GT-420', channel: 'Getir', waiterOrCourier: 'Kaan Tunç', timestamp: now - 6 * 60000, status: 'preparing',
        items: [
          { id: 'ki-5', name: 'Adana Kebap', qty: 2, options: ['Acılı', 'Soğansız'], done: false, station: 'Izgara / Sıcak' },
          { id: 'ki-6', name: 'Hatay Künefe', qty: 1, options: [], done: false, station: 'Tatlı' },
        ],
      },
      {
        id: 'ord-4', tableId: 'dl-3', tableName: 'Yemeksepeti #YS-3112', ticketNo: 'YS-3112', channel: 'Yemeksepeti', waiterOrCourier: 'Burak Sarı', timestamp: now - 4 * 60000, status: 'preparing',
        items: [
          { id: 'ki-7', name: 'Kavurmalı Kaşarlı Pide', qty: 2, options: [], done: false, station: 'Izgara / Sıcak' },
          { id: 'ki-8', name: 'Coca-Cola (330ml)', qty: 2, options: [], done: true, station: 'Bar / İçecek' },
        ],
      },
      {
        id: 'ord-srv-1', tableId: 's-3', tableName: 'Salon 3', ticketNo: 'M-101', channel: 'Masa', waiterOrCourier: 'Canan Ç.', timestamp: now - 44 * 60000, status: 'served', readyAt: '18:52', servedAt: '18:54', servedBy: 'Canan Ç.',
        items: [
          { id: 'ki-s1', name: 'Şefin Karışık Izgara', qty: 2, options: ['Orta pişmiş'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-s2', name: 'Sıcak Pastırmalı Humus', qty: 1, options: [], done: true, station: 'Soğuk / Başlangıç' },
          { id: 'ki-s3', name: 'Adana Şalgam Suyu', qty: 4, options: ['Acılı'], done: true, station: 'Bar / İçecek' },
          { id: 'ki-s4', name: 'Fırın Sütlaç', qty: 2, options: [], done: true, station: 'Tatlı' },
        ],
      },
      {
        id: 'ord-srv-2', tableId: 'b-2', tableName: 'Bahçe 2', ticketNo: 'M-102', channel: 'Masa', waiterOrCourier: 'Ahmet D.', timestamp: now - 34 * 60000, status: 'served', readyAt: '19:01', servedAt: '19:03', servedBy: 'Ahmet D.',
        items: [
          { id: 'ki-b2-1', name: 'Kaşarlı Kasap Köfte', qty: 2, options: ['Orta pişmiş'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-b2-2', name: 'Türk Kahvesi', qty: 2, options: ['Orta Şekerli'], done: true, station: 'Bar / İçecek' },
        ],
      },
      {
        id: 'ord-srv-3', tableId: 'b-1', tableName: 'Bahçe 1', ticketNo: 'M-103', channel: 'Masa', waiterOrCourier: 'Canan Ç.', timestamp: now - 16 * 60000, status: 'served', readyAt: '19:16', servedAt: '19:18', servedBy: 'Canan Ç.',
        items: [
          { id: 'ki-b1-1', name: 'Beyti Sarma', qty: 2, options: ['Bol tereyağlı'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-b1-2', name: 'Ayran (300ml)', qty: 3, options: [], done: true, station: 'Bar / İçecek' },
        ],
      },
      {
        id: 'ord-srv-4', tableId: 's-5', tableName: 'Salon 5', ticketNo: 'M-106', channel: 'Masa', waiterOrCourier: 'Selin A.', timestamp: now - 8 * 60000, status: 'served', readyAt: '19:19', servedAt: '19:20', servedBy: 'Selin A.',
        items: [
          { id: 'ki-s5-1', name: 'Kavurmalı Kaşarlı Pide', qty: 2, options: ['Soğansız'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-s5-2', name: 'Ayran (300ml)', qty: 2, options: [], done: true, station: 'Bar / İçecek' },
        ],
      },
      {
        id: 'ord-srv-5', tableId: 's-7', tableName: 'Salon 7', ticketNo: 'M-107', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 11 * 60000, status: 'served', readyAt: '19:16', servedAt: '19:17', servedBy: 'Murat K.',
        items: [
          { id: 'ki-s7-1', name: 'Adana Kebap', qty: 3, options: ['Acılı'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-s7-2', name: 'Süzme Mercimek Çorbası', qty: 2, options: [], done: true, station: 'Soğuk / Başlangıç' },
        ],
      },
      {
        id: 'ord-srv-6', tableId: 'b-4', tableName: 'Bahçe 4', ticketNo: 'M-108', channel: 'Masa', waiterOrCourier: 'Selin A.', timestamp: now - 6 * 60000, status: 'served', readyAt: '19:20', servedAt: '19:21', servedBy: 'Selin A.',
        items: [
          { id: 'ki-b4-1', name: 'İçli Köfte (2 Adet)', qty: 2, options: [], done: true, station: 'Soğuk / Başlangıç' },
          { id: 'ki-b4-2', name: 'İskender Kebap', qty: 2, options: [], done: true, station: 'Izgara / Sıcak' },
        ],
      },
      {
        id: 'ord-srv-7', tableId: 't-1', tableName: 'Teras 1', ticketNo: 'M-109', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 10 * 60000, status: 'served', readyAt: '19:18', servedAt: '19:19', servedBy: 'Murat K.',
        items: [
          { id: 'ki-t1-1', name: 'Kavurmalı Kaşarlı Pide', qty: 1, options: [], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-t1-2', name: 'Hatay Künefe', qty: 1, options: [], done: true, station: 'Tatlı' },
        ],
      },
      {
        id: 'ord-srv-dl1', tableId: 'dl-1', tableName: 'Trendyol Yemek #TY-9921', ticketNo: 'TY-9921', channel: 'Trendyol Yemek', waiterOrCourier: 'Emre Kaya', timestamp: now - 16 * 60000, status: 'served', readyAt: '19:12', servedAt: '19:14', servedBy: 'Emre Kaya',
        items: [
          { id: 'ki-dl1-1', name: 'İskender Kebap', qty: 2, options: ['Bol tereyağlı'], done: true, station: 'Izgara / Sıcak' },
          { id: 'ki-dl1-2', name: 'Ayran (300ml)', qty: 2, options: [], done: true, station: 'Bar / İçecek' },
        ],
      },
    ],
    supplierDrafts: [],
    supplierAccounts: createBaseSupplierAccounts(),
    supplierLedger: createBaseSupplierLedger(),
    accountingEntries: [
      {
        id: 'acc-1', voucherNo: 'Z-2026-101', date: '25.12.2026 19:22', docType: 'Z Raporu Satış Fişi', accountCode: '100.01', counterparty: 'Gün İçi Kapalı Hesaplar', paymentChannel: 'Nakit + POS + QR + Sodexo', description: '4 kapalı adisyon (%10 ve %20 KDV ayrımı)', netAmount: 3989.97, vatAmount: 420.03, grossAmount: 4410, status: 'Bekliyor',
      },
      {
        id: 'acc-2', voucherNo: 'KOM-2026-014', date: '25.12.2026 19:22', docType: 'Platform Komisyon Gider Fişi', accountCode: '760.01.005', counterparty: 'Trendyol / Getir Komisyonları', paymentChannel: 'Platform Kesintisi', description: 'Trendyol (89,10 ₺) + Getir (91,20 ₺) hizmet bedeli', netAmount: 150.25, vatAmount: 30.05, grossAmount: 180.3, status: 'Bekliyor',
      },
    ],
    waiterNotifications: [],
    automationLog: [
      {
        id: 'auto-init-1',
        time: '18:55',
        stage: 'payment',
        fromLabel: 'Bahçe 3 · Kasa Tahsilatı',
        toLabel: 'Z Raporu + Muhasebe',
        title: 'AD-402 Hesap Kapatıldı',
        detail: 'Sodexo 1.600 ₺ · Masa yeşile döndü, Z Raporu fişine işlendi.',
        amount: 1600,
        tableId: 'b-3',
        tableName: 'Bahçe 3',
        targetTab: 'zreport',
      },
      {
        id: 'auto-init-2',
        time: '19:15',
        stage: 'call',
        fromLabel: 'Salon 3 & Bahçe 2',
        toLabel: 'Kasa & Ödeme',
        title: '2 Masa Hesap İstedi',
        detail: 'Salon 3 (Canan Ç.) ve Bahçe 2 (Ahmet D.) kasada tahsilata hazır.',
        amount: 2005,
        tableId: 's-3',
        tableName: 'Salon 3',
        targetTab: 'cashier',
      },
      {
        id: 'auto-init-3',
        time: '19:10',
        stage: 'order',
        fromLabel: 'Salon 4 (Ahmet D.)',
        toLabel: 'Mutfak (KDS) + Stok',
        title: 'M-104 Mutfağa İletildi',
        detail: '2x Dana Antrikot Izgara, 2x Coca-Cola (330ml) · Mutfak sırasına düştü.',
        amount: 1370,
        tableId: 's-4',
        tableName: 'Salon 4',
        targetTab: 'kds',
      },
    ] as AutomationEvent[],
  };
}

/**
 * Senaryo 1: Yoğun Akşam Servisi — 14 dolu masa, mutfakta sıcak siparişler, kuryede 3 paket
 */
export function buildBusyEveningState(base: ChefOsState): ChefOsState {
  const now = Date.now();
  const busyTables: RestaurantTable[] = [
    { id: 's-1', name: 'Salon 1', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Murat K.', openedAt: now - 11 * 60000, guestCount: 4, items: [{ id: 'be-1', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 3, unitPrice: 420, vatRate: 10, options: ['Bol tereyağlı'], sentToKds: true }, { id: 'be-2', menuItemId: 'mn-ayran', name: 'Ayran (300ml)', category: 'İçecekler', qty: 3, unitPrice: 50, vatRate: 10, options: [], sentToKds: true }] },
    { id: 's-2', name: 'Salon 2', zone: 'Salon', seats: 4, status: 'bill_requested', waiter: 'Murat K.', openedAt: now - 52 * 60000, guestCount: 2, customerNote: 'Ahmet Bey - Müdavim', items: [{ id: 'be-3', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 2, unitPrice: 420, vatRate: 10, options: ['Bol tereyağlı'], sentToKds: true }, { id: 'be-4', menuItemId: 'mn-kunefe', name: 'Hatay Künefe', category: 'Tatlılar', qty: 1, unitPrice: 220, vatRate: 10, options: [], sentToKds: true }] },
    { id: 's-3', name: 'Salon 3', zone: 'Salon', seats: 6, status: 'delayed', waiter: 'Canan Ç.', openedAt: now - 24 * 60000, guestCount: 6, customerNote: 'Doğum günü masası', items: [{ id: 'be-5', menuItemId: 'mn-karisik', name: 'Şefin Karışık Izgara', category: 'Kebaplar', qty: 3, unitPrice: 690, vatRate: 10, options: ['Orta pişmiş'], sentToKds: true }, { id: 'be-6', menuItemId: 'mn-salgam', name: 'Adana Şalgam Suyu', category: 'İçecekler', qty: 6, unitPrice: 45, vatRate: 10, options: ['Acılı'], sentToKds: true }] },
    { id: 's-4', name: 'Salon 4', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Ahmet D.', openedAt: now - 8 * 60000, guestCount: 3, items: [{ id: 'be-7', menuItemId: 'mn-adana', name: 'Adana Kebap', category: 'Kebaplar', qty: 3, unitPrice: 380, vatRate: 10, options: ['Acılı'], sentToKds: true }] },
    { id: 's-5', name: 'Salon 5', zone: 'Salon', seats: 2, status: 'occupied', waiter: 'Selin A.', openedAt: now - 15 * 60000, guestCount: 2, items: [{ id: 'be-8', menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', category: 'Ana Yemekler', qty: 2, unitPrice: 340, vatRate: 10, options: [], sentToKds: true }] },
    { id: 's-6', name: 'Salon 6', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Selin A.', openedAt: now - 19 * 60000, guestCount: 4, items: [{ id: 'be-9', menuItemId: 'mn-antrikot', name: 'Dana Antrikot Izgara', category: 'Ana Yemekler', qty: 2, unitPrice: 620, vatRate: 10, options: ['Az pişmiş'], sentToKds: true }, { id: 'be-10', menuItemId: 'mn-sutlac', name: 'Fırın Sütlaç', category: 'Tatlılar', qty: 2, unitPrice: 140, vatRate: 10, options: [], sentToKds: true }] },
    { id: 's-7', name: 'Salon 7', zone: 'Salon', seats: 4, status: 'bill_requested', waiter: 'Murat K.', openedAt: now - 40 * 60000, guestCount: 4, items: [{ id: 'be-11', menuItemId: 'mn-beyti', name: 'Beyti Sarma', category: 'Kebaplar', qty: 4, unitPrice: 410, vatRate: 10, options: ['Soğansız'], sentToKds: true }] },
    { id: 's-8', name: 'Salon 8', zone: 'Salon', seats: 8, status: 'occupied', waiter: 'Canan Ç.', openedAt: now - 12 * 60000, guestCount: 7, items: [{ id: 'be-12', menuItemId: 'mn-humus', name: 'Sıcak Pastırmalı Humus', category: 'Başlangıçlar', qty: 3, unitPrice: 165, vatRate: 10, options: [], sentToKds: true }, { id: 'be-13', menuItemId: 'mn-adana', name: 'Adana Kebap', category: 'Kebaplar', qty: 5, unitPrice: 380, vatRate: 10, options: ['Acılı'], sentToKds: true }] },
    { id: 'b-1', name: 'Bahçe 1', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Canan Ç.', openedAt: now - 16 * 60000, guestCount: 4, items: [{ id: 'be-14', menuItemId: 'mn-kasarli-kofte', name: 'Kaşarlı Kasap Köfte', category: 'Ana Yemekler', qty: 4, unitPrice: 350, vatRate: 10, options: [], sentToKds: true }] },
    { id: 'b-2', name: 'Bahçe 2', zone: 'Bahçe', seats: 4, status: 'delayed', waiter: 'Ahmet D.', openedAt: now - 21 * 60000, guestCount: 2, items: [{ id: 'be-15', menuItemId: 'mn-antrikot', name: 'Dana Antrikot Izgara', category: 'Ana Yemekler', qty: 2, unitPrice: 620, vatRate: 10, options: ['Orta pişmiş'], sentToKds: true }] },
    { id: 'b-3', name: 'Bahçe 3', zone: 'Bahçe', seats: 6, status: 'occupied', waiter: 'Ahmet D.', openedAt: now - 6 * 60000, guestCount: 5, items: [{ id: 'be-16', menuItemId: 'mn-iclikofte', name: 'İçli Köfte (2 Adet)', category: 'Başlangıçlar', qty: 3, unitPrice: 185, vatRate: 10, options: [], sentToKds: true }] },
    { id: 'b-4', name: 'Bahçe 4', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Selin A.', openedAt: now - 10 * 60000, guestCount: 4, items: [{ id: 'be-17', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 3, unitPrice: 420, vatRate: 10, options: [], sentToKds: true }] },
    { id: 'b-5', name: 'Bahçe 5', zone: 'Bahçe', seats: 4, status: 'bill_requested', waiter: 'Murat K.', openedAt: now - 35 * 60000, guestCount: 3, items: [{ id: 'be-18', menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', category: 'Ana Yemekler', qty: 3, unitPrice: 340, vatRate: 10, options: [], sentToKds: true }] },
    { id: 'b-6', name: 'Bahçe 6', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Canan Ç.', openedAt: now - 5 * 60000, guestCount: 2, items: [{ id: 'be-19', menuItemId: 'mn-corba', name: 'Süzme Mercimek Çorbası', category: 'Başlangıçlar', qty: 2, unitPrice: 115, vatRate: 10, options: ['Acılı'], sentToKds: true }, { id: 'be-20', menuItemId: 'mn-kunefe', name: 'Hatay Künefe', category: 'Tatlılar', qty: 2, unitPrice: 220, vatRate: 10, options: [], sentToKds: true }] },
    // Teras boş masalar (toplam 14 dolu masa)
    { id: 't-1', name: 'Teras 1', zone: 'Teras', seats: 2, status: 'empty', waiter: 'Murat K.', guestCount: 0, items: [] },
    { id: 't-2', name: 'Teras 2', zone: 'Teras', seats: 4, status: 'empty', waiter: 'Selin A.', guestCount: 0, items: [] },
    { id: 't-3', name: 'Teras 3', zone: 'Teras', seats: 6, status: 'empty', waiter: 'Ahmet D.', guestCount: 0, items: [] },
    { id: 't-4', name: 'Teras 4', zone: 'Teras', seats: 4, status: 'empty', waiter: 'Canan Ç.', guestCount: 0, items: [] },
  ];

  return {
    ...base,
    activeScenario: 'busy_evening',
    criticalStockBannerVisible: false,
    tables: busyTables,
    deliveries: [
      { id: 'dl-b1', orderNo: 'TY-9940', channel: 'Trendyol Yemek', customerName: 'Emre Yıldız', phone: '0532 100 12 34', address: 'Caferağa Mah. Rıhtım Cad. No:12/6', courier: 'Emre Kaya', stage: 'Kuryeye Verildi', createdAt: now - 14 * 60000, items: [{ name: 'İskender Kebap', menuItemId: 'mn-iskender', qty: 3, unitPrice: 420, vatRate: 10 }], subtotal: 1260, commissionRate: 11, commissionAmount: 138.6, paymentLabel: 'Online (Trendyol)' },
      { id: 'dl-b2', orderNo: 'GT-451', channel: 'Getir', customerName: 'Deniz Akın', phone: '0535 202 88 90', address: 'Fikirtepe Mah. Mandıra Cad. B Blok', courier: 'Kaan Tunç', stage: 'Kuryeye Verildi', createdAt: now - 11 * 60000, items: [{ name: 'Adana Kebap', menuItemId: 'mn-adana', qty: 2, unitPrice: 380, vatRate: 10 }, { name: 'Ayran (300ml)', menuItemId: 'mn-ayran', qty: 2, unitPrice: 50, vatRate: 10 }], subtotal: 860, commissionRate: 12, commissionAmount: 103.2, paymentLabel: 'Online (Getir)' },
      { id: 'dl-b3', orderNo: 'YS-3190', channel: 'Yemeksepeti', customerName: 'Burcu Aydın', phone: '0542 404 55 11', address: 'Bostancı Mah. Bağdat Cad. No:402', courier: 'Burak Sarı', stage: 'Kuryeye Verildi', createdAt: now - 9 * 60000, items: [{ name: 'Kavurmalı Kaşarlı Pide', menuItemId: 'mn-pide', qty: 2, unitPrice: 340, vatRate: 10 }, { name: 'Hatay Künefe', menuItemId: 'mn-kunefe', qty: 1, unitPrice: 220, vatRate: 10 }], subtotal: 900, commissionRate: 10, commissionAmount: 90, paymentLabel: 'Kapıda POS' },
    ],
    orders: [
      { id: 'bord-1', tableId: 's-3', tableName: 'Salon 3', ticketNo: 'M-201', channel: 'Masa', waiterOrCourier: 'Canan Ç.', timestamp: now - 18 * 60000, status: 'preparing', items: [{ id: 'bki-1', name: 'Şefin Karışık Izgara', qty: 3, options: ['Orta pişmiş'], done: false, station: 'Izgara / Sıcak' }, { id: 'bki-2', name: 'Adana Şalgam Suyu', qty: 6, options: ['Acılı'], done: true, station: 'Bar / İçecek' }] },
      { id: 'bord-2', tableId: 'b-2', tableName: 'Bahçe 2', ticketNo: 'M-202', channel: 'Masa', waiterOrCourier: 'Ahmet D.', timestamp: now - 14 * 60000, status: 'preparing', items: [{ id: 'bki-3', name: 'Dana Antrikot Izgara', qty: 2, options: ['Orta pişmiş'], done: false, station: 'Izgara / Sıcak' }] },
      { id: 'bord-3', tableId: 's-8', tableName: 'Salon 8', ticketNo: 'M-203', channel: 'Masa', waiterOrCourier: 'Canan Ç.', timestamp: now - 7 * 60000, status: 'preparing', items: [{ id: 'bki-4', name: 'Sıcak Pastırmalı Humus', qty: 3, options: [], done: false, station: 'Soğuk / Başlangıç' }, { id: 'bki-5', name: 'Adana Kebap', qty: 5, options: ['Acılı'], done: false, station: 'Izgara / Sıcak' }] },
      { id: 'bord-4', tableId: 's-4', tableName: 'Salon 4', ticketNo: 'M-204', channel: 'Masa', waiterOrCourier: 'Ahmet D.', timestamp: now - 3 * 60000, status: 'preparing', items: [{ id: 'bki-6', name: 'Adana Kebap', qty: 3, options: ['Acılı'], done: false, station: 'Izgara / Sıcak' }] },
      { id: 'bord-5', tableId: 's-1', tableName: 'Salon 1', ticketNo: 'M-205', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 10 * 60000, status: 'served', servedAt: '20:10', servedBy: 'Murat K.', items: [{ id: 'bki-7', name: 'İskender Kebap', qty: 3, options: ['Bol tereyağlı'], done: true, station: 'Izgara / Sıcak' }, { id: 'bki-8', name: 'Ayran (300ml)', qty: 3, options: [], done: true, station: 'Bar / İçecek' }] },
      { id: 'bord-6', tableId: 's-2', tableName: 'Salon 2', ticketNo: 'M-195', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 48 * 60000, status: 'served', servedAt: '19:40', servedBy: 'Murat K.', items: [{ id: 'bki-9', name: 'İskender Kebap', qty: 2, options: ['Bol tereyağlı'], done: true, station: 'Izgara / Sıcak' }, { id: 'bki-10', name: 'Hatay Künefe', qty: 1, options: [], done: true, station: 'Tatlı' }] },
      { id: 'bord-7', tableId: 's-7', tableName: 'Salon 7', ticketNo: 'M-198', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 36 * 60000, status: 'served', servedAt: '19:50', servedBy: 'Murat K.', items: [{ id: 'bki-11', name: 'Beyti Sarma', qty: 4, options: ['Soğansız'], done: true, station: 'Izgara / Sıcak' }] },
      { id: 'bord-8', tableId: 'b-5', tableName: 'Bahçe 5', ticketNo: 'M-199', channel: 'Masa', waiterOrCourier: 'Murat K.', timestamp: now - 32 * 60000, status: 'served', servedAt: '19:54', servedBy: 'Murat K.', items: [{ id: 'bki-12', name: 'Kavurmalı Kaşarlı Pide', qty: 3, options: [], done: true, station: 'Izgara / Sıcak' }] },
    ],
    automationLog: [
      {
        id: 'be-auto-1',
        time: '20:14',
        stage: 'kitchen',
        fromLabel: 'Salon 3 · Doğum Günü',
        toLabel: 'Mutfak (KDS)',
        title: 'M-201 Mutfakta Gecikme Sinyali',
        detail: '3x Şefin Karışık Izgara · 18 dk geçti, öncelikli çıkış bekleniyor.',
        amount: 2340,
        tableId: 's-3',
        tableName: 'Salon 3',
        targetTab: 'kds',
      },
      {
        id: 'be-auto-2',
        time: '20:11',
        stage: 'call',
        fromLabel: 'Salon 2 · Salon 7 · Bahçe 5',
        toLabel: 'Kasa & QR Ödeme',
        title: '3 Masa Hesap İstedi',
        detail: 'Masalar turuncuya döndü, kasa ve QR masada ödeme aktif.',
        tableId: 's-2',
        tableName: 'Salon 2',
        targetTab: 'cashier',
      },
      {
        id: 'be-auto-3',
        time: '20:06',
        stage: 'service',
        fromLabel: 'Paket Servis (3 Kurye)',
        toLabel: 'Teslimat Rotası',
        title: 'TY-9940, GT-451, YS-3190 Kuryede',
        detail: 'Emre Kaya, Kaan Tunç ve Burak Sarı teslimatta.',
        amount: 3020,
        targetTab: 'delivery',
      },
    ],
  };
}

/**
 * Şube 2: Beşiktaş gerçekçi başlangıç verisi (Çoklu şube / zincir işletme simülasyonu)
 */
export function createBesiktasBranchSnapshot(): BranchSnapshot {
  const now = Date.now();
  return {
    nextKioskOrderNo: 204,
    tables: [
      {
        id: 'bsk-s1', name: 'Salon 1', zone: 'Salon', seats: 4, status: 'occupied', waiter: 'Berkay T.', openedAt: now - 16 * 60000, guestCount: 4, customerNote: 'Barbaros Plaza Ekibi',
        items: [
          { id: 'bi-1', menuItemId: 'mn-burger', name: 'Şef Burger', category: 'Ana Yemekler', qty: 3, unitPrice: 365, vatRate: 10, options: ['Orta'], sentToKds: true },
          { id: 'bi-2', menuItemId: 'mn-patates', name: 'Çıtır Patates Kızartması', category: 'Başlangıçlar', qty: 2, unitPrice: 110, vatRate: 10, options: [], sentToKds: true },
          { id: 'bi-3', menuItemId: 'mn-kola', name: 'Coca-Cola (330ml)', category: 'İçecekler', qty: 3, unitPrice: 65, vatRate: 20, options: [], sentToKds: true },
        ],
      },
      {
        id: 'bsk-s2', name: 'Salon 2', zone: 'Salon', seats: 6, status: 'bill_requested', waiter: 'Melis Y.', openedAt: now - 42 * 60000, guestCount: 5,
        items: [
          { id: 'bi-4', menuItemId: 'mn-karisik', name: 'Şefin Karışık Izgara', category: 'Kebaplar', qty: 2, unitPrice: 690, vatRate: 10, options: ['Orta'], sentToKds: true },
          { id: 'bi-5', menuItemId: 'mn-iskender', name: 'İskender Kebap', category: 'Kebaplar', qty: 2, unitPrice: 420, vatRate: 10, options: ['Bol tereyağlı'], sentToKds: true },
          { id: 'bi-6', menuItemId: 'mn-kunefe', name: 'Hatay Künefe', category: 'Tatlılar', qty: 2, unitPrice: 220, vatRate: 10, options: [], sentToKds: true },
        ],
      },
      { id: 'bsk-s3', name: 'Salon 3', zone: 'Salon', seats: 4, status: 'empty', waiter: 'Berkay T.', guestCount: 0, items: [] },
      {
        id: 'bsk-s4', name: 'Salon 4', zone: 'Salon', seats: 2, status: 'occupied', waiter: 'Melis Y.', openedAt: now - 9 * 60000, guestCount: 2,
        items: [
          { id: 'bi-7', menuItemId: 'mn-antrikot', name: 'Dana Antrikot Izgara', category: 'Ana Yemekler', qty: 2, unitPrice: 620, vatRate: 10, options: ['Az'], sentToKds: true },
        ],
      },
      {
        id: 'bsk-b1', name: 'Bahçe 1', zone: 'Bahçe', seats: 4, status: 'occupied', waiter: 'Ozan K.', openedAt: now - 22 * 60000, guestCount: 4,
        items: [
          { id: 'bi-8', menuItemId: 'mn-adana', name: 'Adana Kebap', category: 'Kebaplar', qty: 4, unitPrice: 380, vatRate: 10, options: ['Acılı', 'Çok'], sentToKds: true },
          { id: 'bi-9', menuItemId: 'mn-ayran', name: 'Ayran (300ml)', category: 'İçecekler', qty: 4, unitPrice: 50, vatRate: 10, options: [], sentToKds: true },
        ],
      },
      {
        id: 'bsk-b2', name: 'Bahçe 2', zone: 'Bahçe', seats: 4, status: 'delayed', waiter: 'Ozan K.', openedAt: now - 28 * 60000, guestCount: 3, customerNote: 'Acil servis',
        items: [
          { id: 'bi-10', menuItemId: 'mn-pide', name: 'Kavurmalı Kaşarlı Pide', category: 'Ana Yemekler', qty: 3, unitPrice: 340, vatRate: 10, options: ['Ekstra Kaşar'], sentToKds: true },
        ],
      },
      { id: 'bsk-b3', name: 'Bahçe 3', zone: 'Bahçe', seats: 4, status: 'empty', waiter: 'Berkay T.', guestCount: 0, items: [] },
      {
        id: 'bsk-t1', name: 'Teras 1', zone: 'Teras', seats: 4, status: 'occupied', waiter: 'Melis Y.', openedAt: now - 13 * 60000, guestCount: 4, customerNote: 'Boğaz manzara rezervasyon',
        items: [
          { id: 'bi-11', menuItemId: 'mn-beyti', name: 'Beyti Sarma', category: 'Kebaplar', qty: 2, unitPrice: 410, vatRate: 10, options: ['Orta'], sentToKds: true },
          { id: 'bi-12', menuItemId: 'mn-humus', name: 'Sıcak Pastırmalı Humus', category: 'Başlangıçlar', qty: 2, unitPrice: 165, vatRate: 10, options: [], sentToKds: true },
        ],
      },
      { id: 'bsk-t2', name: 'Teras 2', zone: 'Teras', seats: 6, status: 'empty', waiter: 'Ozan K.', guestCount: 0, items: [] },
      { id: 'bsk-t3', name: 'Teras 3', zone: 'Teras', seats: 4, status: 'empty', waiter: 'Melis Y.', guestCount: 0, items: [] },
    ],
    closedChecks: [
      {
        id: 'bsk-cc1', checkNo: 'BSK-801', closedAt: '18:10', sourceName: 'Teras 2', channel: 'Masa',
        subtotal: 2860, discountAmount: 0, complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 2600, vat: 260 }],
        total: 2860, commissionRate: 0, commissionAmount: 0,
        payments: { cash: 1000, pos: 1200, qrAmount: 660, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 8, eDocumentType: 'e-Adisyon', eDocumentNo: 'EAD-BSK-801', waiterName: 'Ozan K.',
        soldItemsSummary: [
          { menuItemId: 'mn-iskender', name: 'İskender Kebap', qty: 4, revenue: 1680 },
          { menuItemId: 'mn-kunefe', name: 'Hatay Künefe', qty: 4, revenue: 880 },
          { menuItemId: 'mn-ayran', name: 'Ayran (300ml)', qty: 6, revenue: 300 },
        ],
      },
      {
        id: 'bsk-cc2', checkNo: 'BSK-802', closedAt: '18:45', sourceName: 'Salon 3', channel: 'Masa',
        subtotal: 3420, discountAmount: 120, complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 3000, vat: 300 }],
        total: 3300, commissionRate: 0, commissionAmount: 0,
        payments: { cash: 0, pos: 2100, qrAmount: 0, mealCard: 1200, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 9, eDocumentType: 'e-Fatura Taslağı', eDocumentNo: 'EFT-BSK-802', taxId: '1780523491', companyName: 'Boğaz Denizcilik A.Ş.', waiterName: 'Berkay T.',
        soldItemsSummary: [
          { menuItemId: 'mn-karisik', name: 'Şefin Karışık Izgara', qty: 4, revenue: 2760 },
          { menuItemId: 'mn-humus', name: 'Sıcak Pastırmalı Humus', qty: 4, revenue: 660 },
        ],
      },
      {
        id: 'bsk-cc3', checkNo: 'BSK-K102', closedAt: '19:05', sourceName: 'Kiosk #202', channel: 'Kiosk',
        subtotal: 540, discountAmount: 0, complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 490.91, vat: 49.09 }],
        total: 540, commissionRate: 0, commissionAmount: 0,
        payments: { cash: 0, pos: 540, qrAmount: 0, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 3, waiterName: 'Self-Servis Kiosk',
        soldItemsSummary: [
          { menuItemId: 'mn-adana', name: 'Adana Kebap', qty: 1, revenue: 380 },
          { menuItemId: 'mn-patates', name: 'Çıtır Patates Kızartması', qty: 1, revenue: 110 },
          { menuItemId: 'mn-ayran', name: 'Ayran (300ml)', qty: 1, revenue: 50 },
        ],
      },
      {
        id: 'bsk-cc4', checkNo: 'BSK-TY55', closedAt: '19:18', sourceName: 'Trendyol #TY-5540', channel: 'Trendyol Yemek',
        subtotal: 1490, discountAmount: 0, complimentaryAmount: 0,
        vatBreakdown: [{ rate: 10, net: 1354.55, vat: 135.45 }],
        total: 1490, commissionRate: 11, commissionAmount: 163.9,
        payments: { cash: 0, pos: 1490, qrAmount: 0, mealCard: 0, mealCardBrand: 'Multinet', openAccount: 0 },
        itemCount: 5, waiterName: 'Emre Kaya',
        soldItemsSummary: [
          { menuItemId: 'mn-burger', name: 'Şef Burger', qty: 3, revenue: 1095 },
          { menuItemId: 'mn-patates', name: 'Çıtır Patates Kızartması', qty: 3, revenue: 330 },
          { menuItemId: 'mn-ayran', name: 'Ayran (300ml)', qty: 1, revenue: 65 },
        ],
      },
    ],
    deliveries: [
      {
        id: 'bsk-dl1', orderNo: 'TY-5549', channel: 'Trendyol Yemek', customerName: 'Cemre Aydın', phone: '0532 700 11 22', address: 'Ihlamurdere Cad. No:84 D:5, Beşiktaş', courier: 'Emre Kaya', stage: 'Kuryeye Verildi', createdAt: now - 12 * 60000,
        items: [
          { name: 'Şef Burger', menuItemId: 'mn-burger', qty: 2, unitPrice: 365, vatRate: 10 },
          { name: 'Çıtır Patates Kızartması', menuItemId: 'mn-patates', qty: 2, unitPrice: 110, vatRate: 10 },
        ],
        subtotal: 950, commissionRate: 11, commissionAmount: 104.5, paymentLabel: 'Online (Trendyol)',
      },
      {
        id: 'bsk-dl2', orderNo: 'YS-8810', channel: 'Yemeksepeti', customerName: 'Hakan Öz', phone: '0544 321 67 89', address: 'Sinanpaşa Mah. Şair Nedim Sok. No:14', courier: 'Kaan Tunç', stage: 'Hazırlanıyor', createdAt: now - 5 * 60000,
        items: [
          { name: 'Adana Kebap', menuItemId: 'mn-adana', qty: 2, unitPrice: 380, vatRate: 10 },
          { name: 'Hatay Künefe', menuItemId: 'mn-kunefe', qty: 1, unitPrice: 220, vatRate: 10 },
        ],
        subtotal: 980, commissionRate: 10, commissionAmount: 98, paymentLabel: 'Online (Yemeksepeti)',
      },
    ],
    orders: [
      {
        id: 'bsk-ord1', tableId: 'bsk-b2', tableName: 'Bahçe 2 (Beşiktaş)', ticketNo: 'B-301', channel: 'Masa', waiterOrCourier: 'Ozan K.', timestamp: now - 15 * 60000, status: 'preparing',
        items: [
          { id: 'bki-301', name: 'Kavurmalı Kaşarlı Pide', qty: 3, options: ['Ekstra Kaşar'], done: false, station: 'Izgara / Sıcak' },
        ],
      },
      {
        id: 'bsk-ord2', tableId: 'kiosk-203', tableName: 'Kiosk #203 (Beşiktaş)', ticketNo: 'K-203', channel: 'Kiosk', waiterOrCourier: 'Self-Servis', timestamp: now - 4 * 60000, status: 'preparing',
        items: [
          { id: 'bki-302', name: 'Şef Burger', qty: 2, options: ['Orta', 'Yayık Ayran'], done: false, station: 'Izgara / Sıcak' },
          { id: 'bki-303', name: 'Çıtır Patates Kızartması', qty: 2, options: [], done: true, station: 'Soğuk / Başlangıç' },
        ],
      },
      {
        id: 'bsk-ord3', tableId: 'bsk-dl2', tableName: 'Yemeksepeti #YS-8810', ticketNo: 'YS-8810', channel: 'Yemeksepeti', waiterOrCourier: 'Kaan Tunç', timestamp: now - 5 * 60000, status: 'preparing',
        items: [
          { id: 'bki-304', name: 'Adana Kebap', qty: 2, options: [], done: false, station: 'Izgara / Sıcak' },
          { id: 'bki-305', name: 'Hatay Künefe', qty: 1, options: [], done: false, station: 'Tatlı' },
        ],
      },
      {
        id: 'bsk-srv-s2', tableId: 'bsk-s2', tableName: 'Salon 2', ticketNo: 'B-290', channel: 'Masa', waiterOrCourier: 'Melis Y.', timestamp: now - 38 * 60000, status: 'served', servedAt: '18:52', servedBy: 'Melis Y.',
        items: [
          { id: 'bki-s2-1', name: 'Şefin Karışık Izgara', qty: 2, options: ['Orta'], done: true, station: 'Izgara / Sıcak' },
          { id: 'bki-s2-2', name: 'İskender Kebap', qty: 2, options: ['Bol tereyağlı'], done: true, station: 'Izgara / Sıcak' },
          { id: 'bki-s2-3', name: 'Hatay Künefe', qty: 2, options: [], done: true, station: 'Tatlı' },
        ],
      },
    ],
    accountingEntries: [
      {
        id: 'bsk-acc1', voucherNo: 'Z-BSK-201', date: '25.12.2026 19:20', docType: 'Z Raporu Satış Fişi', accountCode: '600.02.001', counterparty: 'Beşiktaş Şube Satışları', paymentChannel: 'Nakit + POS + QR + Multinet', description: '4 kapalı hesap (Beşiktaş şubesi)', netAmount: 7445.46, vatAmount: 744.54, grossAmount: 8190, status: 'Bekliyor',
      },
      {
        id: 'bsk-acc2', voucherNo: 'KOM-BSK-011', date: '25.12.2026 19:18', docType: 'Platform Komisyon Gider Fişi', accountCode: '760.01.005', counterparty: 'Trendyol Yemek Komisyonu', paymentChannel: 'Platform Kesintisi', description: 'Trendyol #TY-5540 (%11 komisyon)', netAmount: 136.58, vatAmount: 27.32, grossAmount: 163.9, status: 'Bekliyor',
      },
    ],
    automationLog: [
      {
        id: 'bsk-auto-1',
        time: '19:20',
        stage: 'payment',
        fromLabel: 'Kasa (Beşiktaş)',
        toLabel: 'Z Raporu + Muhasebe',
        title: 'Salon 3 e-Fatura ile kapatıldı (3.300 ₺)',
        detail: 'Boğaz Denizcilik A.Ş. (VKN: 1780523491) · Muhasebe köprüsüne aktarılmaya hazır.',
        amount: 3300,
        tableId: 'bsk-s3',
        tableName: 'Salon 3',
        targetTab: 'zreport',
      },
    ],
  };
}

export function migrateLegacyTicketsToOrders(
  legacyTickets: KdsTicket[] | undefined,
  tables: RestaurantTable[]
): KitchenOrder[] {
  if (!legacyTickets || !Array.isArray(legacyTickets)) return [];
  return legacyTickets.map((t) => {
    const match = tables.find((tb) =>
      t.sourceLabel.toLowerCase().includes(tb.name.toLowerCase())
    );
    return {
      id: t.id,
      tableId: match?.id ?? t.id,
      tableName: t.sourceLabel,
      ticketNo: t.ticketNo,
      channel: t.channel,
      waiterOrCourier: t.waiterOrCourier,
      items: t.items,
      status: t.status === 'ready' ? 'ready' : 'preparing',
      timestamp: t.createdAt,
      readyAt: t.readyAt,
    };
  });
}

function normalizeOrders(
  existingOrders: KitchenOrder[] | undefined,
  legacyTickets: KdsTicket[] | undefined,
  tables: RestaurantTable[]
): KitchenOrder[] {
  if (Array.isArray(existingOrders)) {
    return existingOrders.map((o) => ({
      ...o,
      status: o.status === 'served' ? 'served' : o.status === 'ready' ? 'ready' : 'preparing',
    }));
  }
  return migrateLegacyTicketsToOrders(legacyTickets, tables);
}

export function getStationForCategory(category: MenuCategory): KdsStation {
  if (category === 'İçecekler') return 'Bar / İçecek';
  if (category === 'Tatlılar') return 'Tatlı';
  if (category === 'Başlangıçlar') return 'Soğuk / Başlangıç';
  return 'Izgara / Sıcak';
}

const MENU_DIETARY_MAP: Record<string, DietaryTag[]> = {
  'mn-corba': ['Vejetaryen'],
  'mn-humus': ['Vejetaryen', 'Glutensiz'],
  'mn-iclikofte': ['Acılı'],
  'mn-adana': ['Acılı'],
  'mn-patates': ['Vejetaryen', 'Glutensiz'],
  'mn-salata': ['Vejetaryen', 'Glutensiz'],
  'mn-ayran': ['Vejetaryen', 'Glutensiz'],
  'mn-salgam': ['Vejetaryen', 'Glutensiz', 'Acılı'],
  'mn-cay': ['Vejetaryen', 'Glutensiz'],
  'mn-kahve': ['Vejetaryen', 'Glutensiz'],
  'mn-kola': ['Vejetaryen', 'Glutensiz'],
  'mn-sutlac': ['Vejetaryen', 'Glutensiz'],
};

const MENU_EN_NAME_MAP: Record<string, string> = {
  'mn-corba': 'Lentil Soup',
  'mn-humus': 'Warm Hummus',
  'mn-iclikofte': 'Stuffed Bulgur Meatball',
  'mn-iskender': 'Iskender Kebab',
  'mn-adana': 'Spicy Adana Kebab',
  'mn-beyti': 'Beyti Kebab',
  'mn-antrikot': 'Grilled Ribeye Steak',
  'mn-burger': 'Chef Special Burger',
  'mn-pide': 'Cheese & Mince Pide',
  'mn-patates': 'French Fries',
  'mn-ayran': 'Traditional Ayran',
  'mn-kola': 'Coca-Cola (330ml)',
  'mn-salgam': 'Turnip Juice (Salgam)',
  'mn-cay': 'Turkish Tea',
  'mn-kahve': 'Turkish Coffee',
  'mn-kunefe': 'Warm Kunefe Dessert',
  'mn-sutlac': 'Baked Rice Pudding',
};

export function getDietaryTagsForItem(item: MenuItem): DietaryTag[] {
  if (item.dietaryTags) return item.dietaryTags;
  return MENU_DIETARY_MAP[item.id] ?? [];
}

export function getMenuDisplayName(item: MenuItem, lang: 'tr' | 'en'): string {
  if (lang === 'en') {
    return item.nameEn || MENU_EN_NAME_MAP[item.id] || item.name;
  }
  return item.name;
}

export const MANAGER_PINS = ['9999', '1234'];

export function ensureBranches(state: ChefOsState): ChefOsState {
  const rootOrders = normalizeOrders(state.orders, state.kdsTickets, state.tables).map((o) => ({
    ...o,
    items: o.items.map((it) => {
      const def = state.menuItems.find((m) => m.name === it.name);
      return {
        ...it,
        station: it.station ?? (def ? def.station ?? getStationForCategory(def.category) : 'Izgara / Sıcak'),
      };
    }),
  }));
  const kadikoySnapshot: BranchSnapshot = state.branches?.kadikoy
    ? {
        ...state.branches.kadikoy,
        orders: normalizeOrders(
          state.branches.kadikoy.orders,
          state.branches.kadikoy.kdsTickets,
          state.branches.kadikoy.tables
        ),
      }
    : {
        tables: state.tables,
        closedChecks: state.closedChecks,
        deliveries: state.deliveries,
        orders: rootOrders,
        accountingEntries: state.accountingEntries,
        nextKioskOrderNo: state.nextKioskOrderNo ?? 104,
      };
  const besiktasSnapshot: BranchSnapshot = state.branches?.besiktas
    ? {
        ...state.branches.besiktas,
        orders: normalizeOrders(
          state.branches.besiktas.orders,
          state.branches.besiktas.kdsTickets,
          state.branches.besiktas.tables
        ),
      }
    : createBesiktasBranchSnapshot();

  const enrichedMenu = enrichMenuItems(state.menuItems).map((m) => ({
    ...m,
    station: m.station ?? getStationForCategory(m.category),
    dietaryTags: m.dietaryTags ?? MENU_DIETARY_MAP[m.id] ?? [],
    nameEn: m.nameEn ?? MENU_EN_NAME_MAP[m.id],
  }));

  return {
    ...state,
    activeBranch: state.activeBranch ?? 'kadikoy',
    nextKioskOrderNo: state.nextKioskOrderNo ?? 104,
    orders: rootOrders,
    menuItems: enrichedMenu,
    openAccounts: enrichOpenAccounts(state.openAccounts),
    supplierAccounts: ensureSupplierAccounts(state.supplierAccounts, state.ingredients),
    supplierLedger: Array.isArray(state.supplierLedger) ? state.supplierLedger : createBaseSupplierLedger(),
    reservations: Array.isArray(state.reservations) ? state.reservations : [],
    wasteLogs: Array.isArray(state.wasteLogs) ? state.wasteLogs : [],
    cancellationLogs: Array.isArray(state.cancellationLogs) ? state.cancellationLogs : [],
    automationLog: Array.isArray(state.automationLog) ? state.automationLog : [],
    branches: {
      kadikoy: kadikoySnapshot,
      besiktas: besiktasSnapshot,
    },
  };
}
