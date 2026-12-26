/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Building2,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  CreditCard,
  FileBarChart2,
  Flame,
  LayoutGrid,
  Menu,
  QrCode,
  RefreshCcw,
  RefreshCw,
  Smartphone,
  Tablet,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { ChefCashierView } from './components/ChefCashierView';
import {
  ChefDemoGuideDrawer,
  DemoGuideStepId,
} from './components/ChefDemoGuideDrawer';
import { ChefDeliveryView } from './components/ChefDeliveryView';
import { ChefKdsView } from './components/ChefKdsView';
import { ChefKioskView } from './components/ChefKioskView';
import { ChefLiveOperationsBar } from './components/ChefLiveOperationsBar';
import { ChefPricingQuoteModal } from './components/ChefPricingQuoteModal';
import { ChefQrMenuView, QrOrderLinePayload } from './components/ChefQrMenuView';
import { ChefRecipesView } from './components/ChefRecipesView';
import { ChefTablesView } from './components/ChefTablesView';
import {
  ChefWaiterTerminalView,
  WaiterOrderLinePayload,
} from './components/ChefWaiterTerminalView';
import { ChefZReportView } from './components/ChefZReportView';
import {
  buildBusyEveningState,
  CHEFOS_STORAGE_KEY,
  createInitialChefOsState,
  ensureBranches,
  ensureSupplierAccounts,
  getStationForCategory,
} from './data/chefosData';
import { playChefChime } from './utils/sound';
import {
  AccountingEntry,
  AutomationEvent,
  BranchId,
  BranchSnapshot,
  CancellationLogEntry,
  ChefOsState,
  ChefTab,
  ClosedCheck,
  ComplimentaryReason,
  DeliveryChannel,
  DeliveryStage,
  IngredientStock,
  KitchenOrder,
  MealCardBrand,
  MenuCategory,
  MenuItem,
  PaymentBreakdown,
  SupplierAccount,
  SupplierDraftOrder,
  SupplierLedgerEntry,
  SupplierPaymentMethod,
  TableReservation,
  WasteLogEntry,
  ZoneType,
} from './types/chefos';
import {
  escapeCsvCell,
  escapeXml,
  formatTL,
  nowTimestamp,
  triggerFileDownload,
} from './utils/formatters';

function loadSavedState(): ChefOsState {
  try {
    const raw = window.localStorage.getItem(CHEFOS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChefOsState;
      if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menuItems)) {
        return ensureBranches(parsed);
      }
    }
  } catch {
    // ignore invalid local cache
  }
  return ensureBranches(createInitialChefOsState());
}

function nowTimeShort(): string {
  return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function todayTR(): string {
  return new Date().toLocaleDateString('tr-TR');
}

function makeDraftForIngredient(ing: IngredientStock, count: number): SupplierDraftOrder {
  const orderQty = ing.unit === 'gr' ? Math.max(5000, ing.minQty * 2 - ing.currentQty) : Math.max(30, ing.minQty * 2 - ing.currentQty);
  return {
    id: `sd-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    draftNo: `SIP-${String(100 + count)}`,
    date: todayTR(),
    ingredientId: ing.id,
    ingredientName: ing.name,
    supplier: ing.supplier,
    orderQty: Math.round(orderQty),
    unit: ing.unit,
    estimatedCost: Math.round(orderQty * ing.costPerUnit * 100) / 100,
    status: 'Taslak',
  };
}

function makeAutomationEvent(
  payload: Omit<AutomationEvent, 'id' | 'time'>
): AutomationEvent {
  return {
    id: `ev-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    time: nowTimeShort(),
    ...payload,
  };
}

function prependAutomationEvents(
  existing: AutomationEvent[] | undefined,
  ...events: AutomationEvent[]
): AutomationEvent[] {
  return [...events, ...(existing ?? [])].slice(0, 40);
}

function deductIngredientsFromStock(
  ingredients: IngredientStock[],
  menuItems: MenuItem[],
  drafts: SupplierDraftOrder[],
  soldItems: { menuItemId: string; qty: number }[]
): {
  nextIngredients: IngredientStock[];
  nextDrafts: SupplierDraftOrder[];
  stockSummary: string;
  triggeredCriticalNames: string[];
} {
  const deductions = new Map<string, number>();
  soldItems.forEach((sold) => {
    const def = menuItems.find((m) => m.id === sold.menuItemId);
    if (!def) return;
    def.recipe.forEach((line) => {
      deductions.set(line.ingredientId, (deductions.get(line.ingredientId) ?? 0) + line.qty * sold.qty);
    });
  });

  const deductedParts: string[] = [];
  const triggeredCriticalNames: string[] = [];
  let nextDrafts = [...drafts];
  const nextIngredients = ingredients.map((ing) => {
    const cut = deductions.get(ing.id);
    if (!cut) return ing;
    const roundedCut = Math.round(cut * 100) / 100;
    deductedParts.push(`${ing.name} -${roundedCut} ${ing.unit}`);
    const updated: IngredientStock = {
      ...ing,
      currentQty: Math.max(0, Math.round((ing.currentQty - cut) * 100) / 100),
      lastUpdated: todayTR(),
    };
    if (updated.currentQty < updated.minQty) {
      if (ing.currentQty >= ing.minQty) {
        triggeredCriticalNames.push(updated.name);
      }
      const exists = nextDrafts.some(
        (d) => d.ingredientId === updated.id && d.status !== 'Teslim Alındı'
      );
      if (!exists) {
        nextDrafts = [makeDraftForIngredient(updated, nextDrafts.length + 1), ...nextDrafts];
      }
    }
    return updated;
  });

  const stockSummary =
    deductedParts.length === 0
      ? ''
      : deductedParts.slice(0, 3).join(', ') +
        (deductedParts.length > 3 ? ` (+${deductedParts.length - 3} kalem)` : '');

  return { nextIngredients, nextDrafts, stockSummary, triggeredCriticalNames };
}

function restoreIngredientsToStock(
  ingredients: IngredientStock[],
  menuItems: MenuItem[],
  restoredItems: { menuItemId: string; qty: number }[]
): IngredientStock[] {
  const additions = new Map<string, number>();
  restoredItems.forEach((item) => {
    const def = menuItems.find((m) => m.id === item.menuItemId);
    if (!def) return;
    def.recipe.forEach((line) => {
      additions.set(line.ingredientId, (additions.get(line.ingredientId) ?? 0) + line.qty * item.qty);
    });
  });
  return ingredients.map((ing) => {
    const add = additions.get(ing.id);
    if (!add) return ing;
    return {
      ...ing,
      currentQty: Math.round((ing.currentQty + add) * 100) / 100,
      lastUpdated: todayTR(),
    };
  });
}

function computeVatBreakdown(
  items: { qty: number; unitPrice: number; vatRate: 1 | 10 | 20; complimentaryReason?: string }[],
  payable: number
): { rate: 1 | 10 | 20; net: number; vat: number }[] {
  const rawChargeable = items.reduce(
    (sum, it) => (it.complimentaryReason ? sum : sum + it.qty * it.unitPrice),
    0
  );
  const vatBuckets: Record<1 | 10 | 20, number> = { 1: 0, 10: 0, 20: 0 };
  if (payable > 0 && rawChargeable > 0) {
    const ratio = payable / rawChargeable;
    items.forEach((it) => {
      if (it.complimentaryReason) return;
      vatBuckets[it.vatRate] += it.qty * it.unitPrice * ratio;
    });
  }
  return ([1, 10, 20] as (1 | 10 | 20)[])
    .filter((r) => vatBuckets[r] > 0)
    .map((r) => {
      const gross = vatBuckets[r];
      const net = Math.round((gross / (1 + r / 100)) * 100) / 100;
      return { rate: r, net, vat: Math.round((gross - net) * 100) / 100 };
    });
}

const SYNC_CHANNEL_NAME = 'chefos-live-sync';

const ChefOsLogo: React.FC = () => (
  <div className="flex items-center gap-2.5 shrink-0">
    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-sm shrink-0">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
        <line x1="6" y1="17" x2="18" y2="17" />
      </svg>
    </div>
    <span className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
      Chef<span className="text-orange-500">OS</span>
    </span>
  </div>
);

export interface ChefOsPanelAppProps {
  onBackToSite: () => void;
  onStartNow?: () => void;
}

export function ChefOsPanelApp({ onBackToSite, onStartNow }: ChefOsPanelAppProps) {
  // Her demo oturumu temiz örnek veriyle başlar; sayfa yenilendiğinde veya çıkış-girişte sıfırlanır
  const [state, setState] = useState<ChefOsState>(() =>
    ensureBranches(createInitialChefOsState())
  );
  // TEK ORTAK SİPARİŞ DİZİSİ (Tüm kanallar & Mutfak KDS doğrudan buradan okuyup günceller)
  const [orders, setOrders] = useState<KitchenOrder[]>(() => state.orders);
  const [activeTab, setActiveTab] = useState<ChefTab>('tables');
  const [selectedTableId, setSelectedTableId] = useState<string>('s-2');
  const [tableDrawerOpen, setTableDrawerOpen] = useState<boolean>(false);
  const [qrTestTableId, setQrTestTableId] = useState<string>('b-5');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [cashierSplitHint, setCashierSplitHint] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const demoMenuRef = useRef<HTMLDivElement | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [completedGuideSteps, setCompletedGuideSteps] = useState<DemoGuideStepId[]>([]);
  const [activeGuideStep, setActiveGuideStep] = useState<DemoGuideStepId | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'warn' | 'info' } | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (demoMenuRef.current && !demoMenuRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDemoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isApplyingExternalSync = useRef(false);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        syncChannelRef.current = ch;
        ch.onmessage = (ev) => {
          const payload = ev.data as { state?: ChefOsState; orders?: KitchenOrder[] } | null;
          if (!payload || !payload.state || !Array.isArray(payload.orders)) return;
          isApplyingExternalSync.current = true;
          setState(ensureBranches(payload.state));
          setOrders(payload.orders);
        };
        return () => {
          ch.close();
          syncChannelRef.current = null;
        };
      }
    } catch {
      // ignore BroadcastChannel restrictions
    }
    return undefined;
  }, []);

  useEffect(() => {
    try {
      if (isApplyingExternalSync.current) {
        isApplyingExternalSync.current = false;
      } else {
        syncChannelRef.current?.postMessage({ state, orders });
      }
    } catch {
      // ignore sync restrictions
    }
  }, [state, orders]);

  const showToast = (text: string, tone: 'ok' | 'warn' | 'info' = 'ok') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  // TOP DEMO BAR SCENARIOS
  const triggerScenarioBusyEvening = () => {
    const busy = buildBusyEveningState({ ...state, orders });
    setState(busy);
    setOrders(busy.orders);
    setSelectedTableId('s-3');
    setActiveTab('tables');
    showToast('Senaryo 1 yüklendi: 14 dolu masa, sıcak KDS siparişleri ve kuryede 3 paket aktif.', 'info');
  };

  const triggerScenarioCriticalStock = () => {
    setState((prev) => {
      let nextDrafts = [...prev.supplierDrafts];
      const nextIngredients = prev.ingredients.map((ing) => {
        if (ing.id === 'ing-antrikot') {
          const updated = { ...ing, currentQty: 1400, lastUpdated: todayTR() }; // min 4000gr
          if (!nextDrafts.some((d) => d.ingredientId === ing.id && d.status !== 'Teslim Alındı')) {
            nextDrafts = [makeDraftForIngredient(updated, nextDrafts.length + 1), ...nextDrafts];
          }
          return updated;
        }
        if (ing.id === 'ing-kasar') {
          const updated = { ...ing, currentQty: 850, lastUpdated: todayTR() }; // min 2500gr
          if (!nextDrafts.some((d) => d.ingredientId === ing.id && d.status !== 'Teslim Alındı')) {
            nextDrafts = [makeDraftForIngredient(updated, nextDrafts.length + 1), ...nextDrafts];
          }
          return updated;
        }
        return ing;
      });
      return {
        ...prev,
        activeScenario: 'critical_stock',
        criticalStockBannerVisible: true,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
      };
    });
    showToast('Senaryo 2 yüklendi: Dana Antrikot ve Taze Kaşar kritik seviyede, sipariş taslağı hazır.', 'warn');
  };

  const triggerScenarioZReport = () => {
    setState((prev) => {
      const cashTotal = prev.closedChecks.reduce((s, c) => s + c.payments.cash, 0);
      const posTotal = prev.closedChecks.reduce((s, c) => s + c.payments.pos, 0);
      const qrTotal = prev.closedChecks.reduce((s, c) => s + (c.payments.qrAmount ?? 0), 0);
      const mealTotal = prev.closedChecks.reduce((s, c) => s + c.payments.mealCard, 0);
      const openTotal = prev.closedChecks.reduce((s, c) => s + c.payments.openAccount, 0);
      const walletTotal = prev.closedChecks.reduce((s, c) => s + (c.payments.walletAmount ?? 0), 0);
      const gross = cashTotal + posTotal + qrTotal + mealTotal + openTotal + walletTotal;
      const netSum = prev.closedChecks.reduce(
        (s, c) => s + c.vatBreakdown.reduce((vs, vb) => vs + vb.net, 0),
        0
      );
      const vatSum = prev.closedChecks.reduce(
        (s, c) => s + c.vatBreakdown.reduce((vs, vb) => vs + vb.vat, 0),
        0
      );
      const commTotal = prev.closedChecks.reduce((s, c) => s + c.commissionAmount, 0);
      const ts = nowTimestamp();

      const freshEntries: AccountingEntry[] = [
        {
          id: `zr-sale-${Date.now()}`,
          voucherNo: `Z-2026-${Math.floor(200 + Math.random() * 799)}`,
          date: ts,
          docType: 'Z Raporu Satış Fişi',
          accountCode: '600.01.001',
          counterparty: 'Gün Sonu Kasa Özeti',
          paymentChannel: [
            `Nakit ${formatTL(cashTotal, 0)}`,
            `POS ${formatTL(posTotal, 0)}`,
            qrTotal > 0 ? `QR Ödeme ${formatTL(qrTotal, 0)}` : '',
            mealTotal > 0 ? `Yemek Kartı ${formatTL(mealTotal, 0)}` : '',
            walletTotal > 0 ? `Cüzdan ${formatTL(walletTotal, 0)}` : '',
            openTotal > 0 ? `Veresiye ${formatTL(openTotal, 0)}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
          description: `${prev.closedChecks.length} kapalı adisyon ayrıştırılmış gün sonu Z raporu`,
          netAmount: Math.round(netSum * 100) / 100,
          vatAmount: Math.round(vatSum * 100) / 100,
          grossAmount: Math.round(gross * 100) / 100,
          status: 'Bekliyor',
        },
        ...(commTotal > 0
          ? [
              {
                id: `zr-kom-${Date.now() + 1}`,
                voucherNo: `KOM-2026-${Math.floor(100 + Math.random() * 899)}`,
                date: ts,
                docType: 'Platform Komisyon Gider Fişi' as const,
                accountCode: '760.01.005',
                counterparty: 'Trendyol / Getir / Yemeksepeti',
                paymentChannel: 'Platform Kesintisi',
                description: 'Gün sonu yemek platformu komisyon gider ayrıştırması',
                netAmount: Math.round((commTotal / 1.2) * 100) / 100,
                vatAmount: Math.round((commTotal - commTotal / 1.2) * 100) / 100,
                grossAmount: Math.round(commTotal * 100) / 100,
                status: 'Bekliyor' as const,
              },
            ]
          : []),
      ];

      return {
        ...prev,
        activeScenario: 'z_report',
        accountingEntries: [...freshEntries, ...prev.accountingEntries],
      };
    });
    setActiveTab('zreport');
    showToast('Senaryo 3 yüklendi: Gün sonu Z Raporu ve platform komisyon fişi muhasebeye hazırlandı.');
  };

  const toggleOfflineMode = () => {
    setState((prev) => {
      if (!prev.isOffline) {
        showToast('İnternet kesildi. Sipariş ve ödemeler yerel hafızaya kaydediliyor.', 'warn');
        return { ...prev, isOffline: true };
      }
      const synced = prev.offlineQueue.length;
      showToast(
        synced > 0
          ? `Bağlantı geri geldi! Bekleyen ${synced} işlem otomatik senkronize edildi.`
          : 'Bağlantı geri geldi. Tüm kayıtlar güncel.'
      );
      return { ...prev, isOffline: false, offlineQueue: [] };
    });
  };

  const handleResetAll = () => {
    const fresh = ensureBranches(createInitialChefOsState());
    setState(fresh);
    setOrders(fresh.orders);
    try {
      window.localStorage.removeItem(CHEFOS_STORAGE_KEY);
    } catch {
      // ignore storage restrictions in file:// mode
    }
    setSelectedTableId('s-2');
    setQrTestTableId('b-5');
    showToast('Tüm demo verileri başlangıç durumuna döndürüldü.');
  };

  // LIVE SALES DEMO GUIDE HANDLERS
  const handleRunGuideStep = (stepId: DemoGuideStepId) => {
    setActiveGuideStep(stepId);
    setCompletedGuideSteps((prev) =>
      prev.includes(stepId) ? prev : [...prev, stepId]
    );

    if (stepId === 1) {
      const occupied =
        state.tables.find((t) => t.status !== 'empty' && t.items.length > 0) ??
        state.tables[0];
      if (occupied) setSelectedTableId(occupied.id);
      setActiveTab('tables');
      setTableDrawerOpen(true);
      showToast(
        `${occupied?.name ?? 'Masa'} adisyonu açıldı.`,
        'info'
      );
      return;
    }

    if (stepId === 2) {
      setActiveTab('waiter');
      showToast(
        'Adım 2: Garson El Terminali açıldı — 1234 PIN ile hızlı giriş yapıp sipariş gönderebilirsiniz.',
        'info'
      );
      return;
    }

    if (stepId === 3) {
      setActiveTab('qrmenu');
      showToast(
        'Adım 3: QR Menü & Masa Kodları ekranı açıldı.',
        'info'
      );
      return;
    }

    if (stepId === 4) {
      if (!state.isOffline) {
        setState((prev) => ({ ...prev, isOffline: true }));
      }
      showToast(
        'Adım 4: Çevrimdışı (Offline) Mod aktif edildi. Sipariş ve ödemeler yerel hafızaya kaydediliyor.',
        'warn'
      );
      return;
    }

    if (stepId === 5) {
      setActiveTab('zreport');
      showToast(
        'Adım 5: Gün Sonu Z Raporu & Muhasebe Köprüsü ekranı açıldı.',
        'info'
      );
    }
  };

  const handleResetGuide = () => {
    setCompletedGuideSteps([]);
    setActiveGuideStep(null);
    showToast('Sunum rehberi sıfırlandı.', 'info');
  };

  // MULTI-BRANCH SWITCHER (Zincir İşletme Simülasyonu)
  const handleSwitchBranch = (nextBranch: BranchId) => {
    const ensured = ensureBranches(state);
    const prevBranch = ensured.activeBranch ?? 'kadikoy';
    if (prevBranch === nextBranch) return;

    const updatedBranches: Record<'kadikoy' | 'besiktas', BranchSnapshot> = {
      kadikoy: ensured.branches!.kadikoy,
      besiktas: ensured.branches!.besiktas,
    };

    if (prevBranch === 'kadikoy' || prevBranch === 'besiktas') {
      updatedBranches[prevBranch] = {
        tables: state.tables,
        closedChecks: state.closedChecks,
        deliveries: state.deliveries,
        orders,
        accountingEntries: state.accountingEntries,
        nextKioskOrderNo: state.nextKioskOrderNo ?? (prevBranch === 'besiktas' ? 204 : 104),
        automationLog: state.automationLog ?? [],
      };
    }

    if (nextBranch === 'all') {
      setState((prev) => ({
        ...ensureBranches(prev),
        activeBranch: 'all',
        branches: updatedBranches,
      }));
      const mergedOrders = [
        ...updatedBranches.kadikoy.orders,
        ...updatedBranches.besiktas.orders,
      ].sort((a, b) => b.timestamp - a.timestamp);
      setOrders(mergedOrders);
      showToast('Tüm Şubeler (Kadıköy + Beşiktaş) birleşik özeti görüntüleniyor.', 'info');
      return;
    }

    const target = updatedBranches[nextBranch];
    setState((prev) => ({
      ...ensureBranches(prev),
      activeBranch: nextBranch,
      branches: updatedBranches,
      tables: target.tables,
      closedChecks: target.closedChecks,
      deliveries: target.deliveries,
      orders: target.orders,
      accountingEntries: target.accountingEntries,
      nextKioskOrderNo: target.nextKioskOrderNo,
      automationLog: target.automationLog ?? [],
    }));
    setOrders(target.orders);

    const firstOpen =
      target.tables.find((t) => t.status === 'bill_requested') ??
      target.tables.find((t) => t.status !== 'empty') ??
      target.tables[0];
    if (firstOpen) {
      setSelectedTableId(firstOpen.id);
      setQrTestTableId(firstOpen.id);
    }
    showToast(
      nextBranch === 'kadikoy'
        ? 'Merkez Şube - Kadıköy verileri yüklendi.'
        : 'Şube 2 - Beşiktaş verileri yüklendi.',
      'info'
    );
  };

  // Multi-branch guard: when viewing "all", safely route actions to the branch owning the table
  const resolveTableBranchAndSelect = (tableId: string) => {
    if (activeBranch !== 'all') {
      setSelectedTableId(tableId);
      return;
    }
    const ensured = ensureBranches(state);
    const inBesiktas = ensured.branches!.besiktas.tables.some((t) => t.id === tableId);
    const targetBranch: 'kadikoy' | 'besiktas' = inBesiktas ? 'besiktas' : 'kadikoy';
    const targetSnap = ensured.branches![targetBranch];
    setState((prev) => ({
      ...ensureBranches(prev),
      activeBranch: targetBranch,
      tables: targetSnap.tables,
      closedChecks: targetSnap.closedChecks,
      deliveries: targetSnap.deliveries,
      orders: targetSnap.orders,
      accountingEntries: targetSnap.accountingEntries,
      nextKioskOrderNo: targetSnap.nextKioskOrderNo,
      automationLog: targetSnap.automationLog ?? [],
    }));
    setOrders(targetSnap.orders);
    setSelectedTableId(tableId);
    showToast(
      `${targetBranch === 'besiktas' ? 'Beşiktaş' : 'Kadıköy'} şube oturumuna geçildi.`,
      'info'
    );
  };

  // MODULE 1: TABLES & ADISYON
  const handleAddItemToTable = (
    tableId: string,
    menuItem: MenuItem,
    options: string[],
    customUnitPrice?: number,
    qty?: number
  ) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextItems = [
          ...t.items,
          {
            id: `ad-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            menuItemId: menuItem.id,
            name: menuItem.name,
            category: menuItem.category,
            qty: qty && qty > 0 ? qty : 1,
            unitPrice: customUnitPrice !== undefined ? customUnitPrice : menuItem.price,
            vatRate: menuItem.vatRate,
            options,
            sentToKds: false,
          },
        ];
        return {
          ...t,
          status: t.status === 'empty' ? 'occupied' : t.status,
          openedAt: t.openedAt ?? Date.now(),
          guestCount: t.guestCount || 2,
          items: nextItems,
        };
      }),
    }));
  };

  const handleAdjustItemQty = (tableId: string, itemId: string, delta: number) => {
    let becameEmpty = false;
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextItems = t.items
          .map((i) => (i.id === itemId ? { ...i, qty: i.qty + delta } : i))
          .filter((i) => i.qty > 0);
        if (nextItems.length === 0) {
          becameEmpty = true;
          return {
            ...t,
            items: [],
            status: 'empty',
            openedAt: undefined,
            guestCount: 0,
            customerNote: undefined,
            waiterCallActive: false,
            waiterCallReason: undefined,
            issuedEDocumentNo: undefined,
            issuedEDocumentType: undefined,
          };
        }
        return {
          ...t,
          items: nextItems,
        };
      }),
      waiterNotifications: becameEmpty
        ? prev.waiterNotifications.map((n) =>
            n.tableId === tableId && !n.acknowledged ? { ...n, acknowledged: true } : n
          )
        : prev.waiterNotifications,
    }));
    if (becameEmpty) {
      setOrders((prev) => prev.filter((o) => !(o.tableId === tableId && o.status !== 'served')));
    }
  };

  const handleToggleItemOption = (tableId: string, itemId: string, option: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        return {
          ...t,
          items: t.items.map((i) => {
            if (i.id !== itemId) return i;
            const has = i.options.includes(option);
            return {
              ...i,
              options: has ? i.options.filter((o) => o !== option) : [...i.options, option],
            };
          }),
        };
      }),
    }));
  };

  const handleRemoveItem = (
    tableId: string,
    itemId: string,
    cancelMeta?: { reason: string; approvedBy: string; restoreStock: boolean }
  ) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    const removed = tbl?.items.find((i) => i.id === itemId);

    if (tbl && removed && removed.sentToKds) {
      const reason = cancelMeta?.reason || 'Müşteri Vazgeçti';
      const approvedBy = cancelMeta?.approvedBy || 'Yönetici';
      const restoreStock = cancelMeta?.restoreStock ?? false;

      const cancelLog: CancellationLogEntry = {
        id: `cn-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        time: nowTimeShort(),
        tableName: tbl.name,
        itemName: removed.name,
        qty: removed.qty,
        amount: removed.qty * removed.unitPrice,
        reason,
        approvedBy,
        restoredToStock: restoreStock,
      };

      // Flag matching item in preparing KDS orders as cancelled so kitchen sees it immediately
      setOrders((prev) =>
        prev.map((order) => {
          if (order.status !== 'preparing' || order.tableId !== tableId) return order;
          let matched = false;
          const nextItems = order.items.map((ki) => {
            if (!matched && !ki.cancelled && ki.name === removed.name) {
              matched = true;
              return { ...ki, cancelled: true, cancelReason: reason, done: true };
            }
            return ki;
          });
          return matched ? { ...order, items: nextItems } : order;
        })
      );

      setState((prev) => {
        const nextIngredients = restoreStock
          ? restoreIngredientsToStock(prev.ingredients, prev.menuItems, [
              { menuItemId: removed.menuItemId, qty: removed.qty },
            ])
          : prev.ingredients;
        const nextWaste = !restoreStock
          ? [
              {
                id: `ws-cn-${Date.now()}`,
                date: nowTimestamp(),
                ingredientId: removed.menuItemId,
                ingredientName: `${removed.name} (Adisyon İptali)`,
                qty: removed.qty,
                unit: 'adet' as const,
                estimatedLoss: removed.qty * removed.unitPrice,
                reason: 'Hatalı Üretim' as const,
                note: `${tbl.name} · ${reason}`,
              },
              ...(prev.wasteLogs ?? []),
            ]
          : prev.wasteLogs ?? [];

        return {
          ...prev,
          ingredients: nextIngredients,
          wasteLogs: nextWaste,
          cancellationLogs: [cancelLog, ...(prev.cancellationLogs ?? [])],
          automationLog: prependAutomationEvents(
            prev.automationLog,
            makeAutomationEvent({
              stage: 'kitchen',
              fromLabel: tbl.name,
              toLabel: restoreStock ? 'Mutfak + Stok' : 'Mutfak + Zayi',
              title: `${removed.qty}x ${removed.name} İptal Edildi`,
              detail: `${reason} (${approvedBy}) · ${restoreStock ? 'Hammadde stoğa iade edildi' : 'Zayi kaydı işlendi'}`,
              amount: removed.qty * removed.unitPrice,
              tableId: tbl.id,
              targetTab: 'kds',
            })
          ),
          tables: prev.tables.map((t) => {
            if (t.id !== tableId) return t;
            const nextItems = t.items.filter((i) => i.id !== itemId);
            return {
              ...t,
              items: nextItems,
              status: nextItems.length === 0 ? 'empty' : t.status,
              openedAt: nextItems.length === 0 ? undefined : t.openedAt,
              issuedEDocumentNo: nextItems.length === 0 ? undefined : t.issuedEDocumentNo,
              issuedEDocumentType: nextItems.length === 0 ? undefined : t.issuedEDocumentType,
            };
          }),
        };
      });

      showToast(
        `${removed.name} iptal edildi (${reason}). Mutfak ekranına iptal uyarısı gönderildi${restoreStock ? ', stok iade edildi.' : '.'}`,
        'warn'
      );
      return;
    }

    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextItems = t.items.filter((i) => i.id !== itemId);
        return {
          ...t,
          items: nextItems,
          status: nextItems.length === 0 ? 'empty' : t.status,
        };
      }),
    }));
  };

  const handleSendToKds = (tableId: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    const unsent = tbl.items.filter((i) => !i.sentToKds);
    if (unsent.length === 0) return;

    const now = Date.now();
    const ticketNo = `M-${Math.floor(300 + Math.random() * 699)}`;
    const newKitchenOrder: KitchenOrder = {
      id: `ord-tbl-${now}-${Math.floor(Math.random() * 999)}`,
      tableId: tbl.id,
      tableName: tbl.name,
      ticketNo,
      channel: 'Masa',
      waiterOrCourier: tbl.waiter,
      timestamp: now,
      status: 'preparing',
      items: unsent.map((u, idx) => {
        const def = state.menuItems.find((m) => m.id === u.menuItemId);
        return {
          id: `ki-${now}-${idx}-${Math.floor(Math.random() * 999)}`,
          name: u.name,
          qty: u.qty,
          options: u.options,
          done: false,
          station: def?.station ?? getStationForCategory(u.category),
        };
      }),
    };

    setOrders((prev) => [newKitchenOrder, ...prev]);

    const orderTotal = unsent.reduce((s, u) => s + u.qty * u.unitPrice, 0);
    const itemsLabel = unsent.map((u) => `${u.qty}x ${u.name}`).join(', ');

    setState((prev) => {
      const { nextIngredients, nextDrafts, stockSummary, triggeredCriticalNames } =
        deductIngredientsFromStock(
          prev.ingredients,
          prev.menuItems,
          prev.supplierDrafts,
          unsent.map((u) => ({ menuItemId: u.menuItemId, qty: u.qty }))
        );

      const events: AutomationEvent[] = [
        makeAutomationEvent({
          stage: 'order',
          fromLabel: `${tbl.name} Adisyonu`,
          toLabel: 'Mutfak (KDS) + Stok',
          title: `${ticketNo} Mutfağa İletildi`,
          detail: `${itemsLabel}${stockSummary ? ` · Stok düştü: ${stockSummary}` : ''}`,
          amount: orderTotal,
          tableId: tbl.id,
          targetTab: 'kds',
        }),
      ];
      if (triggeredCriticalNames.length > 0) {
        events.unshift(
          makeAutomationEvent({
            stage: 'stock',
            fromLabel: 'Reçete Düşümü',
            toLabel: 'Tedarik & Stok',
            title: `Kritik Stok Uyarısı: ${triggeredCriticalNames.join(', ')}`,
            detail: 'Minimum eşik altına indi, otomatik tedarikçi taslağı oluşturuldu.',
            targetTab: 'recipes',
          })
        );
      }

      return {
        ...prev,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
        automationLog: prependAutomationEvents(prev.automationLog, ...events),
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? { ...t, items: t.items.map((i) => ({ ...i, sentToKds: true })) }
            : t
        ),
        offlineQueue: prev.isOffline
          ? [
              {
                id: `OFF-${Math.floor(100 + Math.random() * 899)}`,
                time: nowTimeShort(),
                action: 'KDS_SIPARIS',
                description: `${tbl.name} - ${unsent.length} yeni kalem mutfağa iletildi`,
                amount: orderTotal,
              },
              ...prev.offlineQueue,
            ]
          : prev.offlineQueue,
      };
    });
    showToast(`${tbl.name} siparişi mutfağa (KDS) gönderildi ve hammadde stoktan düşüldü.`);
  };

  const handleRequestBill = (tableId: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    const tblTotal = tbl
      ? tbl.items.reduce((s, i) => (i.complimentaryReason ? s : s + i.qty * i.unitPrice), 0)
      : 0;
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? { ...t, status: 'bill_requested' } : t)),
      automationLog: tbl
        ? prependAutomationEvents(
            prev.automationLog,
            makeAutomationEvent({
              stage: 'call',
              fromLabel: tbl.name,
              toLabel: 'Kasa & Ödeme',
              title: `${tbl.name} Hesap İstedi`,
              detail: 'Masa hesap bekliyor durumuna geçti, kasada tahsilata hazır.',
              amount: tblTotal,
              tableId: tbl.id,
              targetTab: 'cashier',
            })
          )
        : prev.automationLog,
    }));
    showToast('Masa "Hesap İstendi" (turuncu) olarak işaretlendi.');
  };

  const handleMoveTable = (fromId: string, toEmptyId: string) => {
    const fromTbl = state.tables.find((t) => t.id === fromId);
    const toTbl = state.tables.find((t) => t.id === toEmptyId);
    if (!fromTbl || !toTbl) return;

    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id === toEmptyId) {
          return {
            ...t,
            status: fromTbl.status,
            openedAt: fromTbl.openedAt,
            guestCount: fromTbl.guestCount,
            customerNote: fromTbl.customerNote,
            waiter: fromTbl.waiter,
            waiterCallActive: fromTbl.waiterCallActive,
            waiterCallReason: fromTbl.waiterCallReason,
            issuedEDocumentNo: fromTbl.issuedEDocumentNo,
            issuedEDocumentType: fromTbl.issuedEDocumentType,
            items: fromTbl.items,
          };
        }
        if (t.id === fromId) {
          return {
            ...t,
            status: 'empty',
            openedAt: undefined,
            guestCount: 0,
            customerNote: undefined,
            waiterCallActive: false,
            waiterCallReason: undefined,
            issuedEDocumentNo: undefined,
            issuedEDocumentType: undefined,
            items: [],
          };
        }
        return t;
      }),
      waiterNotifications: prev.waiterNotifications.map((n) =>
        n.tableId === fromId ? { ...n, tableId: toEmptyId, tableName: toTbl.name } : n
      ),
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'order',
          fromLabel: fromTbl.name,
          toLabel: toTbl.name,
          title: 'Masa Taşındı',
          detail: `${fromTbl.name} adisyonu (${fromTbl.items.length} kalem) ${toTbl.name} masasına ve mutfak akışına aktarıldı.`,
          tableId: toEmptyId,
          targetTab: 'tables',
        })
      ),
    }));
    setOrders((prev) =>
      prev.map((o) =>
        o.tableId === fromId ? { ...o, tableId: toEmptyId, tableName: toTbl.name } : o
      )
    );
    setSelectedTableId(toEmptyId);
    showToast(`${fromTbl.name} adisyonu ${toTbl.name} masasına taşındı.`);
  };

  const handleMergeTables = (targetId: string, sourceId: string) => {
    const src = state.tables.find((t) => t.id === sourceId);
    const target = state.tables.find((t) => t.id === targetId);
    if (!src || !target) return;

    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id === targetId) {
          return {
            ...t,
            guestCount: t.guestCount + src.guestCount,
            items: [...t.items, ...src.items],
          };
        }
        if (t.id === sourceId) {
          return {
            ...t,
            status: 'empty',
            openedAt: undefined,
            guestCount: 0,
            customerNote: undefined,
            waiterCallActive: false,
            waiterCallReason: undefined,
            issuedEDocumentNo: undefined,
            issuedEDocumentType: undefined,
            items: [],
          };
        }
        return t;
      }),
      waiterNotifications: prev.waiterNotifications.map((n) =>
        n.tableId === sourceId ? { ...n, tableId: targetId, tableName: target.name } : n
      ),
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'order',
          fromLabel: src.name,
          toLabel: target.name,
          title: 'Masalar Birleştirildi',
          detail: `${src.name} adisyonu ${target.name} ile birleştirildi; mutfak ve kasa kayıtları güncellendi.`,
          tableId: targetId,
          targetTab: 'tables',
        })
      ),
    }));
    setOrders((prev) =>
      prev.map((o) =>
        o.tableId === sourceId ? { ...o, tableId: targetId, tableName: target.name } : o
      )
    );
    showToast(`${src.name} ile ${target.name} adisyonları başarıyla birleştirildi.`);
  };

  // MODULE 2: CASHIER
  const handleSetItemComplimentary = (
    tableId: string,
    itemId: string,
    reason?: ComplimentaryReason
  ) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              items: t.items.map((i) =>
                i.id === itemId ? { ...i, complimentaryReason: reason } : i
              ),
            }
          : t
      ),
    }));
  };

  const handleCloseTableCheck = (payload: {
    tableId: string;
    discountAmount: number;
    complimentaryAmount: number;
    complimentaryReason?: string;
    payments: PaymentBreakdown;
    eDocumentType?: 'e-Adisyon' | 'e-Fatura Taslağı';
    taxId?: string;
    companyName?: string;
    tipAmount?: number;
    serviceFee?: number;
    paidItemIds?: string[];
    qrSourceLabel?: string;
  }): ClosedCheck | null => {
    const tbl = state.tables.find((t) => t.id === payload.tableId);
    if (!tbl) return null;

    const isPartial =
      Array.isArray(payload.paidItemIds) &&
      payload.paidItemIds.length > 0 &&
      payload.paidItemIds.length < tbl.items.length;

    const targetItems = isPartial
      ? tbl.items.filter((it) => payload.paidItemIds!.includes(it.id))
      : tbl.items;
    const remainingItems = isPartial
      ? tbl.items.filter((it) => !payload.paidItemIds!.includes(it.id))
      : [];

    const tipAmount = Math.max(0, Math.round((payload.tipAmount ?? 0) * 100) / 100);
    const serviceFee = Math.max(0, Math.round((payload.serviceFee ?? 0) * 100) / 100);

    const rawSubtotal = targetItems.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const payableItemsNet = payload.complimentaryReason
      ? 0
      : Math.max(
          0,
          Math.round((rawSubtotal - payload.complimentaryAmount - payload.discountAmount) * 100) / 100
        );
    const taxableTotal = Math.round((payableItemsNet + serviceFee) * 100) / 100;
    const collectedTotal = Math.round((taxableTotal + tipAmount) * 100) / 100;

    const vatBreakdown = computeVatBreakdown(targetItems, payableItemsNet);
    if (serviceFee > 0) {
      const svcNet = Math.round((serviceFee / 1.1) * 100) / 100;
      const svcVat = Math.round((serviceFee - svcNet) * 100) / 100;
      const existing10 = vatBreakdown.find((b) => b.rate === 10);
      if (existing10) {
        existing10.net = Math.round((existing10.net + svcNet) * 100) / 100;
        existing10.vat = Math.round((existing10.vat + svcVat) * 100) / 100;
      } else {
        vatBreakdown.push({ rate: 10, net: svcNet, vat: svcVat });
      }
    }

    const totalNet = Math.round(vatBreakdown.reduce((s, v) => s + v.net, 0) * 100) / 100;
    const totalVat = Math.round(vatBreakdown.reduce((s, v) => s + v.vat, 0) * 100) / 100;
    const branchPrefix = state.activeBranch === 'besiktas' ? 'BSK' : 'KDK';
    const checkNo = `AD-${branchPrefix}-${403 + state.closedChecks.length}`;
    const timeStr = nowTimeShort();
    const ts = nowTimestamp();

    const qrAmount = payload.payments.qrAmount ?? 0;
    const walletAmount = payload.payments.walletAmount ?? 0;
    let walletRemainingBalance: number | undefined;
    let walletCustomerName = payload.payments.walletCustomerName;

    if (walletAmount > 0 && payload.payments.walletCustomerId) {
      const targetWallet = state.openAccounts.find((o) => o.id === payload.payments.walletCustomerId);
      if (targetWallet) {
        walletCustomerName = targetWallet.customerName;
        walletRemainingBalance = Math.max(
          0,
          Math.round(((targetWallet.walletBalance ?? 0) - walletAmount) * 100) / 100
        );
      }
    }

    // Reuse previously issued e-document if full close so no duplicate voucher is generated
    const reuseIssuedDoc = !isPartial && Boolean(tbl.issuedEDocumentNo);
    const resolvedDocType = payload.eDocumentType ?? (reuseIssuedDoc ? tbl.issuedEDocumentType : undefined);
    const eDocumentNo = reuseIssuedDoc
      ? tbl.issuedEDocumentNo
      : payload.eDocumentType
      ? `${payload.eDocumentType === 'e-Adisyon' ? 'EAD' : 'EFT'}-${branchPrefix}-${Math.floor(1000 + Math.random() * 8999)}`
      : undefined;

    const enrichedPayments: PaymentBreakdown = {
      ...payload.payments,
      qrAmount: qrAmount > 0 ? qrAmount : undefined,
      walletAmount,
      walletCustomerName,
      walletRemainingBalance,
    };

    const newCheck: ClosedCheck = {
      id: `cc-${Date.now()}`,
      checkNo,
      closedAt: timeStr,
      sourceName: isPartial ? `${tbl.name} (Kısmi)` : tbl.name,
      channel: 'Masa',
      subtotal: rawSubtotal,
      discountAmount: payload.discountAmount,
      complimentaryAmount: payload.complimentaryAmount,
      complimentaryReason: payload.complimentaryReason,
      vatBreakdown,
      total: collectedTotal,
      commissionRate: 0,
      commissionAmount: 0,
      payments: enrichedPayments,
      itemCount: targetItems.reduce((s, i) => s + i.qty, 0),
      eDocumentType: resolvedDocType,
      eDocumentNo,
      taxId: payload.taxId,
      companyName: payload.companyName,
      tipAmount: tipAmount > 0 ? tipAmount : undefined,
      serviceFee: serviceFee > 0 ? serviceFee : undefined,
      waiterName: tbl.waiter,
      soldItemsSummary: targetItems
        .filter((i) => !i.complimentaryReason)
        .map((i) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          qty: i.qty,
          revenue: i.qty * i.unitPrice,
        })),
    };

    const paymentSummary = [
      payload.payments.cash > 0 ? `Nakit ${formatTL(payload.payments.cash, 0)}` : '',
      payload.payments.pos > 0 ? `POS ${formatTL(payload.payments.pos, 0)}` : '',
      qrAmount > 0 ? `QR Ödeme ${formatTL(qrAmount, 0)}` : '',
      payload.payments.mealCard > 0
        ? `${payload.payments.mealCardBrand} ${formatTL(payload.payments.mealCard, 0)}`
        : '',
      walletAmount > 0
        ? `Cüzdan Kartı ${formatTL(walletAmount, 0)}${walletCustomerName ? ` (${walletCustomerName})` : ''}`
        : '',
      payload.payments.openAccount > 0
        ? `Veresiye ${formatTL(payload.payments.openAccount, 0)}`
        : '',
      tipAmount > 0 ? `Bahşiş ${formatTL(tipAmount, 0)}` : '',
    ]
      .filter(Boolean)
      .join(' + ');

    setState((prev) => {
      let nextOpenAccounts = [...prev.openAccounts];

      if (walletAmount > 0 && payload.payments.walletCustomerId) {
        nextOpenAccounts = nextOpenAccounts.map((o) =>
          o.id === payload.payments.walletCustomerId
            ? {
                ...o,
                walletBalance: Math.max(
                  0,
                  Math.round(((o.walletBalance ?? 0) - walletAmount) * 100) / 100
                ),
                lastVisit: todayTR(),
              }
            : o
        );
      }

      if (payload.payments.openAccount > 0) {
        const targetName = payload.payments.openAccountName || 'Ahmet Bey - Yan Esnaf';
        const existing = nextOpenAccounts.find(
          (o) => o.customerName.toLowerCase() === targetName.toLowerCase()
        );
        if (existing) {
          nextOpenAccounts = nextOpenAccounts.map((o) =>
            o.id === existing.id
              ? {
                  ...o,
                  totalDebt: Math.round((o.totalDebt + payload.payments.openAccount) * 100) / 100,
                  lastVisit: todayTR(),
                }
              : o
          );
        } else {
          nextOpenAccounts.unshift({
            id: `oa-${Date.now()}`,
            customerName: targetName,
            note: `${tbl.name} açık hesap aktarımı`,
            totalDebt: payload.payments.openAccount,
            walletBalance: 0,
            lastVisit: todayTR(),
          });
        }
      }

      // Prevent duplicate accounting voucher if e-Adisyon / e-Fatura was already issued for this full table
      const newAccEntries: AccountingEntry[] = reuseIssuedDoc
        ? []
        : [
            {
              id: `acc-${Date.now()}`,
              voucherNo: eDocumentNo ?? `FIS-${branchPrefix}-${Math.floor(1000 + Math.random() * 8999)}`,
              date: ts,
              docType:
                payload.eDocumentType ??
                (payload.payments.openAccount > 0 ? 'Açık Hesap (Veresiye) Fişi' : 'Z Raporu Satış Fişi'),
              accountCode:
                payload.eDocumentType === 'e-Fatura Taslağı'
                  ? '120.01.001'
                  : payload.payments.openAccount > 0
                  ? '120.05.001'
                  : '100.01',
              counterparty:
                payload.companyName ||
                payload.payments.openAccountName ||
                walletCustomerName ||
                `${tbl.name} Müşterisi`,
              paymentChannel:
                paymentSummary ||
                (payload.complimentaryReason ? `İkram (${payload.complimentaryReason})` : 'Diğer'),
              description: `${checkNo} ${isPartial ? 'kısmi ' : ''}adisyon tahsilatı${eDocumentNo ? ` · Belge: ${eDocumentNo}` : ''}${tipAmount > 0 ? ` · Bahşiş: ${formatTL(tipAmount)}` : ''}`,
              netAmount: totalNet,
              vatAmount: totalVat,
              grossAmount: collectedTotal,
              status: 'Bekliyor',
              taxId: payload.taxId,
            },
          ];

      return {
        ...prev,
        openAccounts: nextOpenAccounts,
        waiterNotifications: isPartial
          ? prev.waiterNotifications
          : prev.waiterNotifications.map((n) =>
              n.tableId === payload.tableId && !n.acknowledged
                ? { ...n, acknowledged: true }
                : n
            ),
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: 'payment',
            fromLabel: payload.qrSourceLabel ?? `${tbl.name} · Kasa`,
            toLabel: isPartial ? 'Kısmi Tahsilat + Muhasebe' : 'Salon + Muhasebe (Z Raporu)',
            title: `${checkNo} ${isPartial ? 'Kısmi Ödeme' : 'Hesap Kapatıldı'}`,
            detail: `${paymentSummary || 'İkram'} · ${isPartial ? `${remainingItems.length} ürün açık kaldı` : 'Masa boşaltıldı, Z Raporu havuzuna işlendi'}`,
            amount: collectedTotal,
            tableId: tbl.id,
            targetTab: 'zreport',
          })
        ),
        tables: prev.tables.map((t) => {
          if (t.id !== payload.tableId) return t;
          if (isPartial) {
            return {
              ...t,
              items: remainingItems,
              lastClosedText: `Kısmi Ödeme: ${formatTL(collectedTotal, 0)} (${timeStr})`,
            };
          }
          return {
            ...t,
            status: 'empty',
            openedAt: undefined,
            guestCount: 0,
            customerNote: undefined,
            waiterCallActive: false,
            waiterCallReason: undefined,
            issuedEDocumentNo: undefined,
            issuedEDocumentType: undefined,
            reservationId: undefined,
            items: [],
            lastClosedText: `Kapandı: ${formatTL(collectedTotal, 0)} (${timeStr})`,
          };
        }),
        closedChecks: [newCheck, ...prev.closedChecks],
        accountingEntries: [...newAccEntries, ...prev.accountingEntries],
        offlineQueue: prev.isOffline
          ? [
              {
                id: `OFF-${Math.floor(100 + Math.random() * 899)}`,
                time: timeStr,
                action: isPartial ? 'KISMI_TAHSILAT' : 'ADISYON_KAPAT',
                description: `${tbl.name} (${paymentSummary || 'İkram'})`,
                amount: collectedTotal,
              },
              ...prev.offlineQueue,
            ]
          : prev.offlineQueue,
      };
    });

    if (!isPartial) {
      setOrders((prev) =>
        prev.map((o) =>
          o.tableId === payload.tableId && o.status !== 'served'
            ? {
                ...o,
                status: 'served',
                readyAt: o.readyAt ?? timeStr,
                servedAt: timeStr,
                servedBy: payload.qrSourceLabel ? 'QR Ödeme Kapanışı' : 'Kasa Kapanışı',
              }
            : o
        )
      );
    }

    setCashierSplitHint(null);
    showToast(
      state.isOffline
        ? `${tbl.name} çevrimdışı ${isPartial ? 'kısmi ' : ''}tahsil edildi ve kuyruğa eklendi (${formatTL(collectedTotal)}).`
        : isPartial
        ? `${tbl.name} seçili ${targetItems.length} ürün ödendi (${formatTL(collectedTotal)}). Kalan ${remainingItems.length} ürün açık.`
        : `${tbl.name} hesabı kapatıldı (${formatTL(collectedTotal)})${eDocumentNo ? ` · ${eDocumentNo}` : ''}.${reuseIssuedDoc ? ' Önceki e-Belge kaydı kullanıldı (çift fiş önlendi).' : ' Masa yeşile döndü.'}`,
      state.isOffline ? 'warn' : 'ok'
    );
    return newCheck;
  };

  const handleCollectOpenAccount = (accountId: string, amount: number, method: 'Nakit' | 'POS') => {
    const acc = state.openAccounts.find((o) => o.id === accountId);
    if (!acc) return;
    setState((prev) => ({
      ...prev,
      openAccounts: prev.openAccounts.map((o) =>
        o.id === accountId ? { ...o, totalDebt: Math.max(0, o.totalDebt - amount) } : o
      ),
      accountingEntries: [
        {
          id: `acc-oa-${Date.now()}`,
          voucherNo: `TAH-${Math.floor(100 + Math.random() * 899)}`,
          date: nowTimestamp(),
          docType: 'Tahsilat Makbuzu',
          accountCode: '120.05.001',
          counterparty: acc.customerName,
          paymentChannel: method,
          description: 'Açık hesap (veresiye) bakiye tahsilatı',
          netAmount: amount,
          vatAmount: 0,
          grossAmount: amount,
          status: 'Bekliyor',
        },
        ...prev.accountingEntries,
      ],
    }));
    showToast(`${acc.customerName} açık hesabı (${formatTL(amount, 0)}) tahsil edildi.`);
  };

  // TEDARİKÇİ CARİ ÖDEMESİ (KASADAN TEDARİKÇİYE BORÇ ÖDEME)
  const handlePaySupplierDebt = (
    supplierId: string,
    amount: number,
    method: SupplierPaymentMethod,
    note?: string
  ) => {
    const cleanAmount = Math.round(Math.max(0, amount) * 100) / 100;
    const suppliers = ensureSupplierAccounts(state.supplierAccounts, state.ingredients);
    const target = suppliers.find((s) => s.id === supplierId);
    if (!target || cleanAmount <= 0) return;

    const ts = nowTimestamp();
    const docNo = `TED-${Math.floor(200 + Math.random() * 799)}`;
    const appliedPay = Math.min(target.totalDebt, cleanAmount);
    const nextDebt = Math.max(0, Math.round((target.totalDebt - appliedPay) * 100) / 100);
    const desc = note?.trim() || `${target.supplierName} cari borç ödemesi (${method})`;

    const ledgerEntry: SupplierLedgerEntry = {
      id: `sl-pay-${Date.now()}`,
      date: ts,
      supplierId: target.id,
      supplierName: target.supplierName,
      type: 'Kasa Ödemesi',
      docNo,
      description: desc,
      paymentChannel: method,
      amount: cleanAmount,
    };

    const accEntry: AccountingEntry = {
      id: `acc-sup-pay-${Date.now()}`,
      voucherNo: docNo,
      date: ts,
      docType: 'Tedarikçi Cari Ödeme Makbuzu',
      accountCode: '320.01.001',
      counterparty: target.supplierName,
      paymentChannel: method,
      description: desc,
      netAmount: cleanAmount,
      vatAmount: 0,
      grossAmount: cleanAmount,
      status: 'Bekliyor',
      taxId: target.taxId,
    };

    setState((prev) => {
      const currentSuppliers = ensureSupplierAccounts(prev.supplierAccounts, prev.ingredients);
      return {
        ...prev,
        supplierAccounts: currentSuppliers.map((s) =>
          s.id === supplierId
            ? {
                ...s,
                totalDebt: nextDebt,
                totalPaid: Math.round((s.totalPaid + cleanAmount) * 100) / 100,
                lastActivity: todayTR(),
              }
            : s
        ),
        supplierLedger: [ledgerEntry, ...(prev.supplierLedger ?? [])],
        accountingEntries: [accEntry, ...prev.accountingEntries],
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: 'payment',
            fromLabel: `Kasa Çıkışı (${method})`,
            toLabel: `${target.supplierName} Carisi`,
            title: `${docNo} Tedarikçi Ödemesi`,
            detail: `${desc} · Kalan borç: ${formatTL(nextDebt, 0)}`,
            amount: cleanAmount,
            targetTab: 'cashier',
          })
        ),
        offlineQueue: prev.isOffline
          ? [
              {
                id: `OFF-${Math.floor(100 + Math.random() * 899)}`,
                time: nowTimeShort(),
                action: 'TEDARIKCI_ODEME',
                description: `${target.supplierName} (${method})`,
                amount: cleanAmount,
              },
              ...prev.offlineQueue,
            ]
          : prev.offlineQueue,
      };
    });

    showToast(
      `${target.supplierName} carisine kasadan ${formatTL(cleanAmount)} (${method}) ödendi. Kalan borç: ${formatTL(nextDebt, 0)}`
    );
  };

  const handleTopUpWallet = (accountId: string, amount: number) => {
    const acc = state.openAccounts.find((o) => o.id === accountId);
    if (!acc || amount <= 0) return;
    setState((prev) => ({
      ...prev,
      openAccounts: prev.openAccounts.map((o) =>
        o.id === accountId
          ? {
              ...o,
              walletBalance: Math.round(((o.walletBalance ?? 0) + amount) * 100) / 100,
              cardCode: o.cardCode || `CHEF-${Math.floor(1000 + Math.random() * 8999)}`,
              lastVisit: todayTR(),
            }
          : o
      ),
      accountingEntries: [
        {
          id: `acc-w-${Date.now()}`,
          voucherNo: `CZD-${Math.floor(100 + Math.random() * 899)}`,
          date: nowTimestamp(),
          docType: 'Cüzdan Bakiye Yükleme',
          accountCode: '340.01.001',
          counterparty: acc.customerName,
          paymentChannel: 'Ön Ödemeli Kart Dolumu',
          description: `${acc.cardCode ?? 'Cüzdan'} kartına bakiye yüklemesi`,
          netAmount: amount,
          vatAmount: 0,
          grossAmount: amount,
          status: 'Bekliyor',
        },
        ...prev.accountingEntries,
      ],
    }));
    showToast(`${acc.customerName} kartına ${formatTL(amount, 0)} bakiye yüklendi.`);
  };

  const handleCreateWalletCustomer = (name: string, phone: string, initialBalance: number) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const cardCode = `CHEF-${Math.floor(2000 + Math.random() * 7999)}`;
    const bal = Math.max(0, Math.round(initialBalance * 100) / 100);
    setState((prev) => ({
      ...prev,
      openAccounts: [
        {
          id: `oa-w-${Date.now()}`,
          customerName: cleanName,
          phone: phone.trim() || undefined,
          note: 'Ön ödemeli cüzdan kartı',
          totalDebt: 0,
          walletBalance: bal,
          cardCode,
          lastVisit: todayTR(),
        },
        ...prev.openAccounts,
      ],
      accountingEntries:
        bal > 0
          ? [
              {
                id: `acc-wn-${Date.now()}`,
                voucherNo: `CZD-${Math.floor(100 + Math.random() * 899)}`,
                date: nowTimestamp(),
                docType: 'Cüzdan Bakiye Yükleme',
                accountCode: '340.01.001',
                counterparty: cleanName,
                paymentChannel: 'Yeni Cüzdan Kartı',
                description: `${cardCode} kartı açılış bakiyesi`,
                netAmount: bal,
                vatAmount: 0,
                grossAmount: bal,
                status: 'Bekliyor',
              },
              ...prev.accountingEntries,
            ]
          : prev.accountingEntries,
    }));
    showToast(`${cleanName} adına ${cardCode} cüzdan kartı oluşturuldu (${formatTL(bal, 0)}).`);
  };

  const handleIssueEDocumentForTable = (payload: {
    tableId: string;
    docType: 'e-Adisyon' | 'e-Fatura Taslağı';
    discountAmount: number;
    complimentaryAmount: number;
    serviceFee?: number;
    taxId?: string;
    companyName?: string;
  }) => {
    const tbl = state.tables.find((t) => t.id === payload.tableId);
    if (!tbl) return null;
    const rawSubtotal = tbl.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const serviceFee = Math.max(0, Math.round((payload.serviceFee ?? 0) * 100) / 100);
    const itemsTotal = Math.max(
      0,
      Math.round((rawSubtotal - payload.complimentaryAmount - payload.discountAmount) * 100) / 100
    );
    const total = Math.round((itemsTotal + serviceFee) * 100) / 100;
    const vatSplit = computeVatBreakdown(tbl.items, itemsTotal);
    if (serviceFee > 0) {
      const svcNet = Math.round((serviceFee / 1.1) * 100) / 100;
      const svcVat = Math.round((serviceFee - svcNet) * 100) / 100;
      const existing10 = vatSplit.find((b) => b.rate === 10);
      if (existing10) {
        existing10.net = Math.round((existing10.net + svcNet) * 100) / 100;
        existing10.vat = Math.round((existing10.vat + svcVat) * 100) / 100;
      } else {
        vatSplit.push({ rate: 10, net: svcNet, vat: svcVat });
      }
    }
    const net = Math.round(vatSplit.reduce((s, v) => s + v.net, 0) * 100) / 100;
    const vat = Math.round(vatSplit.reduce((s, v) => s + v.vat, 0) * 100) / 100;
    const branchPrefix = state.activeBranch === 'besiktas' ? 'BSK' : 'KDK';
    const docNo =
      tbl.issuedEDocumentNo && tbl.issuedEDocumentType === payload.docType
        ? tbl.issuedEDocumentNo
        : `${payload.docType === 'e-Adisyon' ? 'EAD' : 'EFT'}-${branchPrefix}-${Math.floor(1000 + Math.random() * 8999)}`;

    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === payload.tableId
          ? { ...t, issuedEDocumentNo: docNo, issuedEDocumentType: payload.docType }
          : t
      ),
      accountingEntries:
        tbl.issuedEDocumentNo === docNo
          ? prev.accountingEntries
          : [
              {
                id: `acc-ed-${Date.now()}`,
                voucherNo: docNo,
                date: nowTimestamp(),
                docType: payload.docType,
                accountCode: payload.docType === 'e-Fatura Taslağı' ? '120.01.001' : '600.01.002',
                counterparty: payload.companyName || `${tbl.name} Müşterisi`,
                paymentChannel: payload.docType,
                description:
                  payload.docType === 'e-Fatura Taslağı'
                    ? `${tbl.name} e-Fatura taslağı · VKN/TCKN: ${payload.taxId || '-'}`
                    : `${tbl.name} GİB uyumlu e-Adisyon belgesi`,
                netAmount: net,
                vatAmount: vat,
                grossAmount: total,
                status: 'Bekliyor',
                taxId: payload.taxId,
              },
              ...prev.accountingEntries,
            ],
    }));

    showToast(`${payload.docType} oluşturuldu (${docNo}) ve masa ile ilişkilendirildi.`);
    return {
      docNo,
      total,
      docType: payload.docType,
      taxId: payload.taxId,
      companyName: payload.companyName,
      items: tbl.items
        .filter((i) => !i.complimentaryReason)
        .map((i) => ({ name: i.name, qty: i.qty, total: i.qty * i.unitPrice })),
    };
  };

  // SELF-SERVIS KIOSK ORDER COMPLETION
  const handleCompleteKioskOrder = (payload: {
    diningMode: 'Burada Ye' | 'Paket Al';
    paymentMethod: 'Kredi Kartı (POS)' | 'Nakit' | 'QR Ödeme';
    items: {
      menuItem: MenuItem;
      qty: number;
      unitPrice: number;
      options: string[];
    }[];
  }): number => {
    const orderNo = state.nextKioskOrderNo ?? (state.activeBranch === 'besiktas' ? 204 : 104);
    const total = Math.round(payload.items.reduce((s, i) => s + i.qty * i.unitPrice, 0) * 100) / 100;
    const kioskVatBreakdown = computeVatBreakdown(
      payload.items.map((i) => ({ qty: i.qty, unitPrice: i.unitPrice, vatRate: i.menuItem.vatRate })),
      total
    );
    const net = Math.round(kioskVatBreakdown.reduce((s, v) => s + v.net, 0) * 100) / 100;
    const vat = Math.round(kioskVatBreakdown.reduce((s, v) => s + v.vat, 0) * 100) / 100;
    const timeStr = nowTimeShort();
    const sourceLabel = `Kiosk #${orderNo} (${payload.diningMode})`;
    const itemsSummary = payload.items.map((i) => `${i.qty}x ${i.menuItem.name}`).join(', ');

    if (soundEnabled) playChefChime('order');

    const now = Date.now();
    const kioskKitchenOrder: KitchenOrder = {
      id: `ord-kiosk-${now}-${Math.floor(Math.random() * 999)}`,
      tableId: `kiosk-${orderNo}`,
      tableName: sourceLabel,
      ticketNo: `K-${orderNo}`,
      channel: 'Kiosk',
      waiterOrCourier: 'Self-Servis',
      timestamp: now,
      status: 'preparing',
      items: payload.items.map((it, idx) => ({
        id: `kki-${now}-${idx}`,
        name: it.menuItem.name,
        qty: it.qty,
        options: it.options,
        done: false,
        station: it.menuItem.station ?? getStationForCategory(it.menuItem.category),
      })),
    };
    setOrders((prev) => [kioskKitchenOrder, ...prev]);

    setState((prev) => {
      const { nextIngredients, nextDrafts, stockSummary, triggeredCriticalNames } =
        deductIngredientsFromStock(
          prev.ingredients,
          prev.menuItems,
          prev.supplierDrafts,
          payload.items.map((i) => ({ menuItemId: i.menuItem.id, qty: i.qty }))
        );

      const events: AutomationEvent[] = [
        makeAutomationEvent({
          stage: 'order',
          fromLabel: sourceLabel,
          toLabel: 'Mutfak (KDS) + Stok + Z Raporu',
          title: `Kiosk #${orderNo} Alındı`,
          detail: `${itemsSummary}${stockSummary ? ` · Stok: ${stockSummary}` : ''}`,
          amount: total,
          targetTab: 'kds',
        }),
      ];
      if (triggeredCriticalNames.length > 0) {
        events.unshift(
          makeAutomationEvent({
            stage: 'stock',
            fromLabel: 'Kiosk Stok Düşümü',
            toLabel: 'Tedarik & Stok',
            title: `Kritik Stok: ${triggeredCriticalNames.join(', ')}`,
            detail: 'Tedarikçi sipariş taslağı otomatik hazırlandı.',
            targetTab: 'recipes',
          })
        );
      }

      return {
        ...prev,
        nextKioskOrderNo: orderNo + 1,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
        automationLog: prependAutomationEvents(prev.automationLog, ...events),
        closedChecks: [
          {
            id: `cc-k-${Date.now()}`,
            checkNo: `KSK-${orderNo}`,
            closedAt: timeStr,
            sourceName: sourceLabel,
            channel: 'Kiosk',
            subtotal: total,
            discountAmount: 0,
            complimentaryAmount: 0,
            vatBreakdown: kioskVatBreakdown,
            total,
            commissionRate: 0,
            commissionAmount: 0,
            payments: {
              cash: payload.paymentMethod === 'Nakit' ? total : 0,
              pos: payload.paymentMethod === 'Kredi Kartı (POS)' ? total : 0,
              qrAmount: payload.paymentMethod === 'QR Ödeme' ? total : undefined,
              mealCard: 0,
              mealCardBrand: 'Multinet',
              openAccount: 0,
            },
            itemCount: payload.items.reduce((s, i) => s + i.qty, 0),
            waiterName: 'Self-Servis Kiosk',
            soldItemsSummary: payload.items.map((i) => ({
              menuItemId: i.menuItem.id,
              name: i.menuItem.name,
              qty: i.qty,
              revenue: i.qty * i.unitPrice,
            })),
          },
          ...prev.closedChecks,
        ],
        accountingEntries: [
          {
            id: `acc-k-${Date.now()}`,
            voucherNo: `KSK-${orderNo}`,
            date: nowTimestamp(),
            docType: 'Z Raporu Satış Fişi',
            accountCode: '600.01.003',
            counterparty: sourceLabel,
            paymentChannel: payload.paymentMethod,
            description: `Self-Servis Kiosk: ${itemsSummary}`,
            netAmount: net,
            vatAmount: vat,
            grossAmount: total,
            status: 'Bekliyor',
          },
          ...prev.accountingEntries,
        ],
        waiterNotifications: [
          {
            id: `wn-k-${Date.now()}`,
            time: timeStr,
            type: 'kiosk_order',
            message: `${sourceLabel} yeni siparişi alındı (${formatTL(total, 0)})`,
            itemsSummary,
            totalAmount: total,
            acknowledged: false,
          },
          ...prev.waiterNotifications,
        ],
      };
    });

    showToast(`Kiosk siparişi #${orderNo} mutfağa (KDS) gönderildi ve stoktan düşüldü!`);
    return orderNo;
  };

  // MODULE 3: DELIVERY
  const handleUpdateCommissionRate = (channel: DeliveryChannel, rate: number) => {
    setState((prev) => ({
      ...prev,
      commissionRates: { ...prev.commissionRates, [channel]: rate },
    }));
  };

  const handleAssignCourier = (deliveryId: string, courier: string) => {
    setState((prev) => ({
      ...prev,
      deliveries: prev.deliveries.map((d) => (d.id === deliveryId ? { ...d, courier } : d)),
    }));
  };

  const handleAdvanceDeliveryStage = (deliveryId: string, nextStage: DeliveryStage) => {
    const ord = state.deliveries.find((d) => d.id === deliveryId);
    if (!ord) return;

    const timeStr = nowTimeShort();

    setState((prev) => {
      const updates: Partial<ChefOsState> = {
        deliveries: prev.deliveries.map((d) =>
          d.id === deliveryId ? { ...d, stage: nextStage } : d
        ),
      };

      if (nextStage === 'Teslim Edildi') {
        const dlVatBreakdown = computeVatBreakdown(ord.items, ord.subtotal);
        const lowerPay = ord.paymentLabel.toLowerCase();
        const isMeal =
          lowerPay.includes('multinet') ||
          lowerPay.includes('sodexo') ||
          lowerPay.includes('ticket') ||
          lowerPay.includes('yemek kart');
        const mealBrand: MealCardBrand = lowerPay.includes('sodexo')
          ? 'Sodexo'
          : lowerPay.includes('ticket')
          ? 'Ticket'
          : 'Multinet';

        updates.closedChecks = [
          {
            id: `cc-dl-${Date.now()}`,
            checkNo: ord.orderNo,
            closedAt: timeStr,
            sourceName: `${ord.channel} #${ord.orderNo}`,
            channel: ord.channel,
            subtotal: ord.subtotal,
            discountAmount: 0,
            complimentaryAmount: 0,
            vatBreakdown: dlVatBreakdown,
            total: ord.subtotal,
            commissionRate: ord.commissionRate,
            commissionAmount: ord.commissionAmount,
            payments: {
              cash: lowerPay.includes('nakit') ? ord.subtotal : 0,
              pos: lowerPay.includes('pos') || lowerPay.includes('online') ? ord.subtotal : 0,
              qrAmount: lowerPay.includes('qr') ? ord.subtotal : undefined,
              mealCard: isMeal ? ord.subtotal : 0,
              mealCardBrand: mealBrand,
              openAccount: 0,
            },
            itemCount: ord.items.reduce((s, i) => s + i.qty, 0),
            waiterName: ord.courier,
            soldItemsSummary: ord.items.map((i) => ({
              menuItemId: i.menuItemId,
              name: i.name,
              qty: i.qty,
              revenue: i.qty * i.unitPrice,
            })),
          },
          ...prev.closedChecks,
        ];
        if (ord.commissionAmount > 0) {
          updates.accountingEntries = [
            {
              id: `acc-kom-${Date.now()}`,
              voucherNo: `KOM-${Math.floor(100 + Math.random() * 899)}`,
              date: nowTimestamp(),
              docType: 'Platform Komisyon Gider Fişi',
              accountCode: '760.01.005',
              counterparty: ord.channel,
              paymentChannel: `%${ord.commissionRate} komisyon`,
              description: `${ord.orderNo} brüt ${formatTL(ord.subtotal, 0)} - komisyon ${formatTL(ord.commissionAmount)}`,
              netAmount: Math.round((ord.commissionAmount / 1.2) * 100) / 100,
              vatAmount: Math.round((ord.commissionAmount - ord.commissionAmount / 1.2) * 100) / 100,
              grossAmount: ord.commissionAmount,
              status: 'Bekliyor',
            },
            ...prev.accountingEntries,
          ];
        }
      }
      return {
        ...prev,
        ...updates,
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: nextStage === 'Teslim Edildi' ? 'payment' : 'service',
            fromLabel: `${ord.channel} #${ord.orderNo}`,
            toLabel: nextStage === 'Teslim Edildi' ? 'Z Raporu + Muhasebe' : `Kurye (${ord.courier})`,
            title: nextStage === 'Teslim Edildi' ? 'Paket Teslim & Hesap Kapandı' : 'Kuryeye Teslim Edildi',
            detail:
              nextStage === 'Teslim Edildi'
                ? `${ord.customerName} · ${ord.paymentLabel} · Z Raporuna işlendi.`
                : `${ord.courier} yola çıktı (${ord.address}).`,
            amount: ord.subtotal,
            targetTab: nextStage === 'Teslim Edildi' ? 'zreport' : 'delivery',
          })
        ),
      };
    });

    if (nextStage === 'Kuryeye Verildi' || nextStage === 'Teslim Edildi') {
      setOrders((prev) =>
        prev.map((o) =>
          (o.tableId === deliveryId || o.ticketNo === ord.orderNo) && o.status !== 'served'
            ? {
                ...o,
                status: 'served',
                readyAt: o.readyAt ?? timeStr,
                servedAt: timeStr,
                servedBy: ord.courier,
              }
            : o
        )
      );
    }

    showToast(
      nextStage === 'Teslim Edildi'
        ? `${ord.orderNo} teslim edildi ve Z Raporu / Muhasebe havuzuna eklendi.`
        : `${ord.orderNo} kuryeye (${ord.courier}) teslim edildi.`
    );
  };

  const handleCreateDelivery = (payload: {
    channel: DeliveryChannel;
    customerName: string;
    phone: string;
    address: string;
    note?: string;
    courier: string;
    paymentLabel: string;
    items: {
      menuItemId: string;
      name: string;
      qty: number;
      unitPrice: number;
      vatRate: 1 | 10 | 20;
      options?: string[];
    }[];
  }) => {
    const subtotal = payload.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const rate = state.commissionRates[payload.channel] ?? 0;
    const comm = Math.round(((subtotal * rate) / 100) * 100) / 100;
    const prefix =
      payload.channel === 'Trendyol Yemek'
        ? 'TY'
        : payload.channel === 'Getir'
        ? 'GT'
        : payload.channel === 'Yemeksepeti'
        ? 'YS'
        : 'TL';
    const orderNo = `${prefix}-${Math.floor(4000 + Math.random() * 5999)}`;

    setState((prev) => {
      const { nextIngredients, nextDrafts, stockSummary } = deductIngredientsFromStock(
        prev.ingredients,
        prev.menuItems,
        prev.supplierDrafts,
        payload.items.map((i) => ({ menuItemId: i.menuItemId, qty: i.qty }))
      );

      return {
        ...prev,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: 'order',
            fromLabel: payload.channel,
            toLabel: 'Mutfak (KDS) + Stok',
            title: `Paket Sipariş #${orderNo}`,
            detail: `${payload.customerName}${stockSummary ? ` · Stok: ${stockSummary}` : ''}`,
            amount: subtotal,
            targetTab: 'kds',
          })
        ),
        deliveries: [
          {
            id: `dl-${Date.now()}`,
            orderNo,
            channel: payload.channel,
            customerName: payload.customerName,
            phone: payload.phone,
            address: payload.address,
            note: payload.note,
            courier: payload.courier,
            stage: 'Hazırlanıyor',
            createdAt: Date.now(),
            items: payload.items,
            subtotal,
            commissionRate: rate,
            commissionAmount: comm,
            paymentLabel: payload.paymentLabel,
          },
          ...prev.deliveries,
        ],
      };
    });

    const dlNow = Date.now();
    const deliveryKitchenOrder: KitchenOrder = {
      id: `ord-dl-${dlNow}-${Math.floor(Math.random() * 999)}`,
      tableId: `dl-${orderNo}`,
      tableName: `${payload.channel} #${orderNo}`,
      ticketNo: orderNo,
      channel: payload.channel,
      waiterOrCourier: payload.courier,
      timestamp: dlNow,
      status: 'preparing',
      items: payload.items.map((it, idx) => {
        const def = state.menuItems.find((m) => m.id === it.menuItemId);
        return {
          id: `dki-${dlNow}-${idx}`,
          name: it.name,
          qty: it.qty,
          options: [
            ...(it.options ?? []),
            ...(payload.note && idx === 0 ? [`Not: ${payload.note}`] : []),
          ],
          done: false,
          station: def?.station ?? (def ? getStationForCategory(def.category) : 'Izgara / Sıcak'),
        };
      }),
    };
    setOrders((prev) => [deliveryKitchenOrder, ...prev]);

    showToast(`${orderNo} paket siparişi oluşturuldu, KDS'ye düştü ve stoktan düşüldü.`);
  };

  // MODULE 4: KDS (Doğrudan ortak orders dizisini okur/günceller)
  const handleToggleKdsItem = (orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              items: order.items.map((i) =>
                i.id === itemId ? { ...i, done: !i.done } : i
              ),
            }
          : order
      )
    );
  };

  const handleMarkKdsReady = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const tStr = nowTimeShort();
    const dishNames = order.items.slice(0, 2).map((i) => i.name).join(', ');
    const moreCount = order.items.length > 2 ? ` (+${order.items.length - 2})` : '';
    const readyMessage = `${order.tableName} - ${dishNames}${moreCount} Hazır, Servis Bekliyor!`;

    if (soundEnabled) playChefChime('call');

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'ready', readyAt: tStr } : o
      )
    );
    setState((prev) => ({
      ...prev,
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'kitchen',
          fromLabel: 'Mutfak (KDS)',
          toLabel: 'Garson Mobil + Tezgah',
          title: `${order.ticketNo} Hazır · ${order.tableName}`,
          detail: `${order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')} — garson teslimi bekleniyor.`,
          tableId: order.tableId,
          targetTab: 'waiter',
        })
      ),
      waiterNotifications: [
        {
          id: `wn-ready-${Date.now()}`,
          time: tStr,
          type: 'kds_ready',
          orderId: order.id,
          tableId: order.tableId,
          tableName: order.tableName,
          itemsSummary: order.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
          message: readyMessage,
          acknowledged: false,
        },
        ...prev.waiterNotifications,
      ],
    }));
    showToast(`Garson Bildirimi: ${readyMessage}`, 'ok');
  };

  // GARSON MUTFAKTAN TESLİM ALIR & SERVİS EDER (ready -> served)
  const handleServeOrder = (orderId: string, waiterName?: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status === 'served') return;
    const tStr = nowTimeShort();
    const actor = waiterName || order.waiterOrCourier || 'Garson';

    if (soundEnabled) playChefChime('order');

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'served',
              readyAt: o.readyAt ?? tStr,
              servedAt: tStr,
              servedBy: actor,
            }
          : o
      )
    );

    setState((prev) => ({
      ...prev,
      waiterNotifications: prev.waiterNotifications.map((n) =>
        n.orderId === orderId || (n.type === 'kds_ready' && n.tableId === order.tableId && !n.acknowledged)
          ? { ...n, acknowledged: true }
          : n
      ),
      deliveries: prev.deliveries.map((d) =>
        d.orderNo === order.ticketNo && d.stage === 'Hazırlanıyor'
          ? { ...d, stage: 'Kuryeye Verildi' }
          : d
      ),
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'service',
          fromLabel: `${actor} · Garson`,
          toLabel: order.tableName,
          title: `${order.ticketNo} Teslim Alındı & Servis Edildi`,
          detail: `${order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')} masaya ulaştırıldı.`,
          tableId: order.tableId,
          targetTab: order.channel === 'Masa' ? 'tables' : 'delivery',
        })
      ),
    }));

    showToast(`${order.tableName} (${order.ticketNo}) ${actor} tarafından teslim alındı ve servis edildi.`);
  };

  // MÜŞTERİ QR MENÜDEN SELF-SERVİS ÖDEME (Masadan Kart / Dijital QR / Ön Ödemeli Cüzdan)
  const handleQrPayTable = (
    tableId: string,
    payload: {
      method: 'card' | 'qr_wallet' | 'prepaid_wallet';
      tipAmount: number;
      walletCustomerId?: string;
    }
  ): { checkNo: string; total: number } | null => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl || tbl.items.length === 0) return null;

    const rawNet = tbl.items.reduce(
      (s, i) => (i.complimentaryReason ? s : s + i.qty * i.unitPrice),
      0
    );
    const tip = Math.max(0, Math.round((payload.tipAmount || 0) * 100) / 100);
    const totalPay = Math.round((rawNet + tip) * 100) / 100;

    if (payload.method === 'prepaid_wallet') {
      const cust = state.openAccounts.find((o) => o.id === payload.walletCustomerId);
      if (!cust || (cust.walletBalance ?? 0) < totalPay) {
        showToast('Seçili cüzdan kartında yeterli bakiye bulunmuyor.', 'warn');
        return null;
      }
    }

    const payments: PaymentBreakdown = {
      cash: 0,
      pos: 0,
      qrAmount: payload.method === 'prepaid_wallet' ? undefined : totalPay,
      mealCard: 0,
      mealCardBrand: 'Multinet',
      openAccount: 0,
      walletAmount: payload.method === 'prepaid_wallet' ? totalPay : 0,
      walletCustomerId: payload.method === 'prepaid_wallet' ? payload.walletCustomerId : undefined,
    };

    const channelLabel =
      payload.method === 'prepaid_wallet'
        ? 'Müşteri QR + Cüzdan'
        : payload.method === 'qr_wallet'
        ? 'Müşteri Dijital QR'
        : 'Müşteri QR Online Kart';

    const closed = handleCloseTableCheck({
      tableId,
      discountAmount: 0,
      complimentaryAmount: 0,
      payments,
      tipAmount: tip,
      qrSourceLabel: `${tbl.name} · ${channelLabel}`,
    });

    if (!closed) return null;

    if (soundEnabled) playChefChime('bill');

    setState((prev) => ({
      ...prev,
      waiterNotifications: [
        {
          id: `wn-qrpay-${Date.now()}`,
          time: nowTimeShort(),
          type: 'qr_payment',
          tableId: tbl.id,
          tableName: tbl.name,
          message: `${tbl.name} misafiri QR ile ${formatTL(closed.total)} ödedi (${closed.checkNo}). Masa kapandı!`,
          totalAmount: closed.total,
          acknowledged: false,
        },
        ...prev.waiterNotifications,
      ],
    }));

    return { checkNo: closed.checkNo, total: closed.total };
  };

  // WAITER MOBILE TERMINAL ORDER SUBMISSION (Doğrudan ana orders dizisine ekler)
  const handleSubmitWaiterOrder = (
    tableId: string,
    waiterName: string,
    lines: WaiterOrderLinePayload[]
  ): KitchenOrder | null => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl || lines.length === 0) return null;

    const now = Date.now();
    const timeStr = nowTimeShort();
    const totalAmount = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
    const itemsSummary = lines
      .map((l) => `${l.qty}x ${l.menuItem.name} (${l.portionLabel})`)
      .join(', ');

    if (soundEnabled) playChefChime('order');

    const ticketNo = `EL-${Math.floor(100 + Math.random() * 899)}`;
    const newOrder: KitchenOrder = {
      id: `ord-wt-${now}-${Math.floor(Math.random() * 999)}`,
      tableId: tbl.id,
      tableName: tbl.name,
      ticketNo,
      channel: 'Masa',
      waiterOrCourier: `${waiterName} (El Terminali)`,
      timestamp: now,
      status: 'preparing',
      items: lines.map((l, idx) => ({
        id: `wki-${now}-${idx}`,
        name: l.menuItem.name,
        qty: l.qty,
        options: [
          l.portionLabel !== '1 Porsiyon' && l.portionLabel !== 'Standart'
            ? l.portionLabel
            : '',
          ...l.options,
          ...(l.note ? [`Not: ${l.note}`] : []),
        ].filter(Boolean),
        done: false,
        station: l.menuItem.station ?? getStationForCategory(l.menuItem.category),
      })),
    };

    // Doğrudan ortak orders dizisine ekle (status: 'preparing')
    setOrders((prev) => [newOrder, ...prev]);

    setState((prev) => {
      const { nextIngredients, nextDrafts, stockSummary, triggeredCriticalNames } =
        deductIngredientsFromStock(
          prev.ingredients,
          prev.menuItems,
          prev.supplierDrafts,
          lines.map((l) => ({ menuItemId: l.menuItem.id, qty: l.qty }))
        );

      const newAdisyonItems = lines.map((l, idx) => {
        const optionTags = [
          l.portionLabel !== '1 Porsiyon' && l.portionLabel !== 'Standart'
            ? l.portionLabel
            : '',
          ...l.options,
          l.note ? `Not: ${l.note}` : '',
        ].filter(Boolean);
        return {
          id: `wt-${now}-${idx}-${Math.floor(Math.random() * 999)}`,
          menuItemId: l.menuItem.id,
          name: l.menuItem.name,
          category: l.menuItem.category,
          qty: l.qty,
          unitPrice: l.unitPrice,
          vatRate: l.menuItem.vatRate,
          options: optionTags,
          sentToKds: true,
        };
      });

      const events: AutomationEvent[] = [
        makeAutomationEvent({
          stage: 'order',
          fromLabel: `${waiterName} · El Terminali`,
          toLabel: 'Mutfak (KDS) + Masa + Stok',
          title: `${ticketNo} · ${tbl.name} Siparişi`,
          detail: `${itemsSummary}${stockSummary ? ` · Stok: ${stockSummary}` : ''}`,
          amount: totalAmount,
          tableId: tbl.id,
          targetTab: 'kds',
        }),
      ];
      if (triggeredCriticalNames.length > 0) {
        events.unshift(
          makeAutomationEvent({
            stage: 'stock',
            fromLabel: 'Reçete Stok Düşümü',
            toLabel: 'Tedarik & Stok',
            title: `Kritik Stok: ${triggeredCriticalNames.join(', ')}`,
            detail: 'Otomatik tedarikçi taslağı oluşturuldu.',
            targetTab: 'recipes',
          })
        );
      }

      return {
        ...prev,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
        automationLog: prependAutomationEvents(prev.automationLog, ...events),
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: t.status === 'empty' ? 'occupied' : t.status,
                openedAt: t.openedAt ?? now,
                guestCount: t.guestCount || 2,
                waiter: t.status === 'empty' ? waiterName : t.waiter,
                items: [...t.items, ...newAdisyonItems],
              }
            : t
        ),
        waiterNotifications: [
          {
            id: `wn-wt-${now}`,
            time: timeStr,
            type: 'waiter_order',
            tableId: tbl.id,
            tableName: tbl.name,
            message: `${waiterName} · ${tbl.name} siparişi mutfağa iletildi`,
            itemsSummary,
            totalAmount,
            acknowledged: true,
          },
          ...prev.waiterNotifications,
        ],
        offlineQueue: prev.isOffline
          ? [
              {
                id: `OFF-${Math.floor(100 + Math.random() * 899)}`,
                time: timeStr,
                action: 'GARSON_SIPARIS',
                description: `${tbl.name} (${waiterName}) - ${itemsSummary}`,
                amount: totalAmount,
              },
              ...prev.offlineQueue,
            ]
          : prev.offlineQueue,
      };
    });

    showToast(
      `Yeni El Terminali Siparişi: ${tbl.name} (${formatTL(totalAmount, 0)}) mutfağa (KDS) düştü!`,
      'ok'
    );
    return newOrder;
  };

  // MODULE 5: RECIPES & STOCK
  const handleUpdateRecipeQty = (menuItemId: string, ingredientId: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === menuItemId
          ? {
              ...m,
              recipe: m.recipe.map((r) => (r.ingredientId === ingredientId ? { ...r, qty } : r)),
            }
          : m
      ),
    }));
  };

  const handleAddRecipeIngredient = (menuItemId: string, ingredientId: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) => {
        if (m.id !== menuItemId) return m;
        if (m.recipe.some((r) => r.ingredientId === ingredientId)) {
          return {
            ...m,
            recipe: m.recipe.map((r) => (r.ingredientId === ingredientId ? { ...r, qty } : r)),
          };
        }
        return { ...m, recipe: [...m.recipe, { ingredientId, qty }] };
      }),
    }));
    showToast('Hammadde reçeteye eklendi.');
  };

  const handleRemoveRecipeIngredient = (menuItemId: string, ingredientId: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === menuItemId
          ? { ...m, recipe: m.recipe.filter((r) => r.ingredientId !== ingredientId) }
          : m
      ),
    }));
  };

  // STOK MAL ALIMI & TEDARİKÇİ CARİ BORÇLANDIRMA
  const applyPurchaseToState = (
    prev: ChefOsState,
    payload: {
      ingredientId: string;
      addQty: number;
      totalCost: number;
      supplierName?: string;
      docNo?: string;
      paymentMode: 'cari' | 'cash';
      cashMethod?: SupplierPaymentMethod;
      note?: string;
    }
  ): ChefOsState => {
    const ing = prev.ingredients.find((i) => i.id === payload.ingredientId);
    if (!ing || payload.addQty <= 0) return prev;

    const supplierName = payload.supplierName?.trim() || ing.supplier;
    const totalCost = Math.round(Math.max(0, payload.totalCost) * 100) / 100;
    const newUnitCost =
      totalCost > 0 ? Math.round((totalCost / payload.addQty) * 10000) / 10000 : ing.costPerUnit;
    const ts = nowTimestamp();
    const docNo = payload.docNo?.trim() || `IRS-${Math.floor(1000 + Math.random() * 8999)}`;

    const currentSuppliers = ensureSupplierAccounts(prev.supplierAccounts, prev.ingredients);
    let supplierRec = currentSuppliers.find(
      (s) => s.supplierName.toLowerCase() === supplierName.toLowerCase()
    );
    let nextSuppliers: SupplierAccount[];
    if (!supplierRec) {
      supplierRec = {
        id: `sup-${Date.now()}`,
        supplierName,
        totalDebt: payload.paymentMode === 'cari' ? totalCost : 0,
        totalPurchased: totalCost,
        totalPaid: payload.paymentMode === 'cash' ? totalCost : 0,
        lastActivity: todayTR(),
      };
      nextSuppliers = [supplierRec, ...currentSuppliers];
    } else {
      nextSuppliers = currentSuppliers.map((s) =>
        s.id === supplierRec!.id
          ? {
              ...s,
              totalDebt:
                payload.paymentMode === 'cari'
                  ? Math.round((s.totalDebt + totalCost) * 100) / 100
                  : s.totalDebt,
              totalPurchased: Math.round((s.totalPurchased + totalCost) * 100) / 100,
              totalPaid:
                payload.paymentMode === 'cash'
                  ? Math.round((s.totalPaid + totalCost) * 100) / 100
                  : s.totalPaid,
              lastActivity: todayTR(),
            }
          : s
      );
    }

    const qtyLabel =
      ing.unit === 'gr' && payload.addQty >= 1000
        ? `+${(payload.addQty / 1000).toFixed(2).replace(/\.00$/, '')} kg`
        : `+${payload.addQty} ${ing.unit}`;
    const purchaseDesc = `${ing.name} (${qtyLabel})${payload.note ? ` · ${payload.note}` : ''}`;

    const newLedgerEntries: SupplierLedgerEntry[] = [
      {
        id: `sl-buy-${Date.now()}`,
        date: ts,
        supplierId: supplierRec.id,
        supplierName: supplierRec.supplierName,
        type: 'Alım (Borç)',
        docNo,
        description: purchaseDesc,
        amount: totalCost,
      },
      ...(payload.paymentMode === 'cash' && totalCost > 0
        ? [
            {
              id: `sl-cash-${Date.now() + 1}`,
              date: ts,
              supplierId: supplierRec.id,
              supplierName: supplierRec.supplierName,
              type: 'Kasa Ödemesi' as const,
              docNo: `TED-${Math.floor(200 + Math.random() * 799)}`,
              description: `${docNo} peşin kasa ödemesi`,
              paymentChannel: payload.cashMethod ?? ('Nakit' as SupplierPaymentMethod),
              amount: totalCost,
            },
          ]
        : []),
    ];

    const vatRate = 1; // Gıda hammaddesi %1 KDV
    const netAmount = Math.round((totalCost / (1 + vatRate / 100)) * 100) / 100;
    const vatAmount = Math.round((totalCost - netAmount) * 100) / 100;

    const newAccEntries: AccountingEntry[] = [
      {
        id: `acc-buy-${Date.now()}`,
        voucherNo: docNo,
        date: ts,
        docType: 'Tedarikçi Mal Alım Fişi',
        accountCode: '150.01.001',
        counterparty: supplierRec.supplierName,
        paymentChannel:
          payload.paymentMode === 'cari'
            ? 'Tedarikçi Cari (Borç)'
            : `Peşin Kasa (${payload.cashMethod ?? 'Nakit'})`,
        description: purchaseDesc,
        netAmount,
        vatAmount,
        grossAmount: totalCost,
        status: 'Bekliyor',
        taxId: supplierRec.taxId,
      },
      ...(payload.paymentMode === 'cash' && totalCost > 0
        ? [
            {
              id: `acc-buy-pay-${Date.now() + 1}`,
              voucherNo: `TED-${Math.floor(200 + Math.random() * 799)}`,
              date: ts,
              docType: 'Tedarikçi Cari Ödeme Makbuzu' as const,
              accountCode: '320.01.001',
              counterparty: supplierRec.supplierName,
              paymentChannel: payload.cashMethod ?? 'Nakit',
              description: `${docNo} mal alımı peşin ödemesi`,
              netAmount: totalCost,
              vatAmount: 0,
              grossAmount: totalCost,
              status: 'Bekliyor' as const,
              taxId: supplierRec.taxId,
            },
          ]
        : []),
    ];

    return {
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === payload.ingredientId
          ? {
              ...i,
              currentQty: Math.round((i.currentQty + payload.addQty) * 100) / 100,
              costPerUnit: newUnitCost,
              supplier: supplierName,
              lastUpdated: todayTR(),
            }
          : i
      ),
      supplierAccounts: nextSuppliers,
      supplierLedger: [...newLedgerEntries.reverse(), ...(prev.supplierLedger ?? [])],
      accountingEntries: [...newAccEntries, ...prev.accountingEntries],
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'stock',
          fromLabel: supplierRec.supplierName,
          toLabel: payload.paymentMode === 'cari' ? 'Depo + Tedarikçi Borcu' : 'Depo + Peşin Kasa',
          title: `${docNo} · ${ing.name} (${qtyLabel})`,
          detail:
            payload.paymentMode === 'cari'
              ? `${formatTL(totalCost)} tedarikçi carisine borç işlendi — kasadan ödenebilir.`
              : `${formatTL(totalCost)} kasadan peşin (${payload.cashMethod ?? 'Nakit'}) ödendi.`,
          amount: totalCost,
          targetTab: payload.paymentMode === 'cari' ? 'cashier' : 'recipes',
        })
      ),
    };
  };

  const handleStockPurchase = (payload: {
    ingredientId: string;
    addQty: number;
    totalCost: number;
    supplierName: string;
    docNo?: string;
    paymentMode: 'cari' | 'cash';
    cashMethod?: SupplierPaymentMethod;
    note?: string;
  }) => {
    const ing = state.ingredients.find((i) => i.id === payload.ingredientId);
    if (!ing || payload.addQty <= 0) return;

    setState((prev) => applyPurchaseToState(prev, payload));

    showToast(
      payload.paymentMode === 'cari'
        ? `${ing.name} stoğa eklendi ve ${payload.supplierName} carisine ${formatTL(payload.totalCost)} borç işlendi.`
        : `${ing.name} stoğa eklendi ve kasadan ${formatTL(payload.totalCost)} peşin ödendi.`
    );
  };

  const handleRestockIngredient = (ingredientId: string, addQty: number) => {
    const ing = state.ingredients.find((i) => i.id === ingredientId);
    if (!ing) return;
    const totalCost = Math.round(addQty * ing.costPerUnit * 100) / 100;
    setState((prev) =>
      applyPurchaseToState(prev, {
        ingredientId,
        addQty,
        totalCost,
        supplierName: ing.supplier,
        paymentMode: 'cari',
      })
    );
    showToast(
      `${ing.name} stoğa eklendi ve ${ing.supplier} carisine ${formatTL(totalCost)} borç işlendi.`
    );
  };

  const handleCreateSupplierDraft = (ingredientId: string) => {
    const ing = state.ingredients.find((i) => i.id === ingredientId);
    if (!ing) return;
    setState((prev) => ({
      ...prev,
      supplierDrafts: [makeDraftForIngredient(ing, prev.supplierDrafts.length + 1), ...prev.supplierDrafts],
    }));
    showToast(`${ing.supplier} için sipariş taslağı oluşturuldu.`);
  };

  const handleAdvanceDraftStatus = (draftId: string, nextStatus: SupplierDraftOrder['status']) => {
    const dr = state.supplierDrafts.find((d) => d.id === draftId);
    if (!dr) return;
    setState((prev) => {
      const updatedDrafts = prev.supplierDrafts.map((d) =>
        d.id === draftId ? { ...d, status: nextStatus } : d
      );
      if (nextStatus === 'Teslim Alındı') {
        const nextState = applyPurchaseToState(prev, {
          ingredientId: dr.ingredientId,
          addQty: dr.orderQty,
          totalCost: dr.estimatedCost,
          supplierName: dr.supplier,
          docNo: dr.draftNo,
          paymentMode: 'cari',
          note: 'Tedarik taslağı teslim kabulü',
        });
        return {
          ...nextState,
          supplierDrafts: updatedDrafts,
        };
      }
      return {
        ...prev,
        supplierDrafts: updatedDrafts,
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: 'stock',
            fromLabel: dr.supplier,
            toLabel: 'Tedarik Süreci',
            title: `${dr.draftNo} · ${dr.ingredientName} (${nextStatus})`,
            detail: 'Sipariş tedarikçiye onaylandı.',
            amount: dr.estimatedCost,
            targetTab: 'recipes',
          })
        ),
      };
    });
    showToast(
      nextStatus === 'Teslim Alındı'
        ? `${dr.ingredientName} stoğa alındı ve ${dr.supplier} carisine ${formatTL(dr.estimatedCost)} borç işlendi!`
        : `${dr.draftNo} tedarikçiye iletildi.`
    );
  };

  // LIVE PRICE & SOLD-OUT SYNC (Recipes -> QR Menu)
  const handleUpdateMenuItemPrice = (menuItemId: string, newPrice: number) => {
    const clean = Math.max(1, Math.round(newPrice));
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === menuItemId ? { ...m, price: clean } : m
      ),
    }));
  };

  const handleToggleMenuItemSoldOut = (menuItemId: string) => {
    const target = state.menuItems.find((m) => m.id === menuItemId);
    if (!target) return;
    const nextSoldOut = !target.soldOut;
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === menuItemId ? { ...m, soldOut: nextSoldOut } : m
      ),
    }));
    showToast(
      nextSoldOut
        ? `${target.name} "Tükendi" olarak işaretlendi. QR menüde anında güncellendi.`
        : `${target.name} tekrar satışa açıldı. QR menüde aktif.`,
      nextSoldOut ? 'warn' : 'ok'
    );
  };

  // MENU, TABLE, RESERVATION & WASTE CRUD
  const handleAddMenuItem = (payload: {
    name: string;
    category: MenuCategory;
    price: number;
    vatRate: 1 | 10 | 20;
    description?: string;
  }) => {
    const cleanName = payload.name.trim();
    if (!cleanName || payload.price <= 0) return;
    const newItem: MenuItem = {
      id: `mn-custom-${Date.now()}`,
      code: `URN-${Math.floor(200 + Math.random() * 799)}`,
      name: cleanName,
      category: payload.category,
      price: Math.round(payload.price),
      vatRate: payload.vatRate,
      availableOptions: [],
      recipe: [],
      description: payload.description?.trim() || undefined,
      station: getStationForCategory(payload.category),
      dietaryTags: [],
    };
    setState((prev) => ({
      ...prev,
      menuItems: [newItem, ...prev.menuItems],
    }));
    showToast(`${cleanName} menüye eklendi.`);
  };

  const handleDeleteMenuItem = (menuItemId: string) => {
    const target = state.menuItems.find((m) => m.id === menuItemId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== menuItemId),
    }));
    showToast(`${target.name} menüden kaldırıldı.`, 'warn');
  };

  const handleAddTable = (payload: { name: string; zone: ZoneType; seats: number }) => {
    const clean = payload.name.trim();
    if (!clean) return;
    const newTableId = `tbl-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      tables: [
        ...prev.tables,
        {
          id: newTableId,
          name: clean,
          zone: payload.zone,
          seats: Math.max(1, payload.seats),
          status: 'empty',
          waiter: 'Murat K.',
          guestCount: 0,
          items: [],
        },
      ],
    }));
    showToast(`${clean} (${payload.zone}) eklendi.`);
  };

  const handleCreateReservation = (payload: {
    tableId: string;
    customerName: string;
    phone: string;
    dateTime: string;
    guestCount: number;
    note?: string;
  }) => {
    const tbl = state.tables.find((t) => t.id === payload.tableId);
    if (!tbl || !payload.customerName.trim()) return;
    const res: TableReservation = {
      id: `res-${Date.now()}`,
      tableId: tbl.id,
      tableName: tbl.name,
      customerName: payload.customerName.trim(),
      phone: payload.phone.trim(),
      dateTime: payload.dateTime.trim() || '20:00',
      guestCount: Math.max(1, payload.guestCount),
      note: payload.note?.trim() || undefined,
      status: 'Bekliyor',
    };
    setState((prev) => ({
      ...prev,
      reservations: [res, ...(prev.reservations ?? [])],
      tables: prev.tables.map((t) =>
        t.id === tbl.id && t.status === 'empty'
          ? { ...t, status: 'reserved', reservationId: res.id, customerNote: `${res.customerName} (${res.dateTime})` }
          : t
      ),
    }));
    showToast(`${tbl.name} · ${res.customerName} için ${res.dateTime} rezervasyonu oluşturuldu.`);
  };

  const handleSeatReservation = (reservationId: string) => {
    const res = (state.reservations ?? []).find((r) => r.id === reservationId);
    if (!res) return;
    setState((prev) => ({
      ...prev,
      reservations: (prev.reservations ?? []).map((r) =>
        r.id === reservationId ? { ...r, status: 'Oturtuldu' } : r
      ),
      tables: prev.tables.map((t) =>
        t.id === res.tableId
          ? {
              ...t,
              status: t.status === 'reserved' || t.status === 'empty' ? 'occupied' : t.status,
              openedAt: t.openedAt ?? Date.now(),
              guestCount: res.guestCount,
            }
          : t
      ),
    }));
    setSelectedTableId(res.tableId);
    setTableDrawerOpen(true);
    showToast(`${res.customerName} · ${res.tableName} masasına oturtuldu.`);
  };

  const handleCancelReservation = (reservationId: string) => {
    const res = (state.reservations ?? []).find((r) => r.id === reservationId);
    if (!res) return;
    setState((prev) => ({
      ...prev,
      reservations: (prev.reservations ?? []).map((r) =>
        r.id === reservationId ? { ...r, status: 'İptal' } : r
      ),
      tables: prev.tables.map((t) =>
        t.id === res.tableId && t.reservationId === reservationId && t.status === 'reserved'
          ? { ...t, status: 'empty', reservationId: undefined, customerNote: undefined }
          : t
      ),
    }));
    showToast(`${res.customerName} rezervasyonu iptal edildi.`, 'warn');
  };

  const handleLogWaste = (payload: {
    ingredientId: string;
    qty: number;
    reason: WasteLogEntry['reason'];
    note?: string;
  }) => {
    const ing = state.ingredients.find((i) => i.id === payload.ingredientId);
    if (!ing || payload.qty <= 0) return;
    const isSurplus = payload.reason === 'Sayım Fazlası';
    const loss = isSurplus ? 0 : Math.round(payload.qty * ing.costPerUnit * 100) / 100;
    const entry: WasteLogEntry = {
      id: `ws-${Date.now()}`,
      date: nowTimestamp(),
      ingredientId: ing.id,
      ingredientName: ing.name,
      qty: payload.qty,
      unit: ing.unit,
      estimatedLoss: loss,
      reason: payload.reason,
      note: payload.note?.trim() || undefined,
    };
    setState((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ing.id
          ? {
              ...i,
              currentQty: Math.max(
                0,
                Math.round((isSurplus ? i.currentQty + payload.qty : i.currentQty - payload.qty) * 100) / 100
              ),
              lastUpdated: todayTR(),
            }
          : i
      ),
      wasteLogs: [entry, ...(prev.wasteLogs ?? [])],
    }));
    showToast(
      isSurplus
        ? `${ing.name} sayım fazlası (+${payload.qty} ${ing.unit}) stoğa eklendi.`
        : `${ing.name} fire/çıkış (-${payload.qty} ${ing.unit}) kaydedildi.`,
      isSurplus ? 'ok' : 'warn'
    );
  };

  // MODULE 7: QR MENU & TABLE ORDERING
  const handleSubmitQrOrder = (tableId: string, lines: QrOrderLinePayload[]) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl || lines.length === 0) return;

    const timeStr = nowTimeShort();
    const totalAmount = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
    const itemsSummary = lines
      .map((l) => `${l.qty}x ${l.menuItem.name} (${l.portionLabel})`)
      .join(', ');

    if (soundEnabled) playChefChime('order');

    const qrNow = Date.now();
    const ticketNo = `QR-${Math.floor(100 + Math.random() * 899)}`;
    const qrOrder: KitchenOrder = {
      id: `ord-qr-${qrNow}-${Math.floor(Math.random() * 999)}`,
      tableId: tbl.id,
      tableName: `${tbl.name} (QR Menü)`,
      ticketNo,
      channel: 'Masa',
      waiterOrCourier: tbl.waiter,
      timestamp: qrNow,
      status: 'preparing',
      items: lines.map((l, idx) => ({
        id: `qki-${qrNow}-${idx}`,
        name: l.menuItem.name,
        qty: l.qty,
        options: [l.portionLabel, ...l.options, ...(l.note ? [`Not: ${l.note}`] : [])],
        done: false,
        station: l.menuItem.station ?? getStationForCategory(l.menuItem.category),
      })),
    };
    setOrders((prev) => [qrOrder, ...prev]);

    setState((prev) => {
      const { nextIngredients, nextDrafts, stockSummary, triggeredCriticalNames } =
        deductIngredientsFromStock(
          prev.ingredients,
          prev.menuItems,
          prev.supplierDrafts,
          lines.map((l) => ({ menuItemId: l.menuItem.id, qty: l.qty }))
        );

      const newAdisyonItems = lines.map((l, idx) => {
        const optionTags = [
          l.portionLabel !== (l.menuItem.portions?.[0]?.label ?? '1 Porsiyon') ? l.portionLabel : '',
          ...l.options,
          l.note ? `Not: ${l.note}` : '',
          'QR Menü',
        ].filter(Boolean);
        return {
          id: `qr-${Date.now()}-${idx}-${Math.floor(Math.random() * 999)}`,
          menuItemId: l.menuItem.id,
          name: l.menuItem.name,
          category: l.menuItem.category,
          qty: l.qty,
          unitPrice: l.unitPrice,
          vatRate: l.menuItem.vatRate,
          options: optionTags,
          sentToKds: true,
        };
      });

      const events: AutomationEvent[] = [
        makeAutomationEvent({
          stage: 'order',
          fromLabel: `${tbl.name} · Müşteri QR`,
          toLabel: 'Mutfak (KDS) + Adisyon + Stok',
          title: `${ticketNo} QR Siparişi Geldi`,
          detail: `${itemsSummary}${stockSummary ? ` · Stok: ${stockSummary}` : ''}`,
          amount: totalAmount,
          tableId: tbl.id,
          targetTab: 'kds',
        }),
      ];
      if (triggeredCriticalNames.length > 0) {
        events.unshift(
          makeAutomationEvent({
            stage: 'stock',
            fromLabel: 'QR Reçete Düşümü',
            toLabel: 'Tedarik & Stok',
            title: `Kritik Stok: ${triggeredCriticalNames.join(', ')}`,
            detail: 'Minimum stok altına düştü, tedarik taslağı hazır.',
            targetTab: 'recipes',
          })
        );
      }

      return {
        ...prev,
        ingredients: nextIngredients,
        supplierDrafts: nextDrafts,
        automationLog: prependAutomationEvents(prev.automationLog, ...events),
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: t.status === 'empty' ? 'occupied' : t.status,
                openedAt: t.openedAt ?? Date.now(),
                guestCount: t.guestCount || 2,
                lastQrOrderAt: timeStr,
                items: [...t.items, ...newAdisyonItems],
              }
            : t
        ),
        waiterNotifications: [
          {
            id: `wn-qr-${Date.now()}`,
            time: timeStr,
            type: 'qr_order',
            orderId: qrOrder.id,
            tableId: tbl.id,
            tableName: tbl.name,
            message: `${tbl.name} masasından yeni QR sipariş geldi!`,
            itemsSummary,
            totalAmount,
            acknowledged: false,
          },
          ...prev.waiterNotifications,
        ],
        offlineQueue: prev.isOffline
          ? [
              {
                id: `OFF-${Math.floor(100 + Math.random() * 899)}`,
                time: timeStr,
                action: 'QR_SIPARIS',
                description: `${tbl.name} (QR) - ${itemsSummary}`,
                amount: totalAmount,
              },
              ...prev.offlineQueue,
            ]
          : prev.offlineQueue,
      };
    });

    showToast(
      `Yeni QR Sipariş: ${tbl.name} (${formatTL(totalAmount, 0)}) mutfak (KDS) ve adisyona eklendi!`,
      'ok'
    );
  };

  const handleQrCallWaiter = (tableId: string, reason: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    const timeStr = nowTimeShort();
    if (soundEnabled) playChefChime('call');

    setState((prev) => ({
      ...prev,
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'call',
          fromLabel: `${tbl.name} · Müşteri QR`,
          toLabel: 'Garson Mobil + Salon',
          title: `Garson Çağrısı: ${reason}`,
          detail: `${tbl.name} masasına garson yönlendirildi.`,
          tableId: tbl.id,
          targetTab: 'waiter',
        })
      ),
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? { ...t, waiterCallActive: true, waiterCallReason: reason }
          : t
      ),
      waiterNotifications: [
        {
          id: `wn-call-${Date.now()}`,
          time: timeStr,
          type: 'waiter_call',
          tableId: tbl.id,
          tableName: tbl.name,
          message: `${tbl.name} garson çağırıyor: ${reason}`,
          acknowledged: false,
        },
        ...prev.waiterNotifications,
      ],
    }));

    showToast(`Garson Çağrısı: ${tbl.name} — ${reason}`, 'warn');
  };

  const handleQrRequestBill = (tableId: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    const timeStr = nowTimeShort();
    const tableTotal = tbl.items.reduce(
      (s, i) => (i.complimentaryReason ? s : s + i.qty * i.unitPrice),
      0
    );
    if (soundEnabled) playChefChime('bill');

    setState((prev) => ({
      ...prev,
      automationLog: prependAutomationEvents(
        prev.automationLog,
        makeAutomationEvent({
          stage: 'call',
          fromLabel: `${tbl.name} · Müşteri QR`,
          toLabel: 'Garson Mobil + Kasa',
          title: `${tbl.name} Hesap İstedi`,
          detail: 'Misafir QR menüden hesap talep etti, masa kasa ekranında öne alındı.',
          amount: tableTotal,
          tableId: tbl.id,
          targetTab: 'cashier',
        })
      ),
      tables: prev.tables.map((t) =>
        t.id === tableId ? { ...t, status: 'bill_requested' } : t
      ),
      waiterNotifications: [
        {
          id: `wn-bill-${Date.now()}`,
          time: timeStr,
          type: 'bill_request',
          tableId: tbl.id,
          tableName: tbl.name,
          message: `${tbl.name} hesap istiyor! Masa turuncuya döndü.`,
          totalAmount: tableTotal,
          acknowledged: false,
        },
        ...prev.waiterNotifications,
      ],
    }));

    showToast(`Hesap İstendi: ${tbl.name} kasa ekranında turuncu uyarı veriyor.`, 'warn');
  };

  const handleAcknowledgeNotification = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      waiterNotifications: prev.waiterNotifications.map((n) =>
        n.id === notificationId ? { ...n, acknowledged: true } : n
      ),
    }));
  };

  const handleDismissWaiterCall = (tableId: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    setState((prev) => ({
      ...prev,
      automationLog: tbl
        ? prependAutomationEvents(
            prev.automationLog,
            makeAutomationEvent({
              stage: 'service',
              fromLabel: 'Garson / Salon',
              toLabel: tbl.name,
              title: `${tbl.name} Çağrısı Karşılandı`,
              detail: tbl.waiterCallReason ? `İstek: ${tbl.waiterCallReason}` : 'Misafir talebi tamamlandı.',
              tableId: tbl.id,
              targetTab: 'tables',
            })
          )
        : prev.automationLog,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? { ...t, waiterCallActive: false, waiterCallReason: undefined }
          : t
      ),
      waiterNotifications: prev.waiterNotifications.map((n) =>
        n.tableId === tableId && n.type === 'waiter_call' ? { ...n, acknowledged: true } : n
      ),
    }));
    showToast('Garson çağrısı tamamlandı olarak işaretlendi.');
  };

  // MODULE 6: READABLE Z-REPORT & ACCOUNTING EXPORTS
  const handleExportAccounting = (
    software: 'Logo' | 'Mikro' | 'Zirve' | 'Paraşüt' | 'Genel',
    format: 'preview' | 'html' | 'csv' | 'xml'
  ) => {
    const pending = state.accountingEntries.filter((e) => e.status === 'Bekliyor');
    const entriesToExport = pending.length > 0 ? pending : state.accountingEntries;

    const ts = nowTimestamp();
    if (format === 'xml') {
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        `<ChefOsAccountingBatch target="${escapeXml(software)}" exportedAt="${escapeXml(ts)}" count="${entriesToExport.length}">`,
        ...entriesToExport.map(
          (e) =>
            `  <Voucher no="${escapeXml(e.voucherNo)}">\n` +
            `    <Date>${escapeXml(e.date)}</Date>\n` +
            `    <DocumentType>${escapeXml(e.docType)}</DocumentType>\n` +
            `    <AccountCode>${escapeXml(e.accountCode)}</AccountCode>\n` +
            `    <Counterparty>${escapeXml(e.counterparty)}</Counterparty>\n` +
            `    <PaymentChannel>${escapeXml(e.paymentChannel)}</PaymentChannel>\n` +
            `    <Description>${escapeXml(e.description)}</Description>\n` +
            `    <NetAmount>${e.netAmount.toFixed(2)}</NetAmount>\n` +
            `    <VatAmount>${e.vatAmount.toFixed(2)}</VatAmount>\n` +
            `    <GrossAmount>${e.grossAmount.toFixed(2)}</GrossAmount>\n` +
            `  </Voucher>`
        ),
        '</ChefOsAccountingBatch>',
      ].join('\n');

      triggerFileDownload(
        `chefos-${software.toLowerCase()}-erp-teknik.xml`,
        xml,
        'application/xml;charset=utf-8'
      );
    }

    if (pending.length > 0) {
      setState((prev) => ({
        ...prev,
        accountingEntries: prev.accountingEntries.map((e) =>
          e.status === 'Bekliyor' ? { ...e, status: 'Muhasebeye Aktarıldı', exportedAt: ts } : e
        ),
        automationLog: prependAutomationEvents(
          prev.automationLog,
          makeAutomationEvent({
            stage: 'payment',
            fromLabel: 'Z Raporu & Muhasebe',
            toLabel: `${software} (${format === 'preview' ? 'Z Raporu' : format.toUpperCase()})`,
            title: `${pending.length} Muhasebe Fişi İşlendi`,
            detail: `${software} için anlaşılır Z Raporu ve ${pending.length} muhasebe fişi hazırlandı.`,
            targetTab: 'zreport',
          })
        ),
      }));
      showToast(
        format === 'xml'
          ? `${pending.length} fiş ${software} teknik XML dosyası olarak indirildi.`
          : `${software} için ${pending.length} fiş aktarıldı ve Z Raporu hazırlandı.`
      );
    } else if (format === 'xml') {
      showToast(`${entriesToExport.length} kayıt ${software} teknik XML dosyası olarak indirildi.`, 'info');
    } else {
      showToast(`${software} için güncel Z Raporu hazırlandı.`, 'info');
    }
  };

  const activeBranch: BranchId = state.activeBranch ?? 'kadikoy';

  const branchSnapshots = useMemo(() => {
    const ensured = ensureBranches(state);
    const liveCurrent: BranchSnapshot = {
      tables: state.tables,
      closedChecks: state.closedChecks,
      deliveries: state.deliveries,
      orders,
      accountingEntries: state.accountingEntries,
      nextKioskOrderNo: state.nextKioskOrderNo ?? (activeBranch === 'besiktas' ? 204 : 104),
      automationLog: state.automationLog ?? [],
    };
    return {
      kadikoy: activeBranch === 'kadikoy' ? liveCurrent : ensured.branches!.kadikoy,
      besiktas: activeBranch === 'besiktas' ? liveCurrent : ensured.branches!.besiktas,
    };
  }, [state, orders, activeBranch]);

  const branchLabel =
    activeBranch === 'besiktas'
      ? 'Şube 2 - Beşiktaş'
      : activeBranch === 'all'
      ? 'Tüm Şubeler (Kadıköy + Beşiktaş)'
      : 'Merkez Şube - Kadıköy';

  const viewTables = useMemo(
    () =>
      activeBranch === 'all'
        ? [...branchSnapshots.kadikoy.tables, ...branchSnapshots.besiktas.tables]
        : state.tables,
    [activeBranch, branchSnapshots, state.tables]
  );
  const viewClosedChecks = useMemo(
    () =>
      activeBranch === 'all'
        ? [...branchSnapshots.kadikoy.closedChecks, ...branchSnapshots.besiktas.closedChecks]
        : state.closedChecks,
    [activeBranch, branchSnapshots, state.closedChecks]
  );
  const viewDeliveries = useMemo(
    () =>
      activeBranch === 'all'
        ? [...branchSnapshots.kadikoy.deliveries, ...branchSnapshots.besiktas.deliveries]
        : state.deliveries,
    [activeBranch, branchSnapshots, state.deliveries]
  );
  const viewAccountingEntries = useMemo(
    () =>
      activeBranch === 'all'
        ? [...branchSnapshots.kadikoy.accountingEntries, ...branchSnapshots.besiktas.accountingEntries]
        : state.accountingEntries,
    [activeBranch, branchSnapshots, state.accountingEntries]
  );

  const kadikoySummary = useMemo(() => {
    const s = branchSnapshots.kadikoy;
    return {
      revenue: s.closedChecks.reduce((sum, c) => sum + c.total, 0),
      openTables: s.tables.filter((t) => t.status !== 'empty').length,
      totalTables: s.tables.length,
      deliveries: s.deliveries.filter((d) => d.stage !== 'Teslim Edildi').length,
      kdsActive: s.orders.filter((o) => o.status === 'preparing').length,
    };
  }, [branchSnapshots.kadikoy]);

  const besiktasSummary = useMemo(() => {
    const s = branchSnapshots.besiktas;
    return {
      revenue: s.closedChecks.reduce((sum, c) => sum + c.total, 0),
      openTables: s.tables.filter((t) => t.status !== 'empty').length,
      totalTables: s.tables.length,
      deliveries: s.deliveries.filter((d) => d.stage !== 'Teslim Edildi').length,
      kdsActive: s.orders.filter((o) => o.status === 'preparing').length,
    };
  }, [branchSnapshots.besiktas]);

  const totalWalletBalance = useMemo(
    () => state.openAccounts.reduce((s, o) => s + (o.walletBalance ?? 0), 0),
    [state.openAccounts]
  );

  const criticalIngredients = useMemo(
    () => state.ingredients.filter((i) => i.currentQty < i.minQty),
    [state.ingredients]
  );
  const activeKdsCount = useMemo(
    () => orders.filter((o) => o.status === 'preparing').length,
    [orders]
  );
  const activeDeliveryCount = useMemo(
    () => viewDeliveries.filter((d) => d.stage !== 'Teslim Edildi').length,
    [viewDeliveries]
  );
  const pendingAccountingCount = useMemo(
    () => viewAccountingEntries.filter((e) => e.status === 'Bekliyor').length,
    [viewAccountingEntries]
  );
  const unreadQrNotifCount = useMemo(
    () =>
      state.waiterNotifications.filter(
        (n) =>
          !n.acknowledged &&
          (n.type === 'qr_order' ||
            n.type === 'waiter_call' ||
            n.type === 'bill_request' ||
            n.type === 'qr_payment')
      ).length,
    [state.waiterNotifications]
  );
  const unreadWaiterReadyCount = useMemo(
    () =>
      state.waiterNotifications.filter(
        (n) =>
          !n.acknowledged &&
          (n.type === 'kds_ready' ||
            n.type === 'waiter_call' ||
            n.type === 'bill_request' ||
            n.type === 'qr_payment')
      ).length,
    [state.waiterNotifications]
  );

  const dailyRevenue = useMemo(
    () => viewClosedChecks.reduce((sum, c) => sum + c.total, 0),
    [viewClosedChecks]
  );

  const navItems: { id: ChefTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'tables', label: 'Masalar', icon: <LayoutGrid size={20} /> },
    { id: 'cashier', label: 'Kasa', icon: <CreditCard size={20} /> },
    { id: 'waiter', label: 'Garson Mobil', icon: <Smartphone size={20} />, badge: unreadWaiterReadyCount || undefined },
    { id: 'kds', label: 'Mutfak', icon: <ChefHat size={20} />, badge: activeKdsCount || undefined },
    { id: 'delivery', label: 'Paket Servis', icon: <Bike size={20} />, badge: activeDeliveryCount || undefined },
    { id: 'kiosk', label: 'Kiosk', icon: <Tablet size={20} /> },
    { id: 'qrmenu', label: 'QR Menü', icon: <QrCode size={20} />, badge: unreadQrNotifCount || undefined },
    { id: 'recipes', label: 'Stok', icon: <UtensilsCrossed size={20} />, badge: criticalIngredients.length || undefined },
    { id: 'zreport', label: 'Muhasebe', icon: <FileBarChart2 size={20} />, badge: pendingAccountingCount || undefined },
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-900 flex flex-col pt-10 overflow-x-clip">
      {/* ÜST SABİT DEMO KONTROL ÇUBUĞU */}
      <div
        role="region"
        aria-label="Demo kontrol çubuğu"
        className="no-print fixed top-0 inset-x-0 z-[45] h-10 bg-[#0F172A] text-white border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 text-xs shadow-sm"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shrink-0" />
          <span className="font-semibold truncate">
            Şu an ChefOS interaktif demo modundasınız
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Siteye Geri Dön</span>
          </button>
          {onStartNow && (
            <button
              type="button"
              onClick={onStartNow}
              className="hidden sm:inline-flex items-center px-3 h-7 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              Hemen Başla
            </button>
          )}
        </div>
      </div>

      {/* 1. TEK SATIR SADE ÜST BAR */}
      <header className="no-print sticky top-10 z-30 h-[68px] bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 shrink-0"
            aria-label="Menüyü aç"
          >
            <Menu size={20} />
          </button>
          <ChefOsLogo />
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Dropdown: Hızlı Demo Senaryosu Seç */}
          <div className="relative" ref={demoMenuRef}>
            <button
              type="button"
              onClick={() => setDemoMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Zap size={16} className="text-orange-500 shrink-0" />
              <span className="hidden sm:inline">Hızlı Demo Senaryosu Seç</span>
              <span className="sm:hidden">Senaryolar</span>
              <ChevronDown
                size={15}
                className={`text-slate-500 transition-transform ${demoMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {demoMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white shadow-2xl border border-slate-200 p-2 z-50 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    triggerScenarioBusyEvening();
                    setDemoMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-colors ${
                    state.activeScenario === 'busy_evening'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Flame size={15} className={state.activeScenario === 'busy_evening' ? 'text-white' : 'text-orange-500'} />
                  <span>Yoğun Akşam Servisi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerScenarioCriticalStock();
                    setDemoMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-colors ${
                    state.activeScenario === 'critical_stock'
                      ? 'bg-red-600 text-white'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle size={15} className={state.activeScenario === 'critical_stock' ? 'text-white' : 'text-red-500'} />
                  <span>Kritik Stok Alarmı</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerScenarioZReport();
                    setDemoMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-colors ${
                    state.activeScenario === 'z_report'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <FileBarChart2 size={15} className={state.activeScenario === 'z_report' ? 'text-white' : 'text-emerald-600'} />
                  <span>Gün Sonu Z Raporu</span>
                </button>

                <div className="my-1.5 border-t border-slate-100" />

                <div className="px-3 py-1.5 flex items-center gap-2">
                  <Building2 size={14} className="text-slate-400 shrink-0" />
                  <select
                    value={activeBranch}
                    onChange={(e) => {
                      handleSwitchBranch(e.target.value as BranchId);
                      setDemoMenuOpen(false);
                    }}
                    aria-label="Şube seçimi"
                    className="w-full bg-slate-100 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="kadikoy">Kadıköy Şube</option>
                    <option value="besiktas">Beşiktaş Şube</option>
                    <option value="all">Tüm Şubeler</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toggleOfflineMode();
                    setDemoMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-colors ${
                    state.isOffline
                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {state.isOffline ? <WifiOff size={15} /> : <Wifi size={15} className="text-emerald-600" />}
                  <span>
                    {state.isOffline
                      ? `İnterneti Aç (${state.offlineQueue.length})`
                      : 'Çevrimdışı Modu Dene'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleResetAll();
                    setDemoMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                >
                  <RefreshCcw size={14} />
                  <span>Verileri Sıfırla</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setGuideOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-11 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              guideOpen
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
            }`}
          >
            <span>🎯 Sunum Rehberi</span>
            {completedGuideSteps.length > 0 && (
              <span className="font-mono text-[11px] tabular-nums opacity-85">
                {completedGuideSteps.length}/5
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPricingModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 h-11 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">💼 Paketler &amp; Teklif</span>
            <span className="sm:hidden">💼 Teklif</span>
          </button>
        </div>
      </header>

      {/* Main App Shell */}
      <div className="app-shell-print-hide flex flex-1 min-h-0">
        {/* Left Sidebar: Clean, Icon-Focused, Spacious */}
        <aside
          className={`no-print fixed top-10 bottom-0 left-0 z-40 w-[236px] bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-[68px] px-5 border-b border-slate-100 flex items-center justify-between lg:hidden">
            <ChefOsLogo />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Menüyü kapat"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap min-h-[52px] ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <span className={active ? 'text-orange-400' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono text-xs font-extrabold tabular-nums ${
                        active ? 'text-orange-400' : 'text-orange-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="px-5 py-4 border-t border-slate-100 text-xs text-slate-500">
            <p className="font-bold text-slate-800 truncate">{branchLabel}</p>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
            aria-label="Kapat"
          />
        )}

        {/* Right Main Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Offline Status Banner */}
          {state.isOffline && (
            <div className="no-print mx-5 sm:mx-8 mt-5 px-5 py-3.5 rounded-2xl bg-red-600 text-white shadow-sm flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
              <div className="flex items-center gap-2.5">
                <WifiOff size={18} className="shrink-0" />
                <span>Çevrimdışı Mod · {state.offlineQueue.length} bekleyen işlem</span>
              </div>
              <button
                type="button"
                onClick={toggleOfflineMode}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs font-extrabold min-h-[40px]"
              >
                <RefreshCw size={14} /> Senkronize Et
              </button>
            </div>
          )}

          {/* Compact Critical Stock Banner */}
          {(state.criticalStockBannerVisible || criticalIngredients.length > 0) && (
            <div className="no-print mx-5 sm:mx-8 mt-5 px-5 py-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
              <div className="flex items-center gap-2.5">
                <AlertTriangle size={18} className="text-red-600 shrink-0" />
                <span>
                  Kritik Stok: {criticalIngredients.map((i) => i.name).join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('recipes')}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold min-h-[40px]"
              >
                Stok Aç
              </button>
            </div>
          )}

          {/* Multi-Branch Comparison Panel when "Tüm Şubeler" selected */}
          {activeBranch === 'all' && (
            <div className="no-print mx-5 sm:mx-8 mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => handleSwitchBranch('kadikoy')}
                className="text-left p-5 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow space-y-1.5"
              >
                <p className="text-xs font-bold text-slate-500">Kadıköy Şube</p>
                <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatTL(kadikoySummary.revenue, 0)}
                </p>
                <p className="text-xs text-slate-500 font-semibold">
                  {kadikoySummary.openTables} açık masa · {kadikoySummary.kdsActive} mutfak
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchBranch('besiktas')}
                className="text-left p-5 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow space-y-1.5"
              >
                <p className="text-xs font-bold text-slate-500">Beşiktaş Şube</p>
                <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatTL(besiktasSummary.revenue, 0)}
                </p>
                <p className="text-xs text-slate-500 font-semibold">
                  {besiktasSummary.openTables} açık masa · {besiktasSummary.kdsActive} mutfak
                </p>
              </button>

              <div className="p-5 rounded-2xl bg-[#0F172A] text-white shadow-sm space-y-1.5">
                <p className="text-xs font-bold text-orange-400">Tüm Şubeler Toplamı</p>
                <p className="font-mono text-2xl font-extrabold tabular-nums">
                  {formatTL(kadikoySummary.revenue + besiktasSummary.revenue, 0)}
                </p>
                <p className="text-xs text-slate-300 font-semibold">
                  {kadikoySummary.openTables + besiktasSummary.openTables} açık masa · Cüzdan {formatTL(totalWalletBalance, 0)}
                </p>
              </div>
            </div>
          )}

          {/* HER SAYFADA GÖRÜNÜR CANLI OPERASYON & SIRA TAKİP ÇUBUĞU */}
          <ChefLiveOperationsBar
            orders={orders}
            tables={viewTables}
            deliveries={viewDeliveries}
            automationLog={state.automationLog ?? []}
            pendingAccountingCount={pendingAccountingCount}
            activeTab={activeTab}
            onNavigateTab={(tab, tblId) => {
              if (tblId) {
                resolveTableBranchAndSelect(tblId);
                if (tab === 'qrmenu') setQrTestTableId(tblId);
              }
              setActiveTab(tab);
            }}
            onOpenTableDrawer={(tblId) => {
              resolveTableBranchAndSelect(tblId);
              setActiveTab('tables');
              setTableDrawerOpen(true);
            }}
            onMarkKdsReady={handleMarkKdsReady}
            onServeOrder={(orderId) => handleServeOrder(orderId)}
            onDismissWaiterCall={handleDismissWaiterCall}
          />

          <main className="flex-1 p-5 sm:p-8 max-w-[1600px] w-full mx-auto">
            {activeTab === 'tables' ? (
              <ChefTablesView
                tables={viewTables}
                menuItems={state.menuItems}
                reservations={state.reservations ?? []}
                selectedTableId={selectedTableId}
                drawerOpen={tableDrawerOpen}
                dailyRevenue={dailyRevenue}
                activeKdsCount={activeKdsCount}
                activeDeliveryCount={activeDeliveryCount}
                orders={orders}
                onServeOrder={(orderId) => handleServeOrder(orderId)}
                onOpenTable={(id) => {
                  resolveTableBranchAndSelect(id);
                  setTableDrawerOpen(true);
                }}
                onCloseDrawer={() => setTableDrawerOpen(false)}
                onAddItemToTable={handleAddItemToTable}
                onAdjustItemQty={handleAdjustItemQty}
                onToggleItemOption={handleToggleItemOption}
                onRemoveItem={handleRemoveItem}
                onSendToKds={handleSendToKds}
                onRequestBill={handleRequestBill}
                onMoveTable={handleMoveTable}
                onMergeTables={handleMergeTables}
                onAddTable={handleAddTable}
                onCreateReservation={handleCreateReservation}
                onSeatReservation={handleSeatReservation}
                onCancelReservation={handleCancelReservation}
                onGoToCashier={(tblId, splitCount) => {
                  resolveTableBranchAndSelect(tblId);
                  setTableDrawerOpen(false);
                  setCashierSplitHint(splitCount ?? null);
                  setActiveTab('cashier');
                }}
                openAccounts={state.openAccounts}
                onQrPayTable={handleQrPayTable}
                onDismissWaiterCall={handleDismissWaiterCall}
              />
            ) : (
              <div className="bg-[#0F172A] text-slate-100 rounded-3xl p-5 sm:p-7 shadow-md">
                {activeTab === 'cashier' && (
                  <ChefCashierView
                    tables={viewTables}
                    closedChecks={viewClosedChecks}
                    openAccounts={state.openAccounts}
                    supplierAccounts={state.supplierAccounts ?? []}
                    supplierLedger={state.supplierLedger ?? []}
                    selectedTableId={selectedTableId}
                    branchLabel={branchLabel}
                    initialSplitHint={cashierSplitHint}
                    onSelectTable={(id) => {
                      resolveTableBranchAndSelect(id);
                      setCashierSplitHint(null);
                    }}
                    onSetItemComplimentary={handleSetItemComplimentary}
                    onCloseTableCheck={handleCloseTableCheck}
                    onCollectOpenAccount={handleCollectOpenAccount}
                    onPaySupplierDebt={handlePaySupplierDebt}
                    onTopUpWallet={handleTopUpWallet}
                    onCreateWalletCustomer={handleCreateWalletCustomer}
                    onIssueEDocumentForTable={handleIssueEDocumentForTable}
                    onDismissWaiterCall={handleDismissWaiterCall}
                    isOffline={state.isOffline}
                  />
                )}

                {activeTab === 'delivery' && (
                  <ChefDeliveryView
                    deliveries={viewDeliveries}
                    callerDirectory={state.callerDirectory}
                    menuItems={state.menuItems}
                    commissionRates={state.commissionRates}
                    onUpdateCommissionRate={handleUpdateCommissionRate}
                    onAssignCourier={handleAssignCourier}
                    onAdvanceDeliveryStage={handleAdvanceDeliveryStage}
                    onCreateDelivery={handleCreateDelivery}
                  />
                )}

                {activeTab === 'kds' && (
                  <ChefKdsView
                    orders={orders}
                    waiterNotifications={state.waiterNotifications}
                    onToggleItemDone={handleToggleKdsItem}
                    onMarkOrderReady={handleMarkKdsReady}
                    onServeOrder={(orderId) => handleServeOrder(orderId)}
                  />
                )}

                {activeTab === 'waiter' && (
                  <ChefWaiterTerminalView
                    tables={viewTables}
                    menuItems={state.menuItems}
                    orders={orders}
                    waiterNotifications={state.waiterNotifications}
                    selectedTableId={selectedTableId}
                    branchLabel={branchLabel}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled((prev) => !prev)}
                    onSelectTable={resolveTableBranchAndSelect}
                    onSubmitWaiterOrder={handleSubmitWaiterOrder}
                    onToggleKdsItem={handleToggleKdsItem}
                    onMarkKdsReady={handleMarkKdsReady}
                    onServeOrder={handleServeOrder}
                    onAcknowledgeNotification={handleAcknowledgeNotification}
                    onDismissWaiterCall={handleDismissWaiterCall}
                    onRequestBill={handleRequestBill}
                    onNavigateTab={(tab, tblId) => {
                      if (tblId) resolveTableBranchAndSelect(tblId);
                      setActiveTab(tab);
                    }}
                  />
                )}

                {activeTab === 'kiosk' && (
                  <ChefKioskView
                    branchLabel={branchLabel}
                    menuItems={state.menuItems}
                    nextOrderNo={state.nextKioskOrderNo ?? (activeBranch === 'besiktas' ? 204 : 104)}
                    onCompleteKioskOrder={handleCompleteKioskOrder}
                  />
                )}

                {activeTab === 'recipes' && (
                  <ChefRecipesView
                    menuItems={state.menuItems}
                    ingredients={state.ingredients}
                    supplierDrafts={state.supplierDrafts}
                    supplierAccounts={state.supplierAccounts ?? []}
                    supplierLedger={state.supplierLedger ?? []}
                    wasteLogs={state.wasteLogs ?? []}
                    onUpdateRecipeQty={handleUpdateRecipeQty}
                    onAddRecipeIngredient={handleAddRecipeIngredient}
                    onRemoveRecipeIngredient={handleRemoveRecipeIngredient}
                    onRestockIngredient={handleRestockIngredient}
                    onStockPurchase={handleStockPurchase}
                    onCreateSupplierDraft={handleCreateSupplierDraft}
                    onAdvanceDraftStatus={handleAdvanceDraftStatus}
                    onUpdateMenuItemPrice={handleUpdateMenuItemPrice}
                    onToggleMenuItemSoldOut={handleToggleMenuItemSoldOut}
                    onAddMenuItem={handleAddMenuItem}
                    onDeleteMenuItem={handleDeleteMenuItem}
                    onLogWaste={handleLogWaste}
                  />
                )}

                {activeTab === 'qrmenu' && (
                  <ChefQrMenuView
                    tables={viewTables}
                    menuItems={state.menuItems}
                    orders={orders}
                    openAccounts={state.openAccounts}
                    waiterNotifications={state.waiterNotifications}
                    selectedTableId={qrTestTableId}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled((prev) => !prev)}
                    onSelectTable={(id) => {
                      resolveTableBranchAndSelect(id);
                      setQrTestTableId(id);
                    }}
                    onSubmitQrOrder={handleSubmitQrOrder}
                    onQrCallWaiter={handleQrCallWaiter}
                    onQrRequestBill={handleQrRequestBill}
                    onQrPayTable={handleQrPayTable}
                    onServeOrder={(orderId) => handleServeOrder(orderId)}
                    onAcknowledgeNotification={handleAcknowledgeNotification}
                    onDismissWaiterCall={handleDismissWaiterCall}
                    onNavigateTab={(tab, tblId) => {
                      if (tblId) resolveTableBranchAndSelect(tblId);
                      setActiveTab(tab);
                    }}
                  />
                )}

                {activeTab === 'zreport' && (
                  <ChefZReportView
                    closedChecks={viewClosedChecks}
                    accountingEntries={viewAccountingEntries}
                    cancellationLogs={state.cancellationLogs ?? []}
                    wasteLogs={state.wasteLogs ?? []}
                    supplierAccounts={state.supplierAccounts ?? []}
                    branchLabel={branchLabel}
                    onExportAccounting={handleExportAccounting}
                  />
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Collapsible Live Sales Demo Guide Drawer */}
      <ChefDemoGuideDrawer
        isOpen={guideOpen}
        completedSteps={completedGuideSteps}
        activeStepId={activeGuideStep}
        onClose={() => setGuideOpen(false)}
        onRunStep={handleRunGuideStep}
        onResetGuide={handleResetGuide}
      />

      {/* Full-Screen Pricing & Quick Quote Modal */}
      <ChefPricingQuoteModal
        isOpen={pricingModalOpen}
        onClose={() => setPricingModalOpen(false)}
        onNotify={showToast}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`no-print fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-2xl flex items-start gap-2.5 text-xs font-semibold ${
            toast.tone === 'warn'
              ? 'bg-red-950 border-red-500/70 text-red-100'
              : toast.tone === 'info'
              ? 'bg-slate-900 border-orange-500/60 text-orange-100'
              : 'bg-slate-900 border-emerald-500/60 text-emerald-100'
          }`}
        >
          <CheckCircle2
            size={16}
            className={`shrink-0 mt-0.5 ${
              toast.tone === 'warn'
                ? 'text-red-400'
                : toast.tone === 'info'
                ? 'text-orange-400'
                : 'text-emerald-400'
            }`}
          />
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100 ml-1">
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

export default ChefOsPanelApp;
