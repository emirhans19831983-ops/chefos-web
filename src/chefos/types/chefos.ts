/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ChefTab =
  | 'tables'
  | 'cashier'
  | 'delivery'
  | 'kds'
  | 'waiter'
  | 'kiosk'
  | 'recipes'
  | 'qrmenu'
  | 'zreport';

export type BranchId = 'kadikoy' | 'besiktas' | 'all';

export type ZoneType = 'Salon' | 'Bahçe' | 'Teras';

export type TableStatus = 'empty' | 'occupied' | 'bill_requested' | 'delayed' | 'reserved';

export type KdsStation = 'Izgara / Sıcak' | 'Soğuk / Başlangıç' | 'Bar / İçecek' | 'Tatlı';

export type DietaryTag = 'Vejetaryen' | 'Acılı' | 'Glutensiz';

export type MenuCategory =
  | 'Başlangıçlar'
  | 'Ana Yemekler'
  | 'Kebaplar'
  | 'İçecekler'
  | 'Tatlılar';

export type MealCardBrand = 'Multinet' | 'Sodexo' | 'Ticket';

export type DeliveryChannel =
  | 'Trendyol Yemek'
  | 'Getir'
  | 'Yemeksepeti'
  | 'Telefon Siparişi';

export type DeliveryStage = 'Hazırlanıyor' | 'Kuryeye Verildi' | 'Teslim Edildi';

export type ComplimentaryReason =
  | 'Müşteri Memnuniyeti'
  | 'Müdavim İkramı'
  | 'Gecikme Telafisi'
  | 'Yönetici İkramı'
  | 'Hatalı Sipariş';

export interface IngredientStock {
  id: string;
  code: string;
  name: string;
  currentQty: number;
  minQty: number;
  unit: 'gr' | 'adet' | 'ml';
  costPerUnit: number; // cost per 1 gr / 1 adet / 1 ml
  supplier: string;
  lastUpdated: string;
}

export interface RecipeIngredientLine {
  ingredientId: string;
  qty: number; // in ingredient unit (e.g., 150 gr, 1 adet)
}

export interface PortionOption {
  label: string;
  multiplier: number;
}

export interface ModifierOption {
  label: string;
  extraPrice: number;
}

export interface ModifierGroup {
  id: string;
  title: string;
  required: boolean;
  multiSelect?: boolean;
  options: ModifierOption[];
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  category: MenuCategory;
  price: number;
  vatRate: 1 | 10 | 20;
  availableOptions: string[];
  recipe: RecipeIngredientLine[];
  soldOut?: boolean;
  description?: string;
  calories?: number;
  allergens?: string[];
  portions?: PortionOption[];
  modifierGroups?: ModifierGroup[];
  upsellIds?: string[];
  station?: KdsStation;
  dietaryTags?: DietaryTag[];
  nameEn?: string;
}

export interface AdisyonItem {
  id: string;
  menuItemId: string;
  name: string;
  category: MenuCategory;
  qty: number;
  unitPrice: number;
  vatRate: 1 | 10 | 20;
  options: string[];
  sentToKds: boolean;
  complimentaryReason?: ComplimentaryReason;
}

export interface RestaurantTable {
  id: string;
  name: string;
  zone: ZoneType;
  seats: number;
  status: TableStatus;
  waiter: string;
  openedAt?: number; // timestamp ms
  customerNote?: string;
  guestCount: number;
  items: AdisyonItem[];
  lastClosedText?: string;
  waiterCallActive?: boolean;
  waiterCallReason?: string;
  lastQrOrderAt?: string;
  issuedEDocumentNo?: string;
  issuedEDocumentType?: 'e-Adisyon' | 'e-Fatura Taslağı';
  reservationId?: string;
}

export interface PaymentBreakdown {
  cash: number;
  pos: number;
  qrAmount?: number;
  mealCard: number;
  mealCardBrand: MealCardBrand;
  openAccount: number;
  openAccountName?: string;
  walletAmount?: number;
  walletCustomerId?: string;
  walletCustomerName?: string;
  walletRemainingBalance?: number;
}

export interface ClosedCheck {
  id: string;
  checkNo: string;
  closedAt: string;
  sourceName: string;
  channel: 'Masa' | 'Kiosk' | DeliveryChannel;
  subtotal: number;
  discountAmount: number;
  complimentaryAmount: number;
  complimentaryReason?: string;
  vatBreakdown: { rate: 1 | 10 | 20; net: number; vat: number }[];
  total: number;
  commissionRate: number;
  commissionAmount: number;
  payments: PaymentBreakdown;
  itemCount: number;
  eDocumentType?: 'e-Adisyon' | 'e-Fatura Taslağı';
  eDocumentNo?: string;
  taxId?: string;
  companyName?: string;
  tipAmount?: number;
  serviceFee?: number;
  waiterName?: string;
  soldItemsSummary?: { menuItemId: string; name: string; qty: number; revenue: number }[];
}

export interface OpenAccountDebt {
  id: string;
  customerName: string;
  phone?: string;
  note: string;
  totalDebt: number;
  lastVisit: string;
  walletBalance?: number;
  cardCode?: string;
}

export interface CallerIdCustomer {
  phone: string;
  name: string;
  address: string;
  district: string;
  favoriteNote?: string;
}

export interface DeliveryOrder {
  id: string;
  orderNo: string;
  channel: DeliveryChannel;
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  courier: string;
  stage: DeliveryStage;
  createdAt: number; // timestamp ms
  items: { name: string; menuItemId: string; qty: number; unitPrice: number; vatRate: 1 | 10 | 20; options?: string[] }[];
  subtotal: number;
  commissionRate: number;
  commissionAmount: number;
  paymentLabel: string;
}

export type KitchenOrderStatus = 'preparing' | 'ready' | 'served';

export interface KitchenOrderItem {
  id: string;
  name: string;
  qty: number;
  options: string[];
  done: boolean;
  station?: KdsStation;
  cancelled?: boolean;
  cancelReason?: string;
}

export interface KitchenOrder {
  id: string;
  tableId: string;
  tableName: string;
  ticketNo: string;
  channel: 'Masa' | 'Kiosk' | DeliveryChannel;
  waiterOrCourier: string;
  items: KitchenOrderItem[];
  status: KitchenOrderStatus;
  timestamp: number; // timestamp ms
  readyAt?: string;
  servedAt?: string;
  servedBy?: string;
}

export type KdsTicketItem = KitchenOrderItem;

export interface KdsTicket {
  id: string;
  ticketNo: string;
  sourceLabel: string;
  channel: 'Masa' | 'Kiosk' | DeliveryChannel;
  waiterOrCourier: string;
  createdAt: number; // timestamp ms
  items: KdsTicketItem[];
  status: 'active' | 'ready';
  readyAt?: string;
}

export interface SupplierDraftOrder {
  id: string;
  draftNo: string;
  date: string;
  ingredientId: string;
  ingredientName: string;
  supplier: string;
  orderQty: number;
  unit: 'gr' | 'adet' | 'ml';
  estimatedCost: number;
  status: 'Taslak' | 'Sipariş Verildi' | 'Teslim Alındı';
}

export interface AccountingEntry {
  id: string;
  voucherNo: string;
  date: string;
  docType:
    | 'Z Raporu Satış Fişi'
    | 'Platform Komisyon Gider Fişi'
    | 'Açık Hesap (Veresiye) Fişi'
    | 'Mutfak Sarf Fişi'
    | 'Tahsilat Makbuzu'
    | 'e-Adisyon'
    | 'e-Fatura Taslağı'
    | 'Cüzdan Bakiye Yükleme'
    | 'Tedarikçi Mal Alım Fişi'
    | 'Tedarikçi Cari Ödeme Makbuzu';
  accountCode: string;
  counterparty: string;
  paymentChannel: string;
  description: string;
  netAmount: number;
  vatAmount: number;
  grossAmount: number;
  status: 'Bekliyor' | 'Muhasebeye Aktarıldı';
  exportedAt?: string;
  taxId?: string;
}

export interface OfflineQueueItem {
  id: string;
  time: string;
  action: string;
  description: string;
  amount: number;
}

export interface WaiterStaff {
  id: string;
  name: string;
  pin: string;
  role: string;
}

export interface WaiterNotification {
  id: string;
  time: string;
  message: string;
  type?:
    | 'kds_ready'
    | 'qr_order'
    | 'waiter_call'
    | 'bill_request'
    | 'qr_payment'
    | 'kiosk_order'
    | 'waiter_order';
  orderId?: string;
  tableId?: string;
  tableName?: string;
  itemsSummary?: string;
  totalAmount?: number;
  acknowledged?: boolean;
}

export type AutomationStage =
  | 'order'
  | 'kitchen'
  | 'service'
  | 'stock'
  | 'call'
  | 'payment';

export interface AutomationEvent {
  id: string;
  time: string;
  stage: AutomationStage;
  fromLabel: string;
  toLabel: string;
  title: string;
  detail?: string;
  amount?: number;
  tableId?: string;
  tableName?: string;
  targetTab?: ChefTab;
}

export interface BranchSnapshot {
  tables: RestaurantTable[];
  closedChecks: ClosedCheck[];
  deliveries: DeliveryOrder[];
  orders: KitchenOrder[];
  kdsTickets?: KdsTicket[];
  accountingEntries: AccountingEntry[];
  nextKioskOrderNo: number;
  automationLog?: AutomationEvent[];
}

export interface TableReservation {
  id: string;
  tableId: string;
  tableName: string;
  customerName: string;
  phone: string;
  dateTime: string;
  guestCount: number;
  note?: string;
  status: 'Bekliyor' | 'Oturtuldu' | 'İptal';
}

export interface WasteLogEntry {
  id: string;
  date: string;
  ingredientId: string;
  ingredientName: string;
  qty: number;
  unit: 'gr' | 'adet' | 'ml';
  estimatedLoss: number;
  reason: 'Fire / Bozulma' | 'Personel Yemeği' | 'Hatalı Üretim' | 'Sayım Eksiği' | 'Sayım Fazlası';
  note?: string;
}

export interface CancellationLogEntry {
  id: string;
  time: string;
  tableName: string;
  itemName: string;
  qty: number;
  amount: number;
  reason: string;
  approvedBy: string;
  restoredToStock: boolean;
}

export type SupplierPaymentMethod = 'Nakit' | 'Banka / Havale' | 'Kredi Kartı';

export interface SupplierAccount {
  id: string;
  supplierName: string;
  phone?: string;
  taxId?: string;
  totalDebt: number;
  totalPurchased: number;
  totalPaid: number;
  lastActivity: string;
}

export interface SupplierLedgerEntry {
  id: string;
  date: string;
  supplierId: string;
  supplierName: string;
  type: 'Alım (Borç)' | 'Kasa Ödemesi';
  docNo: string;
  description: string;
  paymentChannel?: SupplierPaymentMethod;
  amount: number;
}

export interface ChefOsState {
  activeScenario: 'default' | 'busy_evening' | 'critical_stock' | 'z_report';
  activeBranch?: BranchId;
  branches?: Record<'kadikoy' | 'besiktas', BranchSnapshot>;
  nextKioskOrderNo?: number;
  isOffline: boolean;
  offlineQueue: OfflineQueueItem[];
  criticalStockBannerVisible: boolean;
  commissionRates: Record<DeliveryChannel, number>;
  ingredients: IngredientStock[];
  menuItems: MenuItem[];
  tables: RestaurantTable[];
  closedChecks: ClosedCheck[];
  openAccounts: OpenAccountDebt[];
  callerDirectory: CallerIdCustomer[];
  deliveries: DeliveryOrder[];
  orders: KitchenOrder[];
  kdsTickets?: KdsTicket[];
  supplierDrafts: SupplierDraftOrder[];
  supplierAccounts?: SupplierAccount[];
  supplierLedger?: SupplierLedgerEntry[];
  accountingEntries: AccountingEntry[];
  waiterNotifications: WaiterNotification[];
  reservations?: TableReservation[];
  wasteLogs?: WasteLogEntry[];
  cancellationLogs?: CancellationLogEntry[];
  automationLog?: AutomationEvent[];
}
