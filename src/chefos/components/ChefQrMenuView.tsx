/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  Coffee,
  CreditCard,
  Download,
  Flame,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Trash2,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getDietaryTagsForItem,
  getMenuDisplayName,
  getOptionGroupTitle,
  getSmartOptionsForItem,
} from '../data/chefosData';
import {
  DietaryTag,
  KitchenOrder,
  MenuCategory,
  MenuItem,
  OpenAccountDebt,
  PortionOption,
  RestaurantTable,
  WaiterNotification,
  ZoneType,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';
import { getMenuItemImage } from '../utils/menuMedia';
import { playChefChime } from '../utils/sound';

export interface QrOrderLinePayload {
  menuItem: MenuItem;
  portionLabel: string;
  unitPrice: number;
  qty: number;
  options: string[];
  note?: string;
}

interface ChefQrMenuViewProps {
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  orders?: KitchenOrder[];
  openAccounts?: OpenAccountDebt[];
  waiterNotifications: WaiterNotification[];
  selectedTableId: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectTable: (tableId: string) => void;
  onSubmitQrOrder: (tableId: string, lines: QrOrderLinePayload[]) => void;
  onQrCallWaiter: (tableId: string, reason: string) => void;
  onQrRequestBill: (tableId: string) => void;
  onQrPayTable?: (
    tableId: string,
    payload: {
      method: 'card' | 'qr_wallet' | 'prepaid_wallet';
      tipAmount: number;
      walletCustomerId?: string;
    }
  ) => { checkNo: string; total: number } | null;
  onServeOrder?: (orderId: string) => void;
  onAcknowledgeNotification: (notificationId: string) => void;
  onDismissWaiterCall: (tableId: string) => void;
  onNavigateTab: (tab: 'tables' | 'cashier' | 'kds' | 'recipes' | 'zreport', tableId?: string) => void;
}

interface QrCartLine {
  cartId: string;
  menuItemId: string;
  name: string;
  portionLabel: string;
  unitPrice: number;
  qty: number;
  options: string[];
  note?: string;
}

type QrSubTab = 'simulator' | 'qrcodes';

const CATEGORIES: ('Tümü' | MenuCategory)[] = [
  'Tümü',
  'Başlangıçlar',
  'Kebaplar',
  'Ana Yemekler',
  'İçecekler',
  'Tatlılar',
];

const ZONES: ('Tümü' | ZoneType)[] = ['Tümü', 'Salon', 'Bahçe', 'Teras'];

const WAITER_REASONS = [
  'Servis & Peçete İsteği',
  'Su & Buz İsteği',
  'Masa Düzenleme / Temizlik',
  'Genel Yardım',
];

function getTableQrUrl(table: RestaurantTable): string {
  return `https://qr.chefos.tr/masa/${table.id}?ad=${encodeURIComponent(table.name)}`;
}

function getTableTotal(table: RestaurantTable): number {
  return table.items.reduce(
    (sum, item) => (item.complimentaryReason ? sum : sum + item.qty * item.unitPrice),
    0
  );
}

const ProductPhoto: React.FC<{ item: MenuItem; className?: string }> = ({
  item,
  className = 'w-full h-full object-cover',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getMenuItemImage(item.id);

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  // Tasteful domain SVG fallback for beverages or unavailable assets
  const isDrink = item.category === 'İçecekler';
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1.5 text-center p-3 ${
        isDrink
          ? 'bg-gradient-to-br from-slate-800 via-slate-900 to-orange-950/60'
          : 'bg-gradient-to-br from-slate-800 to-slate-900'
      } ${className}`}
    >
      {isDrink ? (
        <Coffee size={28} className="text-orange-400" />
      ) : (
        <UtensilsCrossed size={26} className="text-orange-400" />
      )}
      <span className="text-[11px] font-bold text-slate-200 leading-tight line-clamp-2">
        {item.category}
      </span>
    </div>
  );
};

export const ChefQrMenuView: React.FC<ChefQrMenuViewProps> = ({
  tables,
  menuItems,
  orders = [],
  openAccounts = [],
  waiterNotifications,
  selectedTableId,
  soundEnabled,
  onToggleSound,
  onSelectTable,
  onSubmitQrOrder,
  onQrCallWaiter,
  onQrRequestBill,
  onQrPayTable,
  onServeOrder,
  onAcknowledgeNotification,
  onDismissWaiterCall,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<QrSubTab>('simulator');
  const [companionTab, setCompanionTab] = useState<'table' | 'notifications'>('table');
  const [activeCategory, setActiveCategory] = useState<'Tümü' | MenuCategory>('Tümü');
  const [dietaryFilter, setDietaryFilter] = useState<'Tümü' | DietaryTag>('Tümü');
  const [menuLang, setMenuLang] = useState<'tr' | 'en'>('tr');
  const [zoneFilter, setZoneFilter] = useState<'Tümü' | ZoneType>('Tümü');
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Mobile Simulator State
  const [cart, setCart] = useState<QrCartLine[]>([]);
  const [inspectItem, setInspectItem] = useState<MenuItem | null>(null);
  const [pickedPortion, setPickedPortion] = useState<PortionOption>({ label: '1 Porsiyon', multiplier: 1 });
  const [pickedOptions, setPickedOptions] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [callPickerOpen, setCallPickerOpen] = useState(false);
  const [qrPayOpen, setQrPayOpen] = useState(false);
  const [qrPayMethod, setQrPayMethod] = useState<'card' | 'qr_wallet' | 'prepaid_wallet'>('card');
  const [qrTipPercent, setQrTipPercent] = useState<0 | 5 | 10 | 15>(0);
  const [qrWalletId, setQrWalletId] = useState<string>(openAccounts[0]?.id ?? '');
  const [qrPaidReceipt, setQrPaidReceipt] = useState<{ checkNo: string; total: number; tableName: string } | null>(null);
  const [qrPayError, setQrPayError] = useState<string | null>(null);
  const [phoneFeedback, setPhoneFeedback] = useState<string | null>(null);
  const [phoneClock, setPhoneClock] = useState<string>(() =>
    new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhoneClock(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const testTable = useMemo(
    () =>
      tables.find((t) => t.id === selectedTableId) ??
      tables.find((t) => t.id === 'b-5') ??
      tables[0],
    [tables, selectedTableId]
  );

  const visibleMenu = useMemo(
    () =>
      menuItems.filter((m) => {
        if (activeCategory !== 'Tümü' && m.category !== activeCategory) return false;
        if (dietaryFilter !== 'Tümü' && !getDietaryTagsForItem(m).includes(dietaryFilter)) return false;
        return true;
      }),
    [menuItems, activeCategory, dietaryFilter]
  );

  const filteredTables = useMemo(
    () => (zoneFilter === 'Tümü' ? tables : tables.filter((t) => t.zone === zoneFilter)),
    [tables, zoneFilter]
  );

  const soldOutCount = useMemo(() => menuItems.filter((m) => m.soldOut).length, [menuItems]);
  const activeCount = menuItems.length - soldOutCount;

  // Synchronize cart line prices & sold-out availability in real time whenever menuItems changes
  const liveCartLines = useMemo(() => {
    return cart.map((line) => {
      const def = menuItems.find((m) => m.id === line.menuItemId);
      const portionDef = def?.portions?.find((p) => p.label === line.portionLabel);
      const multiplier = portionDef?.multiplier ?? 1;
      const syncedPrice = def ? Math.round(def.price * multiplier) : line.unitPrice;
      return {
        ...line,
        unitPrice: syncedPrice,
        soldOut: Boolean(def?.soldOut),
        menuItem: def,
      };
    });
  }, [cart, menuItems]);

  const cartItemCount = useMemo(
    () => liveCartLines.reduce((sum, l) => sum + l.qty, 0),
    [liveCartLines]
  );
  const cartTotal = useMemo(
    () =>
      liveCartLines.reduce(
        (sum, l) => (l.soldOut ? sum : sum + l.qty * l.unitPrice),
        0
      ),
    [liveCartLines]
  );
  const hasSoldOutInCart = liveCartLines.some((l) => l.soldOut);

  const qrNotifications = useMemo(
    () => waiterNotifications.slice(0, 12),
    [waiterNotifications]
  );
  const unacknowledgedCount = useMemo(
    () => waiterNotifications.filter((n) => !n.acknowledged).length,
    [waiterNotifications]
  );

  const triggerPhoneFeedback = (msg: string) => {
    setPhoneFeedback(msg);
    window.setTimeout(() => {
      setPhoneFeedback((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const openItemSheet = (item: MenuItem) => {
    if (item.soldOut) return;
    const defaultPortion = item.portions?.[0] ?? { label: '1 Porsiyon', multiplier: 1 };
    setInspectItem(item);
    setPickedPortion(defaultPortion);
    setPickedOptions([]);
    setItemNote('');
    setItemQty(1);
  };

  const handleAddToCartFromSheet = () => {
    if (!inspectItem || inspectItem.soldOut) return;
    const unitPrice = Math.round(inspectItem.price * pickedPortion.multiplier);
    const trimmedNote = itemNote.trim();
    const cartKey = `${inspectItem.id}|${pickedPortion.label}|${[...pickedOptions].sort().join(',')}|${trimmedNote}`;
    setCart((prev) => {
      const existing = prev.find((l) => l.cartId === cartKey);
      if (existing) {
        return prev.map((l) => (l.cartId === cartKey ? { ...l, qty: l.qty + itemQty } : l));
      }
      return [
        ...prev,
        {
          cartId: cartKey,
          menuItemId: inspectItem.id,
          name: inspectItem.name,
          portionLabel: pickedPortion.label,
          unitPrice,
          qty: itemQty,
          options: pickedOptions,
          note: trimmedNote || undefined,
        },
      ];
    });
    const addedName = inspectItem.name;
    setInspectItem(null);
    triggerPhoneFeedback(`${itemQty}x ${addedName} sepete eklendi.`);
  };

  const handleSendCartOrder = () => {
    if (!testTable) return;
    const validLines: QrOrderLinePayload[] = [];
    liveCartLines.forEach((l) => {
      if (l.soldOut || !l.menuItem) return;
      validLines.push({
        menuItem: l.menuItem,
        portionLabel: l.portionLabel,
        unitPrice: l.unitPrice,
        qty: l.qty,
        options: l.options,
        note: l.note,
      });
    });
    if (validLines.length === 0) return;

    onSubmitQrOrder(testTable.id, validLines);
    setCart([]);
    setCartOpen(false);
    triggerPhoneFeedback(`Siparişiniz mutfağa ve garsona iletildi (${testTable.name}).`);
  };

  const handleQuickWaiterCall = (reason: string) => {
    if (!testTable) return;
    onQrCallWaiter(testTable.id, reason);
    setCallPickerOpen(false);
    triggerPhoneFeedback(`Garson çağrınız iletildi: ${reason}`);
  };

  const handleQuickBillRequest = () => {
    if (!testTable) return;
    onQrRequestBill(testTable.id);
    triggerPhoneFeedback('Hesap talebiniz kasaya ve garsona iletildi.');
  };

  const handleDownloadSingleQrSvg = (table: RestaurantTable) => {
    const container = document.getElementById(`qr-svg-wrap-${table.id}`);
    const svgEl = container?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chefos-qr-${table.name.toLowerCase().replace(/\s+/g, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTriggerPrint = () => {
    setShowPrintModal(true);
  };

  const statusTone = (table: RestaurantTable) => {
    if (table.status === 'bill_requested' || table.waiterCallActive) {
      return {
        label: table.waiterCallActive && table.status === 'bill_requested'
          ? 'Hesap & Garson Çağrısı'
          : table.status === 'bill_requested'
          ? 'Hesap İstendi'
          : 'Garson Çağrısı',
        cls: 'bg-orange-500/20 border-orange-500 text-orange-200',
        text: 'text-orange-400',
      };
    }
    if (table.status === 'delayed') {
      return { label: 'Gecikmiş', cls: 'bg-red-500/20 border-red-500 text-red-200', text: 'text-red-400' };
    }
    if (table.status === 'occupied') {
      return { label: 'Dolu', cls: 'bg-blue-500/20 border-blue-500 text-blue-200', text: 'text-blue-400' };
    }
    return { label: 'Boş', cls: 'bg-emerald-500/20 border-emerald-500 text-emerald-200', text: 'text-emerald-400' };
  };

  const activeTableTone = testTable ? statusTone(testTable) : null;
  const activeTableTotal = testTable ? getTableTotal(testTable) : 0;

  const tableOrders = useMemo(
    () => (testTable ? orders.filter((o) => o.tableId === testTable.id) : []),
    [orders, testTable]
  );
  const latestTableOrder = tableOrders[0] ?? null;
  const readyTableOrder = useMemo(
    () => tableOrders.find((o) => o.status === 'ready') ?? null,
    [tableOrders]
  );
  const qrTipAmount = useMemo(
    () => Math.round(activeTableTotal * (qrTipPercent / 100)),
    [activeTableTotal, qrTipPercent]
  );
  const qrPayGrandTotal = Math.round((activeTableTotal + qrTipAmount) * 100) / 100;
  const selectedQrWallet = useMemo(
    () => openAccounts.find((a) => a.id === qrWalletId) ?? openAccounts[0] ?? null,
    [openAccounts, qrWalletId]
  );

  const handleConfirmQrPay = () => {
    if (!testTable || !onQrPayTable || activeTableTotal <= 0) return;
    if (qrPayMethod === 'prepaid_wallet') {
      const avail = selectedQrWallet?.walletBalance ?? 0;
      if (!selectedQrWallet || qrPayGrandTotal > avail) {
        setQrPayError(`Yetersiz cüzdan bakiyesi (Mevcut: ${formatTL(avail, 0)})`);
        return;
      }
    }
    setQrPayError(null);
    const res = onQrPayTable(testTable.id, {
      method: qrPayMethod,
      tipAmount: qrTipAmount,
      walletCustomerId: qrPayMethod === 'prepaid_wallet' ? selectedQrWallet?.id : undefined,
    });
    if (res) {
      setQrPaidReceipt({
        checkNo: res.checkNo,
        total: res.total,
        tableName: testTable.name,
      });
      triggerPhoneFeedback(`${testTable.name} ödemesi tamamlandı (${formatTL(res.total, 0)}).`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Screen UI (Hidden on Print) */}
      <div className="no-print space-y-5">
        {/* Top Module Header + Sub-tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">QR Menü</h2>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors min-h-[38px] ${
                soundEnabled
                  ? 'bg-slate-900 border-emerald-500/40 text-emerald-300 hover:bg-slate-800'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
            </button>

            <div className="inline-flex p-1 bg-slate-900 border border-slate-800 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setSubTab('simulator')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap min-h-[36px] transition-colors ${
                  subTab === 'simulator' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone size={14} /> Canlı Mobil Simülasyon
              </button>
              <button
                type="button"
                onClick={() => setSubTab('qrcodes')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap min-h-[36px] transition-colors ${
                  subTab === 'qrcodes' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <QrCode size={14} /> Masa QR Kodları ({tables.length})
              </button>
            </div>
          </div>
        </div>

        {/* SUB-TAB 1: CANLI MOBİL SİMÜLASYON (SIDE BY SIDE) */}
        {subTab === 'simulator' && testTable && (
          <div className="space-y-4">
            {/* Test Table Selector Toolbar */}
            <div className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="qr-test-table" className="text-xs font-extrabold text-orange-400 whitespace-nowrap">
                  Test Masası Seç:
                </label>
                <select
                  id="qr-test-table"
                  value={testTable.id}
                  onChange={(e) => onSelectTable(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white min-w-[200px]"
                >
                  {(['Salon', 'Bahçe', 'Teras'] as ZoneType[]).map((z) => (
                    <optgroup key={z} label={z}>
                      {tables
                        .filter((t) => t.zone === z)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} — {t.zone} ({t.seats} Kişilik)
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
                <div className="hidden sm:flex items-center gap-1.5">
                  {['b-5', 's-2', 't-1'].map((quickId) => {
                    const qt = tables.find((t) => t.id === quickId);
                    if (!qt) return null;
                    const active = testTable.id === qt.id;
                    return (
                      <button
                        key={qt.id}
                        type="button"
                        onClick={() => onSelectTable(qt.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-orange-500 border-orange-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {qt.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-400 font-mono tabular-nums">
                  Satışta: <strong className="text-emerald-400">{activeCount}</strong>
                  {' · '}
                  Tükendi: <strong className={soldOutCount > 0 ? 'text-red-400' : 'text-slate-300'}>{soldOutCount}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('recipes')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-orange-300 whitespace-nowrap"
                >
                  <RefreshCw size={12} /> Fiyat / Stok Düzenle
                </button>
              </div>
            </div>

            {/* Side-by-Side Split: Left Smartphone Frame | Right Live ChefOS Panel */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* LEFT: SMARTPHONE SIMULATOR */}
              <div className="xl:col-span-5 flex justify-center">
                <div className="w-full max-w-[392px] rounded-[46px] p-[11px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-2xl shadow-black/60 border border-slate-600/60">
                  <div className="relative bg-[#0E131F] rounded-[36px] overflow-hidden flex flex-col h-[740px] border border-slate-950">
                    {/* Dynamic Island + Phone Status Bar */}
                    <div className="bg-[#0B0F1A] px-6 pt-2.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-300 shrink-0">
                      <span className="font-mono tabular-nums">{phoneClock}</span>
                      <div className="w-24 h-5 rounded-full bg-black border border-slate-800/80" aria-hidden="true" />
                      <span className="text-[10px] font-mono text-slate-400">QR 5G</span>
                    </div>

                    {/* In-Phone Restaurant Brand Header */}
                    <div className="bg-[#0F172A] px-4 py-3 border-b border-slate-800 shrink-0 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0">
                            <ChefHat size={18} className="text-white" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-white truncate">
                              ChefOS Ocakbaşı
                            </p>
                            <p className="text-[11px] text-orange-400 font-semibold truncate">
                              {testTable.name} · {testTable.zone} · Dijital Menü
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-extrabold">
                            <button
                              type="button"
                              onClick={() => setMenuLang('tr')}
                              className={`px-1.5 py-0.5 rounded ${menuLang === 'tr' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}
                            >
                              TR
                            </button>
                            <button
                              type="button"
                              onClick={() => setMenuLang('en')}
                              className={`px-1.5 py-0.5 rounded ${menuLang === 'en' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}
                            >
                              EN
                            </button>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block">{menuLang === 'en' ? 'Check' : 'Adisyon'}</span>
                            <span className="text-xs font-mono font-bold text-white tabular-nums">
                              {formatTL(activeTableTotal, 0)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Guest Actions: Garson Çağır, Hesap İste & QR ile Öde */}
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCallPickerOpen(true)}
                          className="min-h-[40px] px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <BellRing size={12} className="text-orange-400 shrink-0" />
                          <span className="truncate">Garson Çağır</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleQuickBillRequest}
                          className="min-h-[40px] px-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/50 text-orange-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <Receipt size={12} className="shrink-0" />
                          <span className="truncate">Hesap İste</span>
                        </button>
                        <button
                          type="button"
                          disabled={activeTableTotal <= 0 || !onQrPayTable}
                          onClick={() => {
                            setQrPaidReceipt(null);
                            setQrPayError(null);
                            setQrTipPercent(0);
                            setQrPayOpen(true);
                          }}
                          className="min-h-[40px] px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-extrabold flex items-center justify-center gap-1 transition-colors"
                        >
                          <CreditCard size={12} className="shrink-0" />
                          <span className="truncate">QR ile Öde</span>
                        </button>
                      </div>

                      {/* Live 4-Step Order Journey inside Guest Phone */}
                      {latestTableOrder && testTable.items.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-slate-300">
                              Canlı Sipariş Takibi (#{latestTableOrder.ticketNo})
                            </span>
                            <span
                              className={`font-extrabold ${
                                latestTableOrder.status === 'served'
                                  ? 'text-emerald-400'
                                  : latestTableOrder.status === 'ready'
                                  ? 'text-amber-300'
                                  : 'text-orange-400'
                              }`}
                            >
                              {latestTableOrder.status === 'served'
                                ? 'Servis Edildi ✓'
                                : latestTableOrder.status === 'ready'
                                ? 'Hazır · Garson Getiriyor'
                                : 'Mutfakta Hazırlanıyor'}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-[9px] font-bold text-center">
                            {[
                              { label: 'Alındı', done: true },
                              {
                                label: 'Mutfakta',
                                done: true,
                                active: latestTableOrder.status === 'preparing',
                              },
                              {
                                label: 'Hazır',
                                done:
                                  latestTableOrder.status === 'ready' ||
                                  latestTableOrder.status === 'served',
                                active: latestTableOrder.status === 'ready',
                              },
                              {
                                label: 'Servis',
                                done: latestTableOrder.status === 'served',
                                active: latestTableOrder.status === 'served',
                              },
                            ].map((step) => (
                              <div
                                key={step.label}
                                className={`py-1 rounded-md border ${
                                  step.active
                                    ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                                    : step.done
                                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                    : 'bg-slate-900 border-slate-800 text-slate-500'
                                }`}
                              >
                                {step.label}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* In-Phone Feedback Toast */}
                    {phoneFeedback && (
                      <div className="mx-3 mt-2 px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/60 text-emerald-100 text-[11px] font-semibold flex items-center gap-2 shrink-0">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                        <span>{phoneFeedback}</span>
                      </div>
                    )}

                    {/* Category Filter Strip */}
                    <div className="px-3 py-2.5 bg-[#0E131F] border-b border-slate-800/80 space-y-2 shrink-0">
                      <div className="flex gap-1.5 overflow-x-auto">
                        {CATEGORIES.map((cat) => {
                          const active = activeCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setActiveCategory(cat)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors min-h-[34px] ${
                                active
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex gap-1.5 overflow-x-auto">
                        {(['Tümü', 'Vejetaryen', 'Acılı', 'Glutensiz'] as const).map((tag) => {
                          const active = dietaryFilter === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setDietaryFilter(tag)}
                              className={`px-2.5 py-1 rounded-md text-[10px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                                active
                                  ? 'bg-emerald-600 border-emerald-400 text-white'
                                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Scrollable Dish Cards Feed */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-24">
                      {visibleMenu.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-8">
                          {menuLang === 'en' ? 'No dishes match this filter.' : 'Bu filtreye uygun ürün bulunamadı.'}
                        </p>
                      ) : visibleMenu.map((item) => {
                        const isSoldOut = Boolean(item.soldOut);
                        const tags = getDietaryTagsForItem(item);
                        return (
                          <div
                            key={item.id}
                            className={`rounded-2xl overflow-hidden border transition-colors ${
                              isSoldOut
                                ? 'bg-slate-900/50 border-slate-800/70 opacity-70'
                                : 'bg-[#131B2E] border-slate-800 hover:border-orange-500/50'
                            }`}
                          >
                            <div className="relative h-36 bg-slate-900 overflow-hidden">
                              <ProductPhoto
                                item={item}
                                className={`w-full h-full object-cover ${isSoldOut ? 'grayscale' : ''}`}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                              {isSoldOut && (
                                <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                                  <span className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold tracking-wide">
                                    Tükendi
                                  </span>
                                </div>
                              )}
                              <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
                                <span className="text-[10px] font-medium text-slate-200/95">
                                  {item.category}
                                  {item.calories ? ` · ${item.calories} kcal` : ''}
                                </span>
                                <span className="font-mono text-sm font-extrabold text-orange-300 tabular-nums">
                                  {formatTL(item.price, 0)}
                                </span>
                              </div>
                            </div>

                            <div className="p-3 space-y-2">
                              <div>
                                <h4 className="text-sm font-extrabold text-white leading-snug">
                                  {getMenuDisplayName(item, menuLang)}
                                </h4>
                                {tags.length > 0 && (
                                  <p className="text-[10px] font-bold text-emerald-400 mt-0.5">
                                    {tags.join(' · ')}
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5 line-clamp-2">
                                  {item.description}
                                </p>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                                <p className="text-[10px] text-slate-400 truncate">
                                  {item.allergens && item.allergens.length > 0
                                    ? `${menuLang === 'en' ? 'Allergen' : 'Alerjen'}: ${item.allergens.join(', ')}`
                                    : menuLang === 'en' ? 'No allergens listed' : 'Alerjen bildirimi yok'}
                                </p>
                                <button
                                  type="button"
                                  disabled={isSoldOut}
                                  onClick={() => openItemSheet(item)}
                                  className={`px-3 py-2 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                                    isSoldOut
                                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                      : 'bg-orange-500 hover:bg-orange-400 text-white'
                                  }`}
                                >
                                  {isSoldOut
                                    ? menuLang === 'en' ? 'Sold Out' : 'Tükendi'
                                    : menuLang === 'en' ? 'Select & Add' : 'Porsiyon & Ekle'}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Sticky Bottom Cart Bar inside phone */}
                    <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-[#0B0F1A] via-[#0B0F1A]/95 to-transparent pt-5 space-y-2">
                      {cartItemCount === 0 && activeTableTotal > 0 && onQrPayTable ? (
                        <button
                          type="button"
                          onClick={() => {
                            setQrPayError('');
                            setQrPaidReceipt(null);
                            setQrPayOpen(true);
                          }}
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-between shadow-xl shadow-emerald-950/60 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <QrCode size={16} />
                            Masada QR ile Hesabı Öde
                          </span>
                          <span className="font-mono tabular-nums text-sm">
                            {formatTL(activeTableTotal, 0)}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={cartItemCount === 0}
                          onClick={() => setCartOpen(true)}
                          className={`w-full min-h-[48px] px-4 rounded-2xl text-xs font-extrabold flex items-center justify-between shadow-xl transition-colors ${
                            cartItemCount > 0
                              ? 'bg-orange-500 hover:bg-orange-400 text-white shadow-orange-950/60'
                              : 'bg-slate-800/95 text-slate-400 border border-slate-700 cursor-not-allowed'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <ShoppingBag size={16} />
                            {cartItemCount > 0
                              ? `Sepeti Gör (${cartItemCount} ürün)`
                              : 'Sipariş için ürün seçin'}
                          </span>
                          <span className="font-mono tabular-nums text-sm">
                            {formatTL(cartTotal, 0)}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* IN-PHONE: PRODUCT PORTION & OPTIONS BOTTOM SHEET */}
                    {inspectItem && (
                      <div className="absolute inset-0 z-20 bg-black/70 flex flex-col justify-end">
                        <div className="bg-[#111827] border-t border-slate-700 rounded-t-3xl p-4 space-y-3.5 max-h-[85%] overflow-y-auto">
                          <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-base font-extrabold text-white">{inspectItem.name}</h4>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {inspectItem.calories ? `${inspectItem.calories} kcal` : ''}
                                {inspectItem.allergens && inspectItem.allergens.length > 0
                                  ? ` · Alerjen: ${inspectItem.allergens.join(', ')}`
                                  : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setInspectItem(null)}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                              aria-label="Kapat"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">
                            {inspectItem.description}
                          </p>

                          {/* Portion Picker */}
                          <div className="space-y-1.5">
                            <span className="text-xs font-bold text-white">Porsiyon Seçimi</span>
                            <div className="grid grid-cols-1 gap-1.5">
                              {(inspectItem.portions ?? [{ label: '1 Porsiyon', multiplier: 1 }]).map((p) => {
                                const priceForPortion = Math.round(inspectItem.price * p.multiplier);
                                const active = pickedPortion.label === p.label;
                                return (
                                  <button
                                    key={p.label}
                                    type="button"
                                    onClick={() => setPickedPortion(p)}
                                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                                      active
                                        ? 'bg-orange-500/20 border-orange-500 text-white'
                                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                                    }`}
                                  >
                                    <span>{p.label}</span>
                                    <span className="font-mono text-orange-300 tabular-nums">
                                      {formatTL(priceForPortion, 0)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Options / Modifiers */}
                          {getSmartOptionsForItem(inspectItem).length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-xs font-bold text-white">
                                {getOptionGroupTitle(inspectItem)}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {getSmartOptionsForItem(inspectItem).map((opt) => {
                                  const active = pickedOptions.includes(opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        setPickedOptions((prev) =>
                                          prev.includes(opt)
                                            ? prev.filter((o) => o !== opt)
                                            : [...prev, opt]
                                        )
                                      }
                                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                                        active
                                          ? 'bg-orange-500 border-orange-400 text-white'
                                          : 'bg-slate-900 border-slate-700 text-slate-300'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Optional Customer Note */}
                          <div>
                            <label className="text-xs font-bold text-white block mb-1">
                              Mutfak Notu (İsteğe Bağlı)
                            </label>
                            <input
                              type="text"
                              value={itemNote}
                              onChange={(e) => setItemNote(e.target.value)}
                              placeholder="Örn: Sosu ayrı gelsin..."
                              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                            />
                          </div>

                          {/* Qty + Add CTA */}
                          <div className="flex items-center gap-2.5 pt-1">
                            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-1 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                                className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                                aria-label="Azalt"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-6 text-center font-mono text-sm font-bold text-white tabular-nums">
                                {itemQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setItemQty((q) => Math.min(20, q + 1))}
                                className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                                aria-label="Artır"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={handleAddToCartFromSheet}
                              className="flex-1 min-h-[46px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                            >
                              <span>Sepete Ekle</span>
                              <span className="font-mono tabular-nums">
                                {formatTL(Math.round(inspectItem.price * pickedPortion.multiplier) * itemQty, 0)}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* IN-PHONE: CART DRAWER */}
                    {cartOpen && (
                      <div className="absolute inset-0 z-20 bg-black/70 flex flex-col justify-end">
                        <div className="bg-[#111827] border-t border-slate-700 rounded-t-3xl p-4 space-y-3.5 max-h-[85%] flex flex-col">
                          <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />
                          <div className="flex items-center justify-between shrink-0">
                            <div>
                              <h4 className="text-base font-extrabold text-white">Sepetim · {testTable.name}</h4>
                              <p className="text-[11px] text-slate-400">
                                {cartItemCount} ürün seçildi
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCartOpen(false)}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                              aria-label="Kapat"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          {hasSoldOutInCart && (
                            <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/60 text-red-200 text-[11px] font-semibold flex items-start gap-2 shrink-0">
                              <AlertCircle size={14} className="shrink-0 mt-0.5 text-red-400" />
                              <span>Sepetteki bazı ürünler az önce tükendi ve sipariş toplamından çıkarıldı.</span>
                            </div>
                          )}

                          <div className="space-y-2 overflow-y-auto flex-1 pr-0.5">
                            {liveCartLines.length === 0 ? (
                              <p className="text-xs text-slate-400 py-8 text-center">Sepetiniz boş.</p>
                            ) : (
                              liveCartLines.map((line) => (
                                <div
                                  key={line.cartId}
                                  className={`p-2.5 rounded-xl border space-y-1.5 ${
                                    line.soldOut
                                      ? 'bg-red-950/30 border-red-500/40'
                                      : 'bg-slate-900 border-slate-800'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className={`text-xs font-bold ${line.soldOut ? 'line-through text-slate-400' : 'text-white'}`}>
                                        {line.name}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        {line.portionLabel}
                                        {line.options.length > 0 ? ` · ${line.options.join(', ')}` : ''}
                                      </p>
                                      {line.note && (
                                        <p className="text-[10px] text-orange-300 mt-0.5">Not: {line.note}</p>
                                      )}
                                      {line.soldOut && (
                                        <p className="text-[10px] font-bold text-red-400 mt-0.5">Tükendi — Gönderilmeyecek</p>
                                      )}
                                    </div>
                                    <span className="font-mono text-xs font-bold text-orange-300 tabular-nums shrink-0">
                                      {line.soldOut ? '0 ₺' : formatTL(line.qty * line.unitPrice, 0)}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between pt-1">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCart((prev) =>
                                            prev
                                              .map((c) =>
                                                c.cartId === line.cartId ? { ...c, qty: c.qty - 1 } : c
                                              )
                                              .filter((c) => c.qty > 0)
                                          )
                                        }
                                        className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                                      >
                                        <Minus size={12} />
                                      </button>
                                      <span className="w-5 text-center font-mono text-xs font-bold text-white tabular-nums">
                                        {line.qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCart((prev) =>
                                            prev.map((c) =>
                                              c.cartId === line.cartId ? { ...c, qty: c.qty + 1 } : c
                                            )
                                          )
                                        }
                                        className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                                      >
                                        <Plus size={12} />
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCart((prev) => prev.filter((c) => c.cartId !== line.cartId))
                                      }
                                      className="p-1.5 text-slate-500 hover:text-red-400"
                                      aria-label="Kaldır"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-800 space-y-2.5 shrink-0">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-400 font-semibold">Toplam Tutar</span>
                              <span className="font-mono text-lg font-extrabold text-orange-400 tabular-nums">
                                {formatTL(cartTotal, 0)}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={cartTotal <= 0}
                              onClick={handleSendCartOrder}
                              className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
                            >
                              <ChefHat size={16} />
                              Siparişi Mutfak &amp; Garsona Gönder
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* IN-PHONE: WAITER CALL REASON SHEET */}
                    {callPickerOpen && (
                      <div className="absolute inset-0 z-20 bg-black/70 flex flex-col justify-end">
                        <div className="bg-[#111827] border-t border-slate-700 rounded-t-3xl p-4 space-y-3">
                          <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />
                          <div className="flex items-center justify-between">
                            <h4 className="text-base font-extrabold text-white">Garson Çağır · {testTable.name}</h4>
                            <button
                              type="button"
                              onClick={() => setCallPickerOpen(false)}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                            >
                              <X size={16} />
                            </button>
                          </div>
                          <p className="text-xs text-slate-400">
                            Garsonumuza iletmek istediğiniz talebi seçin:
                          </p>
                          <div className="space-y-2">
                            {WAITER_REASONS.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => handleQuickWaiterCall(reason)}
                                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-orange-500/20 border border-slate-700 hover:border-orange-500/60 text-left text-xs font-bold text-white flex items-center justify-between transition-colors"
                              >
                                <span>{reason}</span>
                                <BellRing size={14} className="text-orange-400" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* IN-PHONE: QR SELF-PAYMENT SHEET */}
                    {qrPayOpen && (
                      <div className="absolute inset-0 z-20 bg-black/75 flex flex-col justify-end">
                        <div className="bg-[#111827] border-t border-slate-700 rounded-t-3xl p-4 space-y-3.5 max-h-[88%] overflow-y-auto">
                          <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />
                          <div className="flex items-center justify-between">
                            <h4 className="text-base font-extrabold text-white">
                              {qrPaidReceipt ? 'Ödeme Tamamlandı' : `Masadan QR Ödeme · ${testTable.name}`}
                            </h4>
                            <button
                              type="button"
                              onClick={() => {
                                setQrPayOpen(false);
                                setQrPaidReceipt(null);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                            >
                              <X size={16} />
                            </button>
                          </div>

                          {qrPaidReceipt ? (
                            <div className="py-4 space-y-3 text-center">
                              <CheckCircle2 size={42} className="text-emerald-400 mx-auto" />
                              <div>
                                <p className="text-sm font-extrabold text-white">
                                  Teşekkür ederiz! Hesabınız kapandı.
                                </p>
                                <p className="font-mono text-xs text-slate-400 mt-1">
                                  Fiş No: {qrPaidReceipt.checkNo} · {qrPaidReceipt.tableName}
                                </p>
                              </div>
                              <p className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                                {formatTL(qrPaidReceipt.total)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Kasa, Garson Mobil, Masa durumu ve Z Raporu otomatik güncellendi.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setQrPayOpen(false);
                                  setQrPaidReceipt(null);
                                }}
                                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
                              >
                                Tamam
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="space-y-1.5 max-h-32 overflow-y-auto bg-slate-900/70 rounded-xl p-2.5 border border-slate-800 text-xs">
                                {testTable.items.map((it) => (
                                  <div key={it.id} className="flex justify-between gap-2">
                                    <span className={it.complimentaryReason ? 'line-through text-slate-500' : 'text-slate-200'}>
                                      {it.qty}x {it.name}
                                    </span>
                                    <span className="font-mono font-bold text-white tabular-nums shrink-0">
                                      {it.complimentaryReason ? 'İkram' : formatTL(it.qty * it.unitPrice, 0)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {/* Optional Tip */}
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-bold text-slate-300">Garson Bahşişi (İsteğe Bağlı)</span>
                                <div className="grid grid-cols-4 gap-1.5">
                                  {([0, 5, 10, 15] as const).map((pct) => (
                                    <button
                                      key={pct}
                                      type="button"
                                      onClick={() => setQrTipPercent(pct)}
                                      className={`py-2 rounded-xl text-[11px] font-bold border ${
                                        qrTipPercent === pct
                                          ? 'bg-emerald-600 border-emerald-400 text-white'
                                          : 'bg-slate-900 border-slate-700 text-slate-300'
                                      }`}
                                    >
                                      {pct === 0 ? 'Yok' : `%${pct}`}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Payment Channel */}
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-bold text-slate-300">Ödeme Yöntemi</span>
                                <div className="space-y-1.5">
                                  {[
                                    { id: 'card' as const, label: 'Kredi / Banka Kartı (Online)' },
                                    { id: 'qr_wallet' as const, label: 'Dijital QR / Apple & Google Pay' },
                                    { id: 'prepaid_wallet' as const, label: 'ChefOS Ön Ödemeli Cüzdanım' },
                                  ].map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setQrPayMethod(opt.id)}
                                      className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                                        qrPayMethod === opt.id
                                          ? 'bg-orange-500/20 border-orange-400 text-white'
                                          : 'bg-slate-900 border-slate-800 text-slate-300'
                                      }`}
                                    >
                                      <span>{opt.label}</span>
                                      {qrPayMethod === opt.id && <Check size={14} className="text-orange-400" />}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {qrPayMethod === 'prepaid_wallet' && openAccounts.length > 0 && (
                                <select
                                  value={selectedQrWallet?.id ?? ''}
                                  onChange={(e) => setQrWalletId(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-teal-500/50 text-xs text-teal-200 font-semibold"
                                >
                                  {openAccounts.map((oa) => (
                                    <option key={oa.id} value={oa.id}>
                                      {oa.customerName} — Bakiye: {formatTL(oa.walletBalance ?? 0, 0)}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {qrPayError && (
                                <p className="text-[11px] font-bold text-red-400">{qrPayError}</p>
                              )}

                              <div className="pt-2 border-t border-slate-800 space-y-2">
                                <div className="flex justify-between text-xs text-slate-400 font-mono">
                                  <span className="font-sans">Adisyon + Bahşiş</span>
                                  <span>
                                    {formatTL(activeTableTotal, 0)}
                                    {qrTipAmount > 0 ? ` + ${formatTL(qrTipAmount, 0)}` : ''}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  disabled={activeTableTotal <= 0}
                                  onClick={handleConfirmQrPay}
                                  className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                                >
                                  <CreditCard size={15} /> Ödemeyi Onayla ({formatTL(qrPayGrandTotal)})
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT: LIVE CHEFOS WAITER / KITCHEN COMPANION PANEL */}
              <div className="xl:col-span-7">
                <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                  {/* Unified Companion Header + Tab Switcher */}
                  <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-white">
                          {testTable.name}
                        </h3>
                        {activeTableTone && (
                          <span className={`text-xs font-bold ${activeTableTone.text}`}>
                            · {activeTableTone.label}
                          </span>
                        )}
                        <span className="font-mono text-sm font-extrabold text-orange-400 tabular-nums">
                          · {formatTL(activeTableTotal, 0)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {testTable.zone} · Garson: {testTable.waiter}
                        {testTable.lastQrOrderAt ? ` · Son QR: ${testTable.lastQrOrderAt}` : ''}
                      </p>
                    </div>

                    <div className="inline-flex p-1 bg-slate-900 border border-slate-800 rounded-xl gap-1 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setCompanionTab('table')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                          companionTab === 'table'
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Masa &amp; QR Ödeme
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompanionTab('notifications')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                          companionTab === 'notifications'
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span>Bildirim Akışı ({qrNotifications.length})</span>
                        {unacknowledgedCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold ${
                              companionTab === 'notifications'
                                ? 'bg-white/20 text-white'
                                : 'bg-orange-500/20 text-orange-300'
                            }`}
                          >
                            {unacknowledgedCount}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Active Waiter Call Banner (always surfaced at top when active) */}
                  {testTable.waiterCallActive && (
                    <div className="px-4 py-3 bg-orange-950/50 border-b border-orange-500/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-orange-100 font-semibold">
                        <BellRing size={15} className="text-orange-400 shrink-0" />
                        <span>
                          <strong>Aktif Garson Çağrısı:</strong> {testTable.waiterCallReason || 'Masa destek bekliyor'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDismissWaiterCall(testTable.id)}
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-extrabold"
                      >
                        İlgilenildi
                      </button>
                    </div>
                  )}

                  {companionTab === 'table' ? (
                    <div className="p-4 space-y-4">
                      {testTable.items.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                          {testTable.name} şu an boş. Sol taraftaki telefon ekranından ürün ekleyip gönderdiğinizde anında burada ve mutfakta görünür.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-800/80 max-h-[300px] overflow-y-auto pr-1">
                          {testTable.items.map((line) => (
                            <div
                              key={line.id}
                              className="py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-white">
                                  {line.qty}x {line.name}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {line.options.length > 0 ? line.options.join(' · ') : 'Standart servis'}
                                  {' · '}
                                  <span className={line.sentToKds ? 'text-emerald-400 font-semibold' : 'text-orange-400 font-semibold'}>
                                    {line.sentToKds ? 'Mutfakta (KDS)' : 'Yeni'}
                                  </span>
                                </p>
                              </div>
                              <span className="font-mono font-bold text-slate-200 tabular-nums shrink-0">
                                {formatTL(line.qty * line.unitPrice, 0)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {activeTableTotal > 0 && onQrPayTable && (
                        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="bg-white p-1.5 rounded-lg shrink-0">
                              <QRCodeSVG
                                value={`https://pay.chefos.tr/masa/${testTable.id}?tutar=${activeTableTotal.toFixed(2)}`}
                                size={52}
                                level="M"
                                fgColor="#0F172A"
                                bgColor="#FFFFFF"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-emerald-300">
                                Masada QR Kod ile Ödeme
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {testTable.name} misafiri {formatTL(activeTableTotal, 0)} tutarını QR ile ödeyebilir.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setQrPayError('');
                              setQrPaidReceipt(null);
                              setQrPayOpen(true);
                            }}
                            className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                          >
                            <QrCode size={14} /> QR Öde Aç
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                        {readyTableOrder && onServeOrder && (
                          <button
                            type="button"
                            onClick={() => onServeOrder(readyTableOrder.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
                          >
                            <CheckCircle2 size={14} /> Hazır Fişi Servis Et
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateTab('tables', testTable.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                        >
                          <LayoutGrid size={14} /> Masalarda Aç
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('kds')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-orange-300"
                        >
                          <ChefHat size={14} /> Mutfak (KDS)
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('cashier', testTable.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-xs font-bold text-emerald-300"
                        >
                          <CreditCard size={14} /> Kasa &amp; Tahsilat
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="px-4 py-2.5 border-b border-slate-800/80 flex items-center justify-between gap-2 bg-slate-900/50">
                        <p className="text-[11px] text-slate-400">
                          QR siparişler, garson çağrıları ve hesap talepleri anlık düşer.
                        </p>
                        <button
                          type="button"
                          onClick={() => playChefChime('order')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 shrink-0"
                        >
                          <Volume2 size={13} /> Sesi Test Et
                        </button>
                      </div>

                      <div className="divide-y divide-slate-800/80 max-h-[520px] overflow-y-auto px-4">
                        {qrNotifications.length === 0 ? (
                          <div className="py-12 text-center text-xs text-slate-500">
                            Henüz bildirim yok. Telefon ekranından sipariş verin, garson çağırın veya hesap isteyin.
                          </div>
                        ) : (
                          qrNotifications.map((notif) => {
                            const isOrder = notif.type === 'qr_order';
                            const isBill = notif.type === 'bill_request';
                            const isCall = notif.type === 'waiter_call';
                            const isQrPay = notif.type === 'qr_payment';
                            return (
                              <div
                                key={notif.id}
                                className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                  notif.acknowledged ? 'opacity-55' : ''
                                }`}
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className={`text-[11px] font-extrabold ${
                                        isOrder || isQrPay
                                          ? 'text-emerald-400'
                                          : isBill || isCall
                                          ? 'text-orange-400'
                                          : 'text-blue-400'
                                      }`}
                                    >
                                      {isOrder
                                        ? 'QR Sipariş'
                                        : isQrPay
                                        ? 'QR Ödeme'
                                        : isBill
                                        ? 'Hesap İstendi'
                                        : isCall
                                        ? 'Garson Çağrısı'
                                        : 'Mutfak Hazır'}
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-400">
                                      · {notif.time}
                                    </span>
                                    {notif.totalAmount !== undefined && notif.totalAmount > 0 && (
                                      <span className="font-mono text-xs font-bold text-white tabular-nums">
                                        · {formatTL(notif.totalAmount, 0)}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs font-bold text-white">{notif.message}</p>
                                  {notif.itemsSummary && (
                                    <p className="text-[11px] text-slate-400">{notif.itemsSummary}</p>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {notif.tableId && isBill && (
                                    <button
                                      type="button"
                                      onClick={() => onNavigateTab('cashier', notif.tableId)}
                                      className="px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-[11px] font-bold"
                                    >
                                      Kasaya Git
                                    </button>
                                  )}
                                  {!notif.acknowledged ? (
                                    <button
                                      type="button"
                                      onClick={() => onAcknowledgeNotification(notif.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold"
                                    >
                                      <Check size={12} /> Onayla
                                    </button>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-emerald-400">Tamamlandı</span>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: MASA BAZLI QR KOD ÜRETİCİ & YAZDIRMA */}
        {subTab === 'qrcodes' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex flex-wrap p-1 bg-slate-900 border border-slate-800 rounded-xl gap-1">
                {ZONES.map((z) => {
                  const cnt = z === 'Tümü' ? tables.length : tables.filter((t) => t.zone === z).length;
                  return (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZoneFilter(z)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap min-h-[38px] ${
                        zoneFilter === z
                          ? 'bg-orange-500 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {z} ({cnt})
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleTriggerPrint}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold min-h-[44px] whitespace-nowrap"
              >
                <Printer size={15} /> Tüm Masa QR Kartlarını Yazdır / PDF İndir
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTables.map((table) => {
                const url = getTableQrUrl(table);
                const tblTotal = getTableTotal(table);
                return (
                  <div
                    key={table.id}
                    className="bg-[#111827] border border-slate-800 rounded-2xl p-4 flex flex-col items-center text-center space-y-3"
                  >
                    <div className="w-full flex items-center justify-between text-xs">
                      <span className="font-extrabold text-white">{table.name}</span>
                      <span className="text-slate-400 font-medium">
                        {tblTotal > 0 ? (
                          <span className="font-mono font-bold text-emerald-400">{formatTL(tblTotal, 0)}</span>
                        ) : (
                          `${table.zone} · ${table.seats}K`
                        )}
                      </span>
                    </div>

                    <div
                      id={`qr-svg-wrap-${table.id}`}
                      className="bg-white p-3.5 rounded-2xl shadow-md border-4 border-orange-500/20"
                    >
                      <QRCodeSVG
                        value={url}
                        size={148}
                        level="M"
                        fgColor="#0F172A"
                        bgColor="#FFFFFF"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-xs font-extrabold text-orange-400">
                        ChefOS Ocakbaşı
                      </p>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        Menüyü açın, sipariş verin &amp; QR ile masadan ödeyin
                      </p>
                      <p className="text-[10px] font-mono text-slate-500 truncate max-w-[200px] mx-auto">
                        qr.chefos.tr/masa/{table.id}
                      </p>
                    </div>

                    <div className="w-full grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTable(table.id);
                          setSubTab('simulator');
                        }}
                        className="px-2.5 py-2 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/40 text-orange-300 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Smartphone size={12} /> Test Et
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSingleQrSvg(table)}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Download size={12} /> SVG İndir
                      </button>
                      {tblTotal > 0 && onQrPayTable && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTable(table.id);
                            setQrPayError('');
                            setQrPaidReceipt(null);
                            setSubTab('simulator');
                            setQrPayOpen(true);
                          }}
                          className="col-span-2 px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <QrCode size={12} /> Masada QR Öde · {formatTL(tblTotal, 0)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* PRINT PREVIEW MODAL */}
      {showPrintModal && (
        <div className="no-print fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Masa QR Etiketleri Yazdırma Önizlemesi ({filteredTables.length} Masa)
                </h3>
                <p className="text-xs text-slate-400">
                  A4 kağıt formatına uygun kesilebilir masa kartları. &quot;Yazdır / PDF Olarak Kaydet&quot; penceresinden doğrudan PDF indirebilirsiniz.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold"
                >
                  <Printer size={14} /> Yazdır / PDF Olarak Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                  aria-label="Kapat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto bg-slate-200">
              <div className="max-w-[794px] mx-auto bg-white p-6 rounded-xl shadow-lg grid grid-cols-2 sm:grid-cols-3 gap-4">
                {filteredTables.map((table) => (
                  <div
                    key={table.id}
                    className="border-2 border-dashed border-slate-300 rounded-2xl p-4 flex flex-col items-center text-center bg-white text-slate-900"
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 mb-2">
                      <span className="text-orange-600 font-extrabold">ChefOS</span>
                      <span>{table.zone}</span>
                    </div>
                    <QRCodeSVG
                      value={getTableQrUrl(table)}
                      size={112}
                      level="M"
                      fgColor="#0F172A"
                      bgColor="#FFFFFF"
                    />
                    <p className="text-lg font-extrabold text-slate-900 mt-2.5 leading-none">
                      {table.name}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-1.5 leading-tight">
                      Menüyü görmek ve sipariş vermek için kameranızı okutun
                    </p>
                    <span className="mt-1.5 text-[9px] font-mono text-slate-400">
                      <Flame size={9} className="inline mr-0.5 text-orange-500" />
                      qr.chefos.tr/masa/{table.id}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED A4 PRINT SHEET (Visible ONLY during window.print()) */}
      <div className="qr-print-only bg-white text-slate-900 p-2">
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            ChefOS Ocakbaşı — Masa QR Menü Etiketleri
          </h1>
          <span className="text-xs font-semibold text-slate-600">
            {zoneFilter} · {filteredTables.length} Masa
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {filteredTables.map((table) => (
            <div
              key={`print-${table.id}`}
              className="qr-card-avoid-break border-2 border-dashed border-slate-400 rounded-xl p-4 flex flex-col items-center text-center"
            >
              <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-600 mb-2">
                <span className="text-orange-600 font-extrabold">ChefOS</span>
                <span>{table.zone}</span>
              </div>
              <QRCodeSVG
                value={getTableQrUrl(table)}
                size={118}
                level="M"
                fgColor="#0F172A"
                bgColor="#FFFFFF"
              />
              <p className="text-lg font-extrabold text-slate-900 mt-2">{table.name}</p>
              <p className="text-[10px] text-slate-600 mt-1">
                Kameranızla okutarak dijital menüyü açın ve sipariş verin
              </p>
              <p className="text-[9px] font-mono text-slate-400 mt-1">
                qr.chefos.tr/masa/{table.id}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
