/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Coffee,
  CreditCard,
  Delete,
  Lock,
  LogOut,
  Minus,
  Plus,
  Receipt,
  Send,
  ShoppingBag,
  Smartphone,
  Trash2,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getOptionGroupTitle,
  getSmartOptionsForItem,
  WAITER_STAFF_LIST,
} from '../data/chefosData';
import {
  KitchenOrder,
  MenuCategory,
  MenuItem,
  PortionOption,
  RestaurantTable,
  WaiterNotification,
  WaiterStaff,
  ZoneType,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';
import { getMenuItemImage } from '../utils/menuMedia';

export interface WaiterOrderLinePayload {
  menuItem: MenuItem;
  portionLabel: string;
  unitPrice: number;
  qty: number;
  options: string[];
  note?: string;
}

interface WaiterCartLine {
  cartId: string;
  menuItem: MenuItem;
  portionLabel: string;
  unitPrice: number;
  qty: number;
  options: string[];
  note?: string;
}

interface ChefWaiterTerminalViewProps {
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  orders: KitchenOrder[];
  waiterNotifications: WaiterNotification[];
  selectedTableId: string;
  branchLabel: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectTable: (tableId: string) => void;
  onSubmitWaiterOrder: (
    tableId: string,
    waiterName: string,
    lines: WaiterOrderLinePayload[]
  ) => KitchenOrder | null;
  onToggleKdsItem: (orderId: string, itemId: string) => void;
  onMarkKdsReady: (orderId: string) => void;
  onServeOrder?: (orderId: string, waiterName?: string) => void;
  onAcknowledgeNotification: (notificationId: string) => void;
  onDismissWaiterCall?: (tableId: string) => void;
  onRequestBill: (tableId: string) => void;
  onNavigateTab: (tab: 'tables' | 'cashier' | 'kds', tableId?: string) => void;
}

const BEST_SELLER_IDS = [
  'mn-iskender',
  'mn-adana',
  'mn-ayran',
  'mn-cay',
  'mn-burger',
  'mn-kunefe',
  'mn-pide',
  'mn-kahve',
  'mn-antrikot',
  'mn-patates',
];

const DEFAULT_PORTIONS: PortionOption[] = [
  { label: '1 Porsiyon', multiplier: 1 },
  { label: '1.5 Porsiyon', multiplier: 1.45 },
  { label: 'Duble', multiplier: 1.85 },
];

const CATEGORY_FILTERS: ('Çok Satan' | 'Tümü' | MenuCategory)[] = [
  'Çok Satan',
  'Tümü',
  'Kebaplar',
  'Ana Yemekler',
  'İçecekler',
  'Tatlılar',
  'Başlangıçlar',
];

const ZONE_FILTERS: ('Tümü' | ZoneType)[] = ['Tümü', 'Salon', 'Bahçe', 'Teras'];

function getTableTotal(table: RestaurantTable): number {
  return table.items.reduce(
    (sum, item) => (item.complimentaryReason ? sum : sum + item.qty * item.unitPrice),
    0
  );
}

function formatChronometer(elapsedSec: number): string {
  const safe = Math.max(0, elapsedSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getStatusMeta(status: RestaurantTable['status']): {
  label: string;
  phoneClass: string;
  boardClass: string;
  textClass: string;
} {
  switch (status) {
    case 'bill_requested':
      return {
        label: 'Hesap İstedi',
        phoneClass: 'bg-orange-500/20 border-orange-400 text-orange-100',
        boardClass: 'bg-orange-950/35 border-orange-500/70',
        textClass: 'text-orange-300',
      };
    case 'delayed':
      return {
        label: 'Gecikiyor',
        phoneClass: 'bg-red-500/20 border-red-400 text-red-100',
        boardClass: 'bg-red-950/35 border-red-500/70',
        textClass: 'text-red-300',
      };
    case 'occupied':
      return {
        label: 'Dolu',
        phoneClass: 'bg-amber-500/15 border-amber-500/60 text-amber-100',
        boardClass: 'bg-amber-950/20 border-amber-500/45',
        textClass: 'text-amber-300',
      };
    case 'reserved':
      return {
        label: 'Rezerve',
        phoneClass: 'bg-indigo-500/20 border-indigo-400 text-indigo-100',
        boardClass: 'bg-indigo-950/35 border-indigo-500/70',
        textClass: 'text-indigo-300',
      };
    default:
      return {
        label: 'Boş',
        phoneClass: 'bg-emerald-950/35 border-emerald-600/50 text-emerald-100',
        boardClass: 'bg-slate-900 border-slate-800',
        textClass: 'text-emerald-400',
      };
  }
}

const ProductThumb: React.FC<{ item: MenuItem; size?: 'sm' | 'md' }> = ({ item, size = 'sm' }) => {
  const [failed, setFailed] = useState(false);
  const src = getMenuItemImage(item.id);
  const dim = size === 'sm' ? 'w-10 h-10 rounded-lg' : 'w-14 h-14 rounded-xl';
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dim} object-cover shrink-0 ${item.soldOut ? 'grayscale opacity-60' : ''}`}
      />
    );
  }
  const isDrink = item.category === 'İçecekler';
  return (
    <div
      className={`${dim} bg-gradient-to-br from-slate-800 to-orange-950/60 border border-slate-700/80 flex items-center justify-center shrink-0`}
    >
      {isDrink ? (
        <Coffee size={size === 'sm' ? 16 : 22} className="text-orange-400" />
      ) : (
        <UtensilsCrossed size={size === 'sm' ? 16 : 22} className="text-orange-400" />
      )}
    </div>
  );
};

export const ChefWaiterTerminalView: React.FC<ChefWaiterTerminalViewProps> = ({
  tables,
  menuItems,
  orders,
  waiterNotifications,
  selectedTableId,
  branchLabel,
  soundEnabled,
  onToggleSound,
  onSelectTable,
  onSubmitWaiterOrder,
  onToggleKdsItem,
  onMarkKdsReady,
  onServeOrder,
  onAcknowledgeNotification,
  onDismissWaiterCall,
  onRequestBill,
  onNavigateTab,
}) => {
  // Waiter Authentication State (4-digit PIN)
  const [loggedInWaiter, setLoggedInWaiter] = useState<WaiterStaff | null>(null);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  // Phone UI Navigation State
  const [phoneView, setPhoneView] = useState<'tables' | 'order' | 'alerts'>('tables');
  const [zoneFilter, setZoneFilter] = useState<'Tümü' | ZoneType>('Tümü');
  const [categoryFilter, setCategoryFilter] = useState<'Çok Satan' | 'Tümü' | MenuCategory>('Çok Satan');

  // Product Note & Portion Sheet
  const [activeProduct, setActiveProduct] = useState<MenuItem | null>(null);
  const [sheetPortion, setSheetPortion] = useState<PortionOption>(DEFAULT_PORTIONS[0]);
  const [sheetNotes, setSheetNotes] = useState<string[]>([]);
  const [sheetCustomNote, setSheetCustomNote] = useState<string>('');
  const [sheetQty, setSheetQty] = useState<number>(1);

  // Draft Order Cart & Confirmation
  const [draftLines, setDraftLines] = useState<WaiterCartLine[]>([]);
  const [draftDrawerOpen, setDraftDrawerOpen] = useState<boolean>(false);
  const [sentBanner, setSentBanner] = useState<{ tableName: string; count: number; total: number } | null>(null);

  // Right-side Live Sync State
  const [nowTs, setNowTs] = useState<number>(Date.now());
  const [lastSyncedTableId, setLastSyncedTableId] = useState<string | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [companionTab, setCompanionTab] = useState<'kitchen' | 'tables'>('kitchen');
  const [kitchenSubTab, setKitchenSubTab] = useState<'preparing' | 'ready' | 'served'>('preparing');

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? tables[0] ?? null,
    [tables, selectedTableId]
  );

  const filteredTables = useMemo(
    () => (zoneFilter === 'Tümü' ? tables : tables.filter((t) => t.zone === zoneFilter)),
    [tables, zoneFilter]
  );

  const filteredProducts = useMemo(() => {
    if (categoryFilter === 'Çok Satan') {
      const picks = BEST_SELLER_IDS.map((id) => menuItems.find((m) => m.id === id)).filter(
        (m): m is MenuItem => Boolean(m)
      );
      return picks.length > 0 ? picks : menuItems.slice(0, 10);
    }
    if (categoryFilter === 'Tümü') return menuItems;
    return menuItems.filter((m) => m.category === categoryFilter);
  }, [menuItems, categoryFilter]);

  const draftTotal = useMemo(
    () => draftLines.reduce((s, l) => s + l.qty * l.unitPrice, 0),
    [draftLines]
  );
  const draftCount = useMemo(
    () => draftLines.reduce((s, l) => s + l.qty, 0),
    [draftLines]
  );

  const preparingOrders = useMemo(
    () => orders.filter((o) => o.status === 'preparing'),
    [orders]
  );
  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'ready'),
    [orders]
  );
  const servedOrders = useMemo(
    () => orders.filter((o) => o.status === 'served'),
    [orders]
  );

  const readyAlerts = useMemo(
    () =>
      waiterNotifications.filter(
        (n) =>
          n.type === 'kds_ready' ||
          n.type === 'waiter_call' ||
          n.type === 'bill_request' ||
          n.type === 'qr_payment'
      ),
    [waiterNotifications]
  );

  const unreadReadyAlerts = useMemo(
    () => readyAlerts.filter((n) => !n.acknowledged),
    [readyAlerts]
  );

  const latestUnreadReady = unreadReadyAlerts[0] ?? null;

  const openTablesCount = useMemo(
    () => tables.filter((t) => t.status !== 'empty').length,
    [tables]
  );

  const totalOpenAmount = useMemo(
    () => tables.reduce((s, t) => s + getTableTotal(t), 0),
    [tables]
  );

  // PIN Handlers
  const attemptPinLogin = (pinToCheck: string) => {
    const matched = WAITER_STAFF_LIST.find((w) => w.pin === pinToCheck);
    if (matched) {
      setLoggedInWaiter(matched);
      setPinInput('');
      setPinError('');
      setPhoneView('tables');
    } else {
      setPinError('Hatalı şifre! Örnek: 1234 (Ahmet Garson)');
      setPinInput('');
    }
  };

  const handleDigitPress = (digit: string) => {
    setPinError('');
    if (pinInput.length >= 4) return;
    const next = `${pinInput}${digit}`;
    setPinInput(next);
    if (next.length === 4) {
      window.setTimeout(() => attemptPinLogin(next), 120);
    }
  };

  const handleBackspace = () => {
    setPinError('');
    setPinInput((prev) => prev.slice(0, -1));
  };

  const handleQuickLogin = (staff: WaiterStaff) => {
    setLoggedInWaiter(staff);
    setPinInput('');
    setPinError('');
    setPhoneView('tables');
  };

  const handleLogout = () => {
    setLoggedInWaiter(null);
    setDraftLines([]);
    setDraftDrawerOpen(false);
    setActiveProduct(null);
    setPinInput('');
    setPinError('');
  };

  // Phone Table Selection
  const handlePickTableFromPhone = (tableId: string) => {
    onSelectTable(tableId);
    setDraftLines([]);
    setDraftDrawerOpen(false);
    setPhoneView('order');
  };

  // Product Bottom Sheet
  const openProductSheet = (item: MenuItem) => {
    if (item.soldOut) return;
    const portions = item.portions && item.portions.length > 0 ? item.portions : DEFAULT_PORTIONS;
    setActiveProduct(item);
    setSheetPortion(portions[0]);
    setSheetNotes([]);
    setSheetCustomNote('');
    setSheetQty(1);
  };

  const toggleSheetNote = (note: string) => {
    setSheetNotes((prev) =>
      prev.includes(note) ? prev.filter((n) => n !== note) : [...prev, note]
    );
  };

  const addSheetItemToDraft = () => {
    if (!activeProduct) return;
    const computedPrice = Math.round(activeProduct.price * sheetPortion.multiplier);
    const cleanedNote = sheetCustomNote.trim();
    const cartId = `${activeProduct.id}-${sheetPortion.label}-${sheetNotes.join('|')}-${cleanedNote}-${Date.now()}`;
    setDraftLines((prev) => [
      ...prev,
      {
        cartId,
        menuItem: activeProduct,
        portionLabel: sheetPortion.label,
        unitPrice: computedPrice,
        qty: sheetQty,
        options: sheetNotes,
        note: cleanedNote || undefined,
      },
    ]);
    setActiveProduct(null);
  };

  const adjustDraftQty = (cartId: string, delta: number) => {
    setDraftLines((prev) =>
      prev
        .map((line) => (line.cartId === cartId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  };

  const removeDraftLine = (cartId: string) => {
    setDraftLines((prev) => prev.filter((line) => line.cartId !== cartId));
  };

  // Send Draft Order to Kitchen (KDS) & Cashier Table
  const handleSendDraftToKitchen = () => {
    if (!currentTable || !loggedInWaiter || draftLines.length === 0) return;

    const payload: WaiterOrderLinePayload[] = draftLines.map((l) => ({
      menuItem: l.menuItem,
      portionLabel: l.portionLabel,
      unitPrice: l.unitPrice,
      qty: l.qty,
      options: l.options,
      note: l.note,
    }));

    const createdOrder = onSubmitWaiterOrder(currentTable.id, loggedInWaiter.name, payload);
    setSentBanner({
      tableName: currentTable.name,
      count: draftCount,
      total: draftTotal,
    });
    setLastSyncedTableId(currentTable.id);
    if (createdOrder) {
      setHighlightedOrderId(createdOrder.id);
      window.setTimeout(() => {
        setHighlightedOrderId((prev) => (prev === createdOrder.id ? null : prev));
      }, 6000);
    }
    setDraftLines([]);
    setDraftDrawerOpen(false);

    window.setTimeout(() => {
      setSentBanner(null);
    }, 3800);
    window.setTimeout(() => {
      setLastSyncedTableId((prev) => (prev === currentTable.id ? null : prev));
    }, 4500);
  };

  const availablePortions = useMemo(() => {
    if (!activeProduct) return DEFAULT_PORTIONS;
    if (activeProduct.portions && activeProduct.portions.length > 0) {
      return activeProduct.portions;
    }
    return [{ label: 'Standart', multiplier: 1 }];
  }, [activeProduct]);

  const activeProductOptions = useMemo(
    () => getSmartOptionsForItem(activeProduct),
    [activeProduct]
  );

  const activeProductOptionTitle = useMemo(
    () => getOptionGroupTitle(activeProduct),
    [activeProduct]
  );

  return (
    <div className="space-y-5">
      {/* Top Module Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <h2 className="text-xl font-extrabold text-white tracking-tight">Garson Mobil</h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap min-h-[40px] ${
              soundEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('tables', currentTable?.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            Masalar
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('cashier', currentTable?.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <CreditCard size={14} /> Kasa
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('kds')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 text-xs font-bold text-orange-300 whitespace-nowrap min-h-[40px]"
          >
            <ChefHat size={14} /> Mutfak
          </button>
        </div>
      </div>

      {/* Main Side-by-Side Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[388px_minmax(0,1fr)] gap-6 items-start">
        {/* ==================== 1. SOL TARAF: GARSON TELEFONU ==================== */}
        <div className="w-full flex flex-col items-center">
          <div className="w-full max-w-[374px] rounded-[42px] bg-[#060A14] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[742px] relative">
            {/* Phone Speaker Notch & Status Bar */}
            <div className="bg-slate-950 px-5 pt-2.5 pb-2 flex items-center justify-between text-[11px] font-bold text-slate-300 border-b border-slate-900 shrink-0">
              <span className="font-mono tabular-nums">
                {new Date(nowTs).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <div className="w-20 h-4 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                <span className="w-8 h-1 rounded-full bg-slate-700" />
              </div>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Smartphone size={12} /> POS
              </span>
            </div>

            {/* Live Push Notification Banner inside Smartphone */}
            {latestUnreadReady && (
              <div className="absolute top-12 left-3 right-3 z-40 rounded-2xl bg-emerald-600 text-white shadow-2xl border border-emerald-300/70 p-3 space-y-2">
                <div className="flex items-start gap-2.5">
                  <BellRing size={18} className="shrink-0 mt-0.5 text-emerald-100" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-emerald-100">
                      {latestUnreadReady.type === 'kds_ready'
                        ? 'Mutfak Hazır Bildirimi'
                        : latestUnreadReady.type === 'bill_request'
                        ? 'Hesap İsteği'
                        : latestUnreadReady.type === 'qr_payment'
                        ? 'QR Masadan Ödeme'
                        : 'Garson Çağrısı'}
                      {' · '}
                      {latestUnreadReady.time}
                    </p>
                    <p className="text-xs font-extrabold leading-snug mt-0.5">
                      {latestUnreadReady.message}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (latestUnreadReady.type === 'kds_ready' && latestUnreadReady.orderId && onServeOrder) {
                        onServeOrder(latestUnreadReady.orderId, loggedInWaiter?.name);
                      } else if (latestUnreadReady.type === 'waiter_call' && latestUnreadReady.tableId && onDismissWaiterCall) {
                        onDismissWaiterCall(latestUnreadReady.tableId);
                      } else {
                        onAcknowledgeNotification(latestUnreadReady.id);
                      }
                    }}
                    className="flex-1 py-2 rounded-xl bg-white text-emerald-900 font-extrabold text-xs min-h-[38px] active:scale-[0.98] transition-transform"
                  >
                    {latestUnreadReady.type === 'kds_ready'
                      ? 'Teslim Al & Servis Et'
                      : latestUnreadReady.type === 'waiter_call'
                      ? 'İlgilendim'
                      : 'Tamam'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneView('alerts');
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-800/70 text-white font-bold text-xs min-h-[38px]"
                  >
                    Tümü
                  </button>
                </div>
              </div>
            )}

            {/* SCREEN A: PIN LOGIN */}
            {!loggedInWaiter ? (
              <div className="flex-1 bg-gradient-to-b from-[#0F172A] to-[#0B1120] p-5 flex flex-col justify-between overflow-y-auto">
                <div className="text-center space-y-2 pt-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 mx-auto flex items-center justify-center shadow-lg shadow-orange-950/50">
                    <Lock size={22} className="text-white" />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">Garson Girişi (PIN)</h3>
                  <p className="text-xs text-slate-400">
                    4 haneli personel şifrenizi girerek el terminalini açın
                  </p>

                  {/* 4 PIN Circles */}
                  <div className="flex items-center justify-center gap-3.5 pt-3">
                    {[0, 1, 2, 3].map((idx) => {
                      const filled = pinInput.length > idx;
                      return (
                        <div
                          key={idx}
                          className={`w-4 h-4 rounded-full border-2 transition-colors ${
                            filled
                              ? 'bg-orange-500 border-orange-400'
                              : pinError
                              ? 'border-red-500 bg-transparent'
                              : 'border-slate-600 bg-transparent'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {pinError && (
                    <p className="text-[11px] font-bold text-red-400 pt-1">{pinError}</p>
                  )}
                </div>

                {/* Numeric Keypad */}
                <div className="grid grid-cols-3 gap-2.5 my-3">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigitPress(digit)}
                      className="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-slate-800 text-xl font-extrabold text-white transition-transform tabular-nums"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Sil"
                    className="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-slate-800 flex items-center justify-center text-slate-300"
                  >
                    <Delete size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigitPress('0')}
                    className="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-slate-800 text-xl font-extrabold text-white tabular-nums"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => attemptPinLogin(pinInput)}
                    disabled={pinInput.length < 4}
                    className="h-14 rounded-2xl bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-extrabold transition-colors"
                  >
                    Giriş
                  </button>
                </div>

                {/* Quick Demo PIN Chips */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <p className="text-[11px] font-semibold text-slate-400 text-center">
                    Hızlı Test Girişi (Tek Tık):
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WAITER_STAFF_LIST.map((staff) => (
                      <button
                        key={staff.id}
                        type="button"
                        onClick={() => handleQuickLogin(staff)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-orange-500/20 border border-slate-800 hover:border-orange-500/50 text-left transition-colors min-h-[42px]"
                      >
                        <p className="text-[11px] font-extrabold text-white truncate">
                          {staff.name}
                        </p>
                        <p className="font-mono text-[10px] text-orange-400">PIN: {staff.pin}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* LOGGED-IN WAITER APP */
              <div className="flex-1 flex flex-col bg-[#0B1120] min-h-0">
                {/* Phone App Top Header */}
                <div className="px-3.5 py-2.5 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {phoneView === 'order' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneView('tables');
                          setDraftDrawerOpen(false);
                        }}
                        className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white shrink-0"
                        aria-label="Masalara dön"
                      >
                        <ArrowLeft size={16} />
                      </button>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {phoneView === 'order' && currentTable
                          ? currentTable.name
                          : phoneView === 'alerts'
                          ? 'Mutfak Bildirimleri'
                          : loggedInWaiter.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {phoneView === 'order' && currentTable
                          ? `${currentTable.zone} · Açık: ${formatTL(getTableTotal(currentTable), 0)}`
                          : `${loggedInWaiter.name} · ${loggedInWaiter.role}`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 min-h-[36px] shrink-0"
                    title="Personel değiştir / Kilitle"
                  >
                    <LogOut size={12} /> Çıkış
                  </button>
                </div>

                {/* Confirmation Banner inside phone after sending order */}
                {sentBanner && (
                  <div className="mx-3 mt-2.5 p-3 rounded-xl bg-emerald-600/20 border border-emerald-500/70 flex items-center gap-2.5 text-emerald-100 shrink-0">
                    <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                    <div className="text-xs leading-snug">
                      <p className="font-extrabold">Sipariş Mutfak &amp; Kasaya İletildi</p>
                      <p className="text-[11px] text-emerald-200">
                        {sentBanner.tableName} · {sentBanner.count} kalem · {formatTL(sentBanner.total, 0)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Phone Content Area */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
                  {/* SUBVIEW 1: HIZLI MASA SEÇİMİ */}
                  {phoneView === 'tables' && (
                    <>
                      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                        {ZONE_FILTERS.map((zone) => (
                          <button
                            key={zone}
                            type="button"
                            onClick={() => setZoneFilter(zone)}
                            className={`py-2 rounded-lg text-[11px] font-bold transition-colors min-h-[36px] ${
                              zoneFilter === zone
                                ? 'bg-orange-500 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {zone}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {filteredTables.map((tbl) => {
                          const meta = getStatusMeta(tbl.status);
                          const total = getTableTotal(tbl);
                          const isSelected = currentTable?.id === tbl.id;
                          return (
                            <button
                              key={tbl.id}
                              type="button"
                              onClick={() => handlePickTableFromPhone(tbl.id)}
                              className={`p-2.5 rounded-2xl border-2 text-left flex flex-col justify-between min-h-[82px] active:scale-95 transition-transform ${meta.phoneClass} ${
                                isSelected ? 'ring-2 ring-orange-400' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-xs font-extrabold leading-tight">
                                  {tbl.name}
                                </span>
                              </div>
                              <div className="space-y-0.5 pt-2">
                                <p className="text-[10px] font-bold opacity-90 truncate">
                                  {meta.label}
                                </p>
                                <p className="font-mono text-[11px] font-extrabold tabular-nums">
                                  {total > 0 ? formatTL(total, 0) : `${tbl.seats} Kişi`}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* SUBVIEW 2: HIZLI ÜRÜN & SİPARİŞ */}
                  {phoneView === 'order' && currentTable && (
                    <>
                      {/* Category Filter Scroll */}
                      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {CATEGORY_FILTERS.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryFilter(cat)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors min-h-[38px] ${
                              categoryFilter === cat
                                ? 'bg-orange-500 border-orange-400 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      {/* Big Thumb-Friendly Product Grid */}
                      <div className="grid grid-cols-2 gap-2">
                        {filteredProducts.map((item) => {
                          const qtyInDraft = draftLines
                            .filter((d) => d.menuItem.id === item.id)
                            .reduce((s, d) => s + d.qty, 0);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={item.soldOut}
                              onClick={() => openProductSheet(item)}
                              className={`p-2.5 rounded-2xl border text-left flex flex-col justify-between gap-2 min-h-[96px] active:scale-95 transition-transform relative ${
                                item.soldOut
                                  ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                                  : qtyInDraft > 0
                                  ? 'bg-orange-500/15 border-orange-400'
                                  : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <ProductThumb item={item} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-extrabold text-white leading-tight line-clamp-2">
                                    {item.name}
                                  </p>
                                  {item.soldOut && (
                                    <p className="text-[10px] font-bold text-red-400 mt-0.5">
                                      Tükendi
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-0.5">
                                <span className="font-mono text-xs font-extrabold text-orange-400 tabular-nums">
                                  {formatTL(item.price, 0)}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-[10px] font-extrabold text-slate-200">
                                  {qtyInDraft > 0 ? `${qtyInDraft} Adet` : '+ Ekle'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Quick Existing Table Items Summary */}
                      {currentTable.items.length > 0 && (
                        <div className="p-2.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-300">
                              Adisyondaki Mevcut Ürünler
                            </span>
                            <span className="font-mono font-extrabold text-white tabular-nums">
                              {formatTL(getTableTotal(currentTable), 0)}
                            </span>
                          </div>
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {currentTable.items.slice(-5).map((it) => (
                              <div
                                key={it.id}
                                className="flex items-start justify-between gap-2 text-[11px] text-slate-400"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="truncate block text-slate-300">
                                    {it.qty}x {it.name}
                                  </span>
                                  {it.options.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-0.5">
                                      {it.options.map((opt) => (
                                        <span
                                          key={opt}
                                          className="px-1.5 py-0.5 rounded bg-orange-500/15 border border-orange-500/35 text-[9px] font-bold text-orange-300"
                                        >
                                          {opt}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <span className="font-mono tabular-nums shrink-0 ml-2">
                                  {formatTL(it.qty * it.unitPrice, 0)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* SUBVIEW 3: CANLI BİLDİRİMLER */}
                  {phoneView === 'alerts' && (
                    <div className="space-y-2">
                      {readyAlerts.length === 0 ? (
                        <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
                          <Bell size={28} className="text-slate-600 mx-auto" />
                          <p className="text-xs font-bold text-slate-300">Henüz bildirim yok</p>
                          <p className="text-[11px] text-slate-500">
                            Sağdaki mutfak ekranında bir fişi &ldquo;Hazır&rdquo; yaptığınızda burada canlı olarak görünür.
                          </p>
                        </div>
                      ) : (
                        readyAlerts.map((alert) => (
                          <div
                            key={alert.id}
                            className={`p-3 rounded-2xl border space-y-2 ${
                              !alert.acknowledged
                                ? 'bg-emerald-950/40 border-emerald-500/70'
                                : 'bg-slate-900 border-slate-800 opacity-75'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <p className="text-[10px] font-bold text-emerald-400">
                                  {alert.type === 'kds_ready'
                                    ? 'Mutfak Hazır'
                                    : alert.type === 'bill_request'
                                    ? 'Hesap İstendi'
                                    : alert.type === 'qr_payment'
                                    ? 'QR Ödeme Tamamlandı'
                                    : 'Garson Çağrısı'}
                                  {' · '}
                                  {alert.time}
                                </p>
                                <p className="text-xs font-extrabold text-white leading-snug">
                                  {alert.message}
                                </p>
                              </div>
                            </div>
                            {!alert.acknowledged && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (alert.type === 'kds_ready' && alert.orderId && onServeOrder) {
                                      onServeOrder(alert.orderId, loggedInWaiter?.name);
                                    } else if (alert.type === 'waiter_call' && alert.tableId && onDismissWaiterCall) {
                                      onDismissWaiterCall(alert.tableId);
                                    } else {
                                      onAcknowledgeNotification(alert.id);
                                    }
                                  }}
                                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold min-h-[38px]"
                                >
                                  {alert.type === 'kds_ready'
                                    ? 'Teslim Al & Servis Et'
                                    : alert.type === 'waiter_call'
                                    ? 'İlgilendim'
                                    : 'Onayla'}
                                </button>
                                {alert.type === 'bill_request' && alert.tableId && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateTab('cashier', alert.tableId)}
                                    className="px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold min-h-[38px]"
                                  >
                                    Kasa
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Sticky Draft Bar (Thumb Zone) */}
                {phoneView === 'order' && currentTable && draftLines.length > 0 && (
                  <div className="px-3 pt-2 pb-2 bg-[#0F172A] border-t border-slate-800 space-y-2 shrink-0">
                    {draftDrawerOpen && (
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pb-1">
                        {draftLines.map((line) => (
                          <div
                            key={line.cartId}
                            className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-extrabold text-white truncate">
                                {line.menuItem.name} ({line.portionLabel})
                              </p>
                              {(line.options.length > 0 || line.note) && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {[...line.options, ...(line.note ? [`Not: ${line.note}`] : [])].map((tag) => (
                                    <span
                                      key={tag}
                                      className="px-1.5 py-0.5 rounded bg-orange-500/15 border border-orange-500/35 text-[9px] font-bold text-orange-300"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => adjustDraftQty(line.cartId, -1)}
                                className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-white"
                                aria-label="Azalt"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="font-mono text-xs font-bold text-white w-4 text-center tabular-nums">
                                {line.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustDraftQty(line.cartId, 1)}
                                className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-white"
                                aria-label="Artır"
                              >
                                <Plus size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeDraftLine(line.cartId)}
                                className="w-7 h-7 rounded-lg bg-red-950/60 text-red-400 flex items-center justify-center"
                                aria-label="Sil"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDraftDrawerOpen((v) => !v)}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-left min-h-[50px] shrink-0"
                      >
                        <p className="text-[10px] text-slate-400 font-semibold">
                          {draftCount} Kalem {draftDrawerOpen ? '▼' : '▲'}
                        </p>
                        <p className="font-mono text-xs font-extrabold tabular-nums">
                          {formatTL(draftTotal, 0)}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendDraftToKitchen}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white font-extrabold text-sm flex items-center justify-center gap-2 min-h-[50px] transition-transform shadow-lg shadow-orange-950/50"
                      >
                        <Send size={16} /> Mutfağa Gönder
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom Thumb Navigation Tabs */}
                <div className="grid grid-cols-3 bg-slate-950 border-t border-slate-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPhoneView('tables')}
                    className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-bold min-h-[54px] ${
                      phoneView === 'tables' ? 'text-orange-400' : 'text-slate-400'
                    }`}
                  >
                    <UtensilsCrossed size={18} />
                    <span>Masalar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhoneView('order')}
                    className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-bold min-h-[54px] relative ${
                      phoneView === 'order' ? 'text-orange-400' : 'text-slate-400'
                    }`}
                  >
                    <ShoppingBag size={18} />
                    <span>Sipariş ({draftCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhoneView('alerts')}
                    className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-bold min-h-[54px] relative ${
                      phoneView === 'alerts' ? 'text-orange-400' : 'text-slate-400'
                    }`}
                  >
                    <Bell size={18} />
                    <span>Bildirim ({unreadReadyAlerts.length})</span>
                  </button>
                </div>
              </div>
            )}

            {/* SLIDE-UP BOTTOM SHEET: Hızlı Not & Porsiyon */}
            {activeProduct && (
              <div className="absolute inset-0 z-50 bg-black/70 flex flex-col justify-end">
                <div className="bg-[#0F172A] border-t border-slate-700 rounded-t-3xl p-4 space-y-3.5 max-h-[82%] overflow-y-auto">
                  <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductThumb item={activeProduct} size="md" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-extrabold text-white truncate">
                          {activeProduct.name}
                        </h4>
                        <p className="font-mono text-xs font-bold text-orange-400 tabular-nums">
                          {formatTL(Math.round(activeProduct.price * sheetPortion.multiplier), 0)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(null)}
                      className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0"
                      aria-label="Kapat"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Porsiyon Seçimi */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-300">Porsiyon</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {availablePortions.map((pt) => {
                        const active = sheetPortion.label === pt.label;
                        return (
                          <button
                            key={pt.label}
                            type="button"
                            onClick={() => setSheetPortion(pt)}
                            className={`p-2 rounded-xl border text-center min-h-[46px] ${
                              active
                                ? 'bg-orange-500/20 border-orange-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            <p className="text-[11px] font-extrabold">{pt.label}</p>
                            <p className="font-mono text-[10px] text-orange-300 tabular-nums">
                              {formatTL(Math.round(activeProduct.price * pt.multiplier), 0)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dinamik Ürüne Özel Tercihler */}
                  {activeProductOptions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold text-slate-300">
                          {activeProductOptionTitle}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          {activeProduct.name}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeProductOptions.map((note) => {
                          const picked = sheetNotes.includes(note);
                          return (
                            <button
                              key={note}
                              type="button"
                              onClick={() => toggleSheetNote(note)}
                              className={`px-3 py-2 rounded-xl text-[11px] font-bold border min-h-[38px] transition-colors ${
                                picked
                                  ? 'bg-orange-500 border-orange-400 text-white'
                                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                              }`}
                            >
                              {picked ? `✓ ${note}` : note}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Serbest Not */}
                  <input
                    type="text"
                    value={sheetCustomNote}
                    onChange={(e) => setSheetCustomNote(e.target.value)}
                    placeholder="Özel mutfak notu (opsiyonel)..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                  />

                  {/* Adet + Sepete Ekle */}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSheetQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                        aria-label="Adet azalt"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="font-mono text-sm font-extrabold text-white w-8 text-center tabular-nums">
                        {sheetQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSheetQty((q) => q + 1)}
                        className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                        aria-label="Adet artır"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={addSheetItemToDraft}
                      className="flex-1 py-3 px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold text-xs min-h-[48px]"
                    >
                      Ekle ·{' '}
                      {formatTL(
                        Math.round(activeProduct.price * sheetPortion.multiplier) * sheetQty,
                        0
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================== 2. SAĞ TARAF: SADE CANLI AKIŞ & MASALAR ==================== */}
        <div className="space-y-4 min-w-0">
          {/* Clean 4-Metric Hairline Strip */}
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">Açık Masa</p>
              <p className="font-mono text-xl font-extrabold text-white tabular-nums mt-0.5">
                {openTablesCount}/{tables.length}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">Mutfakta</p>
              <p className="font-mono text-xl font-extrabold text-orange-400 tabular-nums mt-0.5">
                {preparingOrders.length}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">Servise Hazır</p>
              <p className="font-mono text-xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {readyOrders.length}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-slate-400">Açık Adisyon</p>
              <p className="font-mono text-xl font-extrabold text-white tabular-nums mt-0.5">
                {formatTL(totalOpenAmount, 0)}
              </p>
            </div>
          </div>

          {/* Segmented Companion Container */}
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 gap-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setCompanionTab('kitchen')}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                    companionTab === 'kitchen'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ChefHat size={14} /> Mutfak Akışı ({preparingOrders.length + readyOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCompanionTab('tables')}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                    companionTab === 'tables'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Receipt size={14} /> Canlı Masalar ({openTablesCount})
                </button>
              </div>

              {companionTab === 'kitchen' && (
                <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 gap-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setKitchenSubTab('preparing')}
                    className={`px-2.5 py-1 rounded-lg ${
                      kitchenSubTab === 'preparing' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Hazırlanan ({preparingOrders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setKitchenSubTab('ready')}
                    className={`px-2.5 py-1 rounded-lg ${
                      kitchenSubTab === 'ready' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Hazır ({readyOrders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setKitchenSubTab('served')}
                    className={`px-2.5 py-1 rounded-lg ${
                      kitchenSubTab === 'served' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Servis ({servedOrders.length})
                  </button>
                </div>
              )}
            </div>

            {companionTab === 'kitchen' && (
              <div className="p-4">
                {kitchenSubTab === 'preparing' && (
                  preparingOrders.length === 0 ? (
                    <div className="py-10 text-center space-y-1.5">
                      <CheckCircle2 size={28} className="text-emerald-400 mx-auto" />
                      <p className="text-sm font-bold text-white">Mutfakta bekleyen sipariş yok</p>
                      <p className="text-xs text-slate-400">
                        Soldaki el terminalinden gönderilen siparişler anında burada görünür.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[540px] overflow-y-auto pr-1">
                      {preparingOrders.map((order) => {
                        const elapsedSec = Math.floor((nowTs - order.timestamp) / 1000);
                        const elapsedMin = elapsedSec / 60;
                        const isHighlighted = highlightedOrderId === order.id;
                        const borderTone = isHighlighted
                          ? 'border-emerald-400 ring-1 ring-emerald-400/70'
                          : elapsedMin >= 15
                          ? 'border-red-500/70'
                          : elapsedMin >= 8
                          ? 'border-orange-500/60'
                          : 'border-slate-800';
                        const timerTone =
                          elapsedMin >= 15
                            ? 'text-red-400'
                            : elapsedMin >= 8
                            ? 'text-orange-400'
                            : 'text-emerald-400';

                        return (
                          <div
                            key={order.id}
                            className={`rounded-xl bg-slate-900/80 border p-3.5 flex flex-col justify-between gap-3 ${borderTone}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-extrabold text-white">
                                    {order.tableName}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-400">
                                    #{order.ticketNo}
                                  </span>
                                  {isHighlighted && (
                                    <span className="text-[10px] font-extrabold text-emerald-400">
                                      · Yeni
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {order.channel} · {order.waiterOrCourier}
                                </p>
                              </div>

                              <div
                                className={`inline-flex items-center gap-1 font-mono text-sm font-extrabold tabular-nums shrink-0 ${timerTone}`}
                              >
                                <Clock size={14} />
                                {formatChronometer(elapsedSec)}
                              </div>
                            </div>

                            <div className="divide-y divide-slate-800/80">
                              {order.items.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => onToggleKdsItem(order.id, item.id)}
                                  className={`w-full text-left py-2 flex items-start justify-between gap-2 transition-opacity ${
                                    item.done ? 'opacity-55' : ''
                                  }`}
                                >
                                  <div>
                                    <p
                                      className={`text-xs font-extrabold ${
                                        item.done ? 'line-through text-emerald-300' : 'text-white'
                                      }`}
                                    >
                                      {item.qty}x {item.name}
                                    </p>
                                    {item.options.length > 0 && (
                                      <p className="text-[11px] font-semibold text-orange-300 mt-0.5">
                                        {item.options.join(' · ')}
                                      </p>
                                    )}
                                  </div>
                                  <span
                                    className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                                      item.done
                                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                        : 'border-slate-600'
                                    }`}
                                  >
                                    {item.done && <Check size={12} strokeWidth={3} />}
                                  </span>
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() => onMarkKdsReady(order.id)}
                              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[40px] transition-colors"
                            >
                              <CheckCircle2 size={15} /> Hazır (Garsona Bildir)
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}

                {kitchenSubTab === 'ready' && (
                  readyOrders.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      Tezgahta teslim bekleyen hazır sipariş yok.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800 max-h-[540px] overflow-y-auto">
                      {readyOrders.map((order) => (
                        <div
                          key={order.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 font-bold text-amber-200">
                              <span>{order.tableName}</span>
                              <span className="font-mono text-[11px] text-slate-400">
                                #{order.ticketNo} · {order.readyAt ?? '--:--'}
                              </span>
                            </div>
                            <p className="text-slate-300 mt-0.5 truncate">
                              {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                            </p>
                          </div>
                          {onServeOrder && (
                            <button
                              type="button"
                              onClick={() => onServeOrder(order.id, loggedInWaiter?.name)}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shrink-0"
                            >
                              Teslim Al &amp; Servis Et
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                )}

                {kitchenSubTab === 'served' && (
                  servedOrders.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      Henüz servis edilmiş sipariş yok.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800 max-h-[540px] overflow-y-auto">
                      {servedOrders.slice(0, 10).map((order) => (
                        <div
                          key={order.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 font-bold text-emerald-300">
                              <span>{order.tableName}</span>
                              <span className="font-mono text-[11px] text-slate-400">
                                #{order.ticketNo}
                              </span>
                            </div>
                            <p className="text-slate-400 mt-0.5 truncate">
                              {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                            </p>
                          </div>
                          <span className="text-emerald-400 font-bold shrink-0">
                            {order.servedBy ? `${order.servedBy} · ` : ''}
                            {order.servedAt ?? order.readyAt ?? '--:--'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}

            {companionTab === 'tables' && (
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {tables.map((tbl) => {
                    const meta = getStatusMeta(tbl.status);
                    const total = getTableTotal(tbl);
                    const isSelected = currentTable?.id === tbl.id;
                    const isFreshlySynced = lastSyncedTableId === tbl.id;
                    return (
                      <button
                        key={tbl.id}
                        type="button"
                        onClick={() => onSelectTable(tbl.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${meta.boardClass} ${
                          isFreshlySynced
                            ? 'ring-2 ring-emerald-400 border-emerald-400'
                            : isSelected
                            ? 'ring-2 ring-orange-500 border-orange-400'
                            : 'hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-white truncate">{tbl.name}</span>
                          <span className={`text-[10px] font-bold shrink-0 ${meta.textClass}`}>
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-1">
                          {tbl.waiter} · {tbl.items.reduce((s, i) => s + i.qty, 0)} kalem
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="font-mono text-sm font-extrabold text-white tabular-nums">
                            {formatTL(total, 0)}
                          </span>
                          {isFreshlySynced && (
                            <span className="text-[10px] font-bold text-emerald-400">Güncellendi</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Table Live Adisyon Preview (Hairline separated) */}
                {currentTable && (
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          {currentTable.name} · Canlı Adisyon
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {currentTable.waiter} · {currentTable.zone} ·{' '}
                          {getStatusMeta(currentTable.status).label}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {currentTable.items.length > 0 && currentTable.status !== 'bill_requested' && (
                          <button
                            type="button"
                            onClick={() => onRequestBill(currentTable.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-[11px] font-bold text-amber-200"
                          >
                            Hesap İste
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateTab('cashier', currentTable.id)}
                          className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-[11px] font-extrabold text-white"
                        >
                          Kasada Tahsil Et
                        </button>
                      </div>
                    </div>

                    {currentTable.items.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">
                        Bu masada henüz açık sipariş yok. Soldaki telefondan ürün ekleyebilirsiniz.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-800/80 max-h-48 overflow-y-auto">
                        {currentTable.items.map((item) => (
                          <div
                            key={item.id}
                            className="py-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-100 truncate">
                                {item.qty}x {item.name}
                              </p>
                              {item.options.length > 0 && (
                                <p className="text-[11px] text-orange-300 truncate">
                                  {item.options.join(' · ')}
                                </p>
                              )}
                            </div>
                            <span className="font-mono font-bold text-white tabular-nums shrink-0">
                              {formatTL(item.qty * item.unitPrice, 0)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-300">Masa Toplamı</span>
                      <span className="font-mono font-extrabold text-orange-400 tabular-nums">
                        {formatTL(getTableTotal(currentTable), 0)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
