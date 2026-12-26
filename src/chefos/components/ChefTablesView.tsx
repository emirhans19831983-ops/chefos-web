/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeftRight,
  Banknote,
  BellRing,
  Bike,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  GitMerge,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getOptionGroupTitle, MANAGER_PINS } from '../data/chefosData';
import {
  AdisyonItem,
  KitchenOrder,
  MenuCategory,
  MenuItem,
  OpenAccountDebt,
  RestaurantTable,
  TableReservation,
  ZoneType,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';
import { ChefModifierModal } from './ChefModifierModal';

interface ChefTablesViewProps {
  tables: RestaurantTable[];
  menuItems: MenuItem[];
  reservations: TableReservation[];
  selectedTableId: string;
  drawerOpen: boolean;
  dailyRevenue: number;
  activeKdsCount: number;
  activeDeliveryCount: number;
  onOpenTable: (id: string) => void;
  onCloseDrawer: () => void;
  onAddItemToTable: (
    tableId: string,
    menuItem: MenuItem,
    options: string[],
    customUnitPrice?: number,
    qty?: number
  ) => void;
  onAdjustItemQty: (tableId: string, itemId: string, delta: number) => void;
  onToggleItemOption: (tableId: string, itemId: string, option: string) => void;
  onRemoveItem: (
    tableId: string,
    itemId: string,
    cancelMeta?: { reason: string; approvedBy: string; restoreStock: boolean }
  ) => void;
  onSendToKds: (tableId: string) => void;
  onRequestBill: (tableId: string) => void;
  onMoveTable: (fromId: string, toEmptyId: string) => void;
  onMergeTables: (targetId: string, sourceId: string) => void;
  onAddTable: (payload: { name: string; zone: ZoneType; seats: number }) => void;
  onCreateReservation: (payload: {
    tableId: string;
    customerName: string;
    phone: string;
    dateTime: string;
    guestCount: number;
    note?: string;
  }) => void;
  onSeatReservation: (reservationId: string) => void;
  onCancelReservation: (reservationId: string) => void;
  onGoToCashier: (tableId: string, splitCount?: number) => void;
  openAccounts?: OpenAccountDebt[];
  onQrPayTable?: (
    tableId: string,
    payload: {
      method: 'card' | 'qr_wallet' | 'prepaid_wallet';
      tipAmount: number;
      walletCustomerId?: string;
    }
  ) => { checkNo: string; total: number } | null;
  onDismissWaiterCall?: (tableId: string) => void;
  orders?: KitchenOrder[];
  onServeOrder?: (orderId: string) => void;
}

const ZONES: ('Tümü' | ZoneType)[] = ['Tümü', 'Salon', 'Bahçe', 'Teras'];
const CATEGORIES: MenuCategory[] = [
  'Başlangıçlar',
  'Ana Yemekler',
  'Kebaplar',
  'İçecekler',
  'Tatlılar',
];

function getTableTotal(table: RestaurantTable): number {
  return table.items.reduce(
    (sum, item) => (item.complimentaryReason ? sum : sum + item.qty * item.unitPrice),
    0
  );
}

function getCardTone(status: RestaurantTable['status'], isSelected: boolean): string {
  const ring = isSelected ? 'ring-2 ring-orange-500 ring-offset-2 ring-offset-[#F1F5F9]' : '';
  switch (status) {
    case 'empty':
      return `bg-white text-slate-900 shadow-sm hover:shadow-md ${ring}`;
    case 'occupied':
      return `bg-[#0F172A] text-white shadow-md hover:bg-slate-800 ${ring}`;
    case 'bill_requested':
      return `bg-orange-600 text-white shadow-md hover:bg-orange-500 ${ring}`;
    case 'delayed':
      return `bg-red-600 text-white shadow-md hover:bg-red-500 ${ring}`;
    case 'reserved':
      return `bg-indigo-600 text-white shadow-md hover:bg-indigo-500 ${ring}`;
  }
}

function getStatusLabel(status: RestaurantTable['status']): string {
  switch (status) {
    case 'empty':
      return 'Boş';
    case 'occupied':
      return 'Dolu';
    case 'bill_requested':
      return 'Hesap';
    case 'delayed':
      return 'Gecikmiş';
    case 'reserved':
      return 'Rezerve';
  }
}

export const ChefTablesView: React.FC<ChefTablesViewProps> = ({
  tables,
  menuItems,
  reservations,
  selectedTableId,
  drawerOpen,
  dailyRevenue,
  activeKdsCount,
  activeDeliveryCount,
  onOpenTable,
  onCloseDrawer,
  onAddItemToTable,
  onAdjustItemQty,
  onToggleItemOption,
  onRemoveItem,
  onSendToKds,
  onRequestBill,
  onMoveTable,
  onMergeTables,
  onAddTable,
  onCreateReservation,
  onSeatReservation,
  onCancelReservation,
  onGoToCashier,
  openAccounts = [],
  onQrPayTable,
  onDismissWaiterCall,
  orders = [],
  onServeOrder,
}) => {
  const [zone, setZone] = useState<'Tümü' | ZoneType>('Tümü');
  const [category, setCategory] = useState<MenuCategory>('Kebaplar');
  const [editingOptionsLineId, setEditingOptionsLineId] = useState<string | null>(null);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitPeople, setSplitPeople] = useState(2);
  const [modifierTarget, setModifierTarget] = useState<MenuItem | null>(null);
  const [lastUpsellSourceId, setLastUpsellSourceId] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // New modals: Reservations, Add Table, Cancellation approval, Thermal Print
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [resTableId, setResTableId] = useState(tables[0]?.id ?? '');
  const [resName, setResName] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resDateTime, setResDateTime] = useState('20:30');
  const [resGuests, setResGuests] = useState(4);
  const [resNote, setResNote] = useState('');

  const [showAddTableModal, setShowAddTableModal] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [newTableZone, setNewTableZone] = useState<ZoneType>('Salon');
  const [newTableSeats, setNewTableSeats] = useState(4);

  const [cancelTarget, setCancelTarget] = useState<AdisyonItem | null>(null);
  const [cancelReason, setCancelReason] = useState('Müşteri Vazgeçti');
  const [cancelPin, setCancelPin] = useState('');
  const [cancelRestoreStock, setCancelRestoreStock] = useState(false);
  const [cancelPinError, setCancelPinError] = useState('');

  const [showPrintAdisyon, setShowPrintAdisyon] = useState(false);

  // QR Kod ile Masada Ödeme modal state
  const [showQrPayModal, setShowQrPayModal] = useState(false);
  const [qrTipPercent, setQrTipPercent] = useState<0 | 5 | 10 | 15>(10);
  const [qrPayMethod, setQrPayMethod] = useState<'card' | 'qr_wallet' | 'prepaid_wallet'>('qr_wallet');
  const [qrWalletId, setQrWalletId] = useState<string>(openAccounts[0]?.id ?? '');
  const [qrPayError, setQrPayError] = useState('');
  const [qrPayReceipt, setQrPayReceipt] = useState<{
    checkNo: string;
    total: number;
    tableName: string;
  } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !modifierTarget &&
        !showMoveModal &&
        !showMergeModal &&
        !showSplitModal &&
        !cancelTarget &&
        !showPrintAdisyon &&
        !showQrPayModal
      ) {
        onCloseDrawer();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, modifierTarget, showMoveModal, showMergeModal, showSplitModal, cancelTarget, showPrintAdisyon, showQrPayModal, onCloseDrawer]);

  const visibleTables = useMemo(
    () => (zone === 'Tümü' ? tables : tables.filter((t) => t.zone === zone)),
    [tables, zone]
  );

  const activeTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? tables[0] ?? null,
    [tables, selectedTableId]
  );

  const activeTotal = activeTable ? getTableTotal(activeTable) : 0;
  const unsentCount = activeTable
    ? activeTable.items.filter((i) => !i.sentToKds).length
    : 0;

  const categoryMenu = useMemo(
    () => menuItems.filter((m) => m.category === category),
    [menuItems, category]
  );

  const upsellSuggestions = useMemo(() => {
    let sourceItem: MenuItem | undefined;
    if (lastUpsellSourceId) {
      sourceItem = menuItems.find((m) => m.id === lastUpsellSourceId);
    }
    if (!sourceItem && activeTable) {
      for (let i = activeTable.items.length - 1; i >= 0; i--) {
        const found = menuItems.find(
          (m) => m.id === activeTable.items[i].menuItemId && m.upsellIds && m.upsellIds.length > 0
        );
        if (found) {
          sourceItem = found;
          break;
        }
      }
    }
    if (!sourceItem || !sourceItem.upsellIds?.length) return [];
    return sourceItem.upsellIds
      .map((id) => menuItems.find((m) => m.id === id))
      .filter((m): m is MenuItem => Boolean(m && !m.soldOut));
  }, [lastUpsellSourceId, menuItems, activeTable]);

  const handleQuickMenuClick = (item: MenuItem) => {
    if (!activeTable || item.soldOut) return;
    if (item.upsellIds && item.upsellIds.length > 0) {
      setLastUpsellSourceId(item.id);
    }
    if (item.modifierGroups && item.modifierGroups.length > 0) {
      setModifierTarget(item);
      return;
    }
    onAddItemToTable(activeTable.id, item, []);
  };

  const emptyTables = useMemo(
    () => tables.filter((t) => t.status === 'empty' && t.id !== activeTable?.id),
    [tables, activeTable?.id]
  );
  const otherOccupiedTables = useMemo(
    () => tables.filter((t) => t.status !== 'empty' && t.id !== activeTable?.id),
    [tables, activeTable?.id]
  );

  const statusCounts = useMemo(
    () => ({
      empty: tables.filter((t) => t.status === 'empty').length,
      occupied: tables.filter((t) => t.status === 'occupied').length,
      bill_requested: tables.filter((t) => t.status === 'bill_requested').length,
      delayed: tables.filter((t) => t.status === 'delayed').length,
      reserved: tables.filter((t) => t.status === 'reserved').length,
    }),
    [tables]
  );

  const pendingReservations = useMemo(
    () => reservations.filter((r) => r.status === 'Bekliyor'),
    [reservations]
  );

  const openTablesCount = tables.filter(
    (t) => t.status !== 'empty' && t.status !== 'reserved'
  ).length;

  const activeTableOrders = useMemo(
    () => (activeTable ? orders.filter((o) => o.tableId === activeTable.id) : []),
    [orders, activeTable]
  );
  const activeReadyOrder = activeTableOrders.find((o) => o.status === 'ready');
  const activePreparingOrder = activeTableOrders.find((o) => o.status === 'preparing');
  const activeServedOrder = activeTableOrders.find((o) => o.status === 'served');

  return (
    <div className="space-y-7">
      {/* 4 FERAH KPI KARTI: Büyük İkon + En Fazla 2 Kelime Başlık + Büyük Rakam */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Banknote size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-500">Günlük Ciro</p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5 truncate">
              {formatTL(dailyRevenue, 0)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center shrink-0">
            <LayoutGrid size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-500">Açık Masa</p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {openTablesCount}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <ChefHat size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-500">Mutfakta Bekleyen</p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {activeKdsCount}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Bike size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-500">Aktif Paket</p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {activeDeliveryCount}
            </p>
          </div>
        </div>
      </div>

      {/* BÖLGE FİLTRESİ VE SADE DURUM ÖZETİ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap p-1.5 bg-white rounded-2xl shadow-sm gap-1">
          {ZONES.map((z) => {
            const active = zone === z;
            return (
              <button
                key={z}
                type="button"
                onClick={() => setZone(z)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap min-h-[46px] ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {z}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-slate-500">
            <span className="text-emerald-700">Boş {statusCounts.empty}</span>
            <span className="text-slate-900">Dolu {statusCounts.occupied}</span>
            <span className="text-orange-600">Hesap {statusCounts.bill_requested}</span>
            {statusCounts.reserved > 0 && (
              <span className="text-indigo-600">Rezerve {statusCounts.reserved}</span>
            )}
            {statusCounts.delayed > 0 && (
              <span className="text-red-600">Gecikmiş {statusCounts.delayed}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const firstEmpty = tables.find((t) => t.status === 'empty') ?? tables[0];
              if (firstEmpty) setResTableId(firstEmpty.id);
              setShowReservationModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 shadow-sm text-xs font-extrabold min-h-[42px]"
          >
            <CalendarClock size={15} />
            Rezervasyon{pendingReservations.length > 0 ? ` (${pendingReservations.length})` : ''}
          </button>

          <button
            type="button"
            onClick={() => setShowAddTableModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 shadow-sm text-xs font-extrabold min-h-[42px]"
          >
            <Plus size={15} /> Masa
          </button>
        </div>
      </div>

      {/* GENİŞ, FERAH MASA KUTULARI (Sadece Masa Adı + Tutar + Süre) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
        {visibleTables.map((table) => {
          const total = getTableTotal(table);
          const isSelected = drawerOpen && activeTable?.id === table.id;
          const elapsedMin = table.openedAt
            ? Math.max(0, Math.floor((nowTs - table.openedAt) / 60000))
            : 0;
          const visualStatus = table.waiterCallActive ? 'bill_requested' : table.status;
          const isEmpty = table.status === 'empty' && !table.waiterCallActive;
          const isReserved = table.status === 'reserved' && !table.waiterCallActive;
          const tableOrders = orders.filter((o) => o.tableId === table.id);
          const readyOrd = tableOrders.find((o) => o.status === 'ready');
          const prepOrd = tableOrders.find((o) => o.status === 'preparing');
          const servedOrd = tableOrders.find((o) => o.status === 'served');
          const orderStageText = readyOrd
            ? 'Servise Hazır'
            : prepOrd
            ? 'Mutfakta'
            : servedOrd
            ? 'Servis Edildi'
            : table.waiterCallActive
            ? 'Çağrı'
            : getStatusLabel(table.status);

          return (
            <button
              key={table.id}
              type="button"
              onClick={() => {
                onOpenTable(table.id);
                setEditingOptionsLineId(null);
              }}
              className={`p-5 rounded-3xl text-left transition-all min-h-[148px] flex flex-col justify-between active:scale-[0.98] ${getCardTone(
                visualStatus,
                isSelected
              )}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-lg font-extrabold leading-tight tracking-tight">
                  {table.name}
                </span>
                {table.waiterCallActive && (
                  <BellRing size={18} className="text-white shrink-0" />
                )}
              </div>

              {isEmpty ? (
                <div className="flex items-center justify-between pt-4">
                  <span className="text-base font-extrabold text-emerald-600">Boş</span>
                  <span className="text-xs font-bold text-slate-400">{table.seats} Kişi</span>
                </div>
              ) : isReserved ? (
                <div className="space-y-1 pt-3">
                  <p className="text-base font-extrabold">Rezerve</p>
                  <p className="text-xs font-semibold opacity-90 truncate">
                    {table.customerNote || 'Misafir bekleniyor'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 pt-3">
                  <p className="font-mono text-2xl font-extrabold tabular-nums tracking-tight">
                    {formatTL(total, 0)}
                  </p>
                  <div className="flex items-center justify-between text-xs font-bold opacity-90 gap-2">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                      <Clock size={13} />
                      {elapsedMin} dk
                    </span>
                    <span
                      className={`truncate ${
                        readyOrd
                          ? 'text-emerald-300 font-extrabold'
                          : prepOrd
                          ? 'text-orange-300'
                          : ''
                      }`}
                    >
                      {orderStageText}
                    </span>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* YAN ÇEKMECE: Sadece bir masaya tıklandığında açılır */}
      {drawerOpen && activeTable && (
        <div className="fixed inset-0 z-40 flex justify-end">
          {/* Backdrop */}
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Adisyon çekmecesini kapat"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />

          {/* Slide-over Order Panel */}
          <aside className="animate-drawer-in relative z-10 w-full max-w-[480px] h-full bg-[#0F172A] text-slate-100 shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="p-5 bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-xl font-extrabold text-white truncate">
                  {activeTable.name}
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-0.5">
                  {activeTable.zone} · {getStatusLabel(activeTable.status)} · {activeTable.waiter}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-2xl font-extrabold text-orange-400 tabular-nums">
                  {formatTL(activeTotal, 0)}
                </span>
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200"
                  aria-label="Kapat"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {activeTable.waiterCallActive && onDismissWaiterCall && (
              <div className="px-5 py-3 bg-orange-600 flex items-center justify-between gap-2 text-xs font-bold text-white shrink-0">
                <span className="flex items-center gap-2 truncate">
                  <BellRing size={15} className="shrink-0" />
                  {activeTable.waiterCallReason || 'Garson Çağrısı'}
                </span>
                <button
                  type="button"
                  onClick={() => onDismissWaiterCall(activeTable.id)}
                  className="px-3 py-1.5 rounded-lg bg-white text-orange-700 font-extrabold shrink-0"
                >
                  Tamam
                </button>
              </div>
            )}

            {(activeTable.items.length > 0 || activeTableOrders.length > 0) && (
              <div className="px-5 py-3 bg-slate-900 border-b border-slate-800 space-y-2 shrink-0">
                <div className="grid grid-cols-5 gap-1 text-[10px] font-extrabold text-center">
                  {[
                    { label: 'Sipariş', done: activeTable.items.length > 0 || activeTableOrders.length > 0 },
                    { label: 'Mutfak', done: unsentCount === 0 || Boolean(activePreparingOrder || activeReadyOrder || activeServedOrder) },
                    { label: 'Hazır', done: Boolean(activeReadyOrder || activeServedOrder) },
                    { label: 'Servis', done: Boolean(activeServedOrder) },
                    { label: 'Ödeme', done: activeTable.status === 'bill_requested' },
                  ].map((step) => (
                    <div key={step.label} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          step.done ? 'bg-emerald-500' : 'bg-slate-800'
                        }`}
                      />
                      <span className={step.done ? 'text-emerald-300' : 'text-slate-500'}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
                {activeReadyOrder && onServeOrder && (
                  <button
                    type="button"
                    onClick={() => onServeOrder(activeReadyOrder.id)}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 size={14} /> Mutfaktan Teslim Al &amp; Servis Et ({activeReadyOrder.ticketNo})
                  </button>
                )}
              </div>
            )}

            {/* Utility Actions */}
            <div className="px-5 py-3 bg-slate-900/50 flex gap-2 shrink-0">
              <button
                type="button"
                disabled={activeTable.status === 'empty' || emptyTables.length === 0}
                onClick={() => setShowMoveModal(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-slate-100 min-h-[42px]"
              >
                <ArrowLeftRight size={14} /> Taşı
              </button>
              <button
                type="button"
                disabled={activeTable.status === 'empty' || otherOccupiedTables.length === 0}
                onClick={() => setShowMergeModal(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-slate-100 min-h-[42px]"
              >
                <GitMerge size={14} /> Birleştir
              </button>
              <button
                type="button"
                disabled={activeTotal <= 0}
                onClick={() => {
                  setSplitPeople(Math.max(2, activeTable.guestCount || 2));
                  setShowSplitModal(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-slate-100 min-h-[42px]"
              >
                <Users size={14} /> Böl
              </button>
              <button
                type="button"
                disabled={activeTable.items.length === 0}
                onClick={() => setShowPrintAdisyon(true)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-slate-100 min-h-[42px]"
                title="Adisyon yazdır"
              >
                <Printer size={14} />
              </button>
            </div>

            {/* Scrollable Body: Menu + Upsell + Adisyon Lines */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 min-h-0">
              {/* Quick Menu Picker */}
              <div className="space-y-3">
                <div className="flex overflow-x-auto gap-1.5 pb-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors min-h-[42px] ${
                        category === cat
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {categoryMenu.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={Boolean(item.soldOut)}
                      onClick={() => handleQuickMenuClick(item)}
                      className={`p-3 rounded-2xl text-left transition-colors min-h-[66px] flex flex-col justify-between ${
                        item.soldOut
                          ? 'bg-slate-900/50 opacity-50 cursor-not-allowed'
                          : 'bg-slate-800/90 hover:bg-slate-700 active:scale-[0.98]'
                      }`}
                    >
                      <span
                        className={`text-xs font-bold leading-snug line-clamp-2 ${
                          item.soldOut ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {item.name}
                      </span>
                      <span
                        className={`font-mono text-xs font-extrabold tabular-nums mt-1 ${
                          item.soldOut ? 'text-red-400' : 'text-orange-400'
                        }`}
                      >
                        {item.soldOut ? 'Tükendi' : formatTL(item.price, 0)}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Akıllı Öneri (Upsell) */}
                {upsellSuggestions.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <p className="text-xs font-extrabold text-orange-300">Yanında İyi Gider</p>
                    <div className="flex flex-wrap gap-1.5">
                      {upsellSuggestions.map((up) => (
                        <button
                          key={up.id}
                          type="button"
                          onClick={() => onAddItemToTable(activeTable.id, up, [])}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-orange-500 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                        >
                          <span>{up.name}</span>
                          <span className="font-mono text-orange-300 tabular-nums">
                            +{formatTL(up.price, 0)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Adisyon Lines */}
              <div className="pt-3 border-t border-slate-800 space-y-1">
                <p className="text-xs font-bold text-slate-400 pb-1">
                  Adisyon ({activeTable.items.reduce((s, i) => s + i.qty, 0)} adet)
                </p>

                {activeTable.items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Sipariş eklemek için ürün seçin.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {activeTable.items.map((line) => {
                      const menuDef = menuItems.find((m) => m.id === line.menuItemId);
                      const optList = menuDef?.availableOptions ?? [];
                      const isEditing = editingOptionsLineId === line.id;
                      return (
                        <div key={line.id} className="py-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-bold leading-snug ${
                                  line.complimentaryReason ? 'line-through text-slate-500' : 'text-white'
                                }`}
                              >
                                {line.name}
                              </p>
                              {line.options.length > 0 && (
                                <p className="text-[11px] font-semibold text-orange-300 mt-0.5">
                                  {line.options.join(' · ')}
                                </p>
                              )}
                              {line.complimentaryReason && (
                                <p className="text-[11px] font-semibold text-purple-300 mt-0.5">
                                  İkram · {line.complimentaryReason}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onAdjustItemQty(activeTable.id, line.id, -1)}
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                                aria-label="Azalt"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-5 text-center text-xs font-mono font-bold text-white tabular-nums">
                                {line.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onAdjustItemQty(activeTable.id, line.id, 1)}
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                                aria-label="Artır"
                              >
                                <Plus size={14} />
                              </button>
                              <span className="w-14 text-right text-xs font-mono font-bold text-white tabular-nums">
                                {line.complimentaryReason ? '0 ₺' : formatTL(line.qty * line.unitPrice, 0)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (line.sentToKds) {
                                    setCancelTarget(line);
                                    setCancelReason('Müşteri Vazgeçti');
                                    setCancelPin('');
                                    setCancelPinError('');
                                    setCancelRestoreStock(false);
                                  } else {
                                    onRemoveItem(activeTable.id, line.id);
                                  }
                                }}
                                className="p-1.5 text-slate-500 hover:text-red-400"
                                aria-label="Sil"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          {optList.length > 0 && (
                            <div>
                              <button
                                type="button"
                                onClick={() => setEditingOptionsLineId(isEditing ? null : line.id)}
                                className="text-[11px] font-bold text-orange-400 hover:text-orange-300"
                              >
                                {isEditing
                                  ? 'Tercihleri Gizle'
                                  : `${getOptionGroupTitle(menuDef)} Düzenle`}
                              </button>
                              {isEditing && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                  {optList.map((opt) => {
                                    const active = line.options.includes(opt);
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        onClick={() => onToggleItemOption(activeTable.id, line.id, opt)}
                                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors min-h-[34px] ${
                                          active
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Touch CTAs */}
            <div className="p-5 bg-slate-950/70 space-y-2.5 shrink-0">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={unsentCount === 0}
                  onClick={() => onSendToKds(activeTable.id)}
                  className="py-3.5 px-3 rounded-2xl bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 min-h-[50px]"
                >
                  <ChefHat size={16} />
                  Mutfağa Gönder {unsentCount > 0 ? `(${unsentCount})` : ''}
                </button>
                <button
                  type="button"
                  disabled={activeTable.items.length === 0}
                  onClick={() => onRequestBill(activeTable.id)}
                  className="py-3.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-orange-300 text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 min-h-[50px]"
                >
                  <Receipt size={16} /> Hesap İste
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {onQrPayTable && (
                  <button
                    type="button"
                    disabled={activeTable.items.length === 0}
                    onClick={() => {
                      setQrPayError('');
                      setQrPayReceipt(null);
                      setQrWalletId(openAccounts[0]?.id ?? '');
                      setShowQrPayModal(true);
                    }}
                    className="py-3.5 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs sm:text-sm font-extrabold transition-colors flex items-center justify-center gap-1.5 min-h-[54px]"
                  >
                    <QrCode size={18} /> Masada QR Öde
                  </button>
                )}
                <button
                  type="button"
                  disabled={activeTable.items.length === 0}
                  onClick={() => onGoToCashier(activeTable.id)}
                  className={`${
                    onQrPayTable ? '' : 'col-span-2'
                  } py-3.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs sm:text-sm font-extrabold transition-colors flex items-center justify-center gap-1.5 min-h-[54px]`}
                >
                  <CreditCard size={18} /> Kasada Öde · {formatTL(activeTotal, 0)}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* MASA TAŞI MODAL */}
      {showMoveModal && activeTable && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Masa Taşı · {activeTable.name}</h3>
              <button type="button" onClick={() => setShowMoveModal(false)} className="text-slate-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {emptyTables.map((et) => (
                <button
                  key={et.id}
                  type="button"
                  onClick={() => {
                    onMoveTable(activeTable.id, et.id);
                    setShowMoveModal(false);
                  }}
                  className="p-3.5 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-100 text-xs font-extrabold min-h-[56px]"
                >
                  {et.name}
                  <span className="block text-[10px] opacity-75 font-semibold mt-0.5">{et.zone}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MASA BİRLEŞTİR MODAL */}
      {showMergeModal && activeTable && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Birleştir → {activeTable.name}</h3>
              <button type="button" onClick={() => setShowMergeModal(false)} className="text-slate-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
              {otherOccupiedTables.map((ot) => (
                <button
                  key={ot.id}
                  type="button"
                  onClick={() => {
                    onMergeTables(activeTable.id, ot.id);
                    setShowMergeModal(false);
                  }}
                  className="p-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-left text-xs font-extrabold text-white min-h-[60px]"
                >
                  {ot.name}
                  <span className="block font-mono text-orange-400 mt-1 tabular-nums">
                    {formatTL(getTableTotal(ot), 0)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ALMAN USULÜ BÖL MODAL */}
      {showSplitModal && activeTable && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl w-full max-w-sm p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Hesabı Böl</h3>
              <button type="button" onClick={() => setShowSplitModal(false)} className="text-slate-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>
            <div className="flex items-center justify-between bg-slate-950 p-3.5 rounded-2xl">
              <span className="text-xs font-bold text-slate-300">Kişi Sayısı</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSplitPeople((p) => Math.max(2, p - 1))}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                >
                  <Minus size={15} />
                </button>
                <span className="text-xl font-mono font-extrabold text-white w-7 text-center tabular-nums">
                  {splitPeople}
                </span>
                <button
                  type="button"
                  onClick={() => setSplitPeople((p) => Math.min(20, p + 1))}
                  className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-orange-500/15 text-center space-y-1">
              <p className="text-xs text-orange-200 font-semibold">
                {formatTL(activeTotal, 0)} / {splitPeople} kişi
              </p>
              <p className="text-3xl font-extrabold font-mono text-orange-400 tabular-nums">
                {formatTL(activeTotal / splitPeople)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowSplitModal(false);
                onGoToCashier(activeTable.id, splitPeople);
              }}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold min-h-[50px]"
            >
              Kasada Tahsil Et
            </button>
          </div>
        </div>
      )}

      {/* MODIFIER / EKSTRA ÖZELLİK MODAL */}
      {modifierTarget && activeTable && (
        <ChefModifierModal
          item={modifierTarget}
          onCancel={() => setModifierTarget(null)}
          onConfirm={({ item, qty, selectedOptions, finalUnitPrice }) => {
            onAddItemToTable(activeTable.id, item, selectedOptions, finalUnitPrice, qty);
            if (item.upsellIds && item.upsellIds.length > 0) {
              setLastUpsellSourceId(item.id);
            }
            setModifierTarget(null);
          }}
        />
      )}

      {/* YENİ MASA EKLE MODAL */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTableName.trim()) return;
              onAddTable({ name: newTableName.trim(), zone: newTableZone, seats: newTableSeats });
              setNewTableName('');
              setShowAddTableModal(false);
            }}
            className="bg-slate-900 text-white rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Yeni Masa Ekle</h3>
              <button type="button" onClick={() => setShowAddTableModal(false)} className="text-slate-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Masa Adı *</label>
              <input
                required
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="Örn: Salon 9 veya VIP 1"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1">Bölge</label>
                <select
                  value={newTableZone}
                  onChange={(e) => setNewTableZone(e.target.value as ZoneType)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                >
                  <option value="Salon">Salon</option>
                  <option value="Bahçe">Bahçe</option>
                  <option value="Teras">Teras</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">Kapasite</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={newTableSeats}
                  onChange={(e) => setNewTableSeats(Number(e.target.value) || 4)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold text-sm"
            >
              Masayı Oluştur
            </button>
          </form>
        </div>
      )}

      {/* REZERVASYON YÖNETİMİ MODAL */}
      {showReservationModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 text-white rounded-3xl w-full max-w-2xl p-6 space-y-5 shadow-2xl my-auto text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <CalendarClock size={18} className="text-indigo-400" /> Rezervasyon &amp; Bekleme Listesi
              </h3>
              <button type="button" onClick={() => setShowReservationModal(false)} className="text-slate-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!resName.trim() || !resTableId) return;
                onCreateReservation({
                  tableId: resTableId,
                  customerName: resName.trim(),
                  phone: resPhone.trim(),
                  dateTime: resDateTime.trim() || '20:30',
                  guestCount: resGuests,
                  note: resNote.trim() || undefined,
                });
                setResName('');
                setResPhone('');
                setResNote('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800"
            >
              <input
                required
                value={resName}
                onChange={(e) => setResName(e.target.value)}
                placeholder="Müşteri Adı *"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
              />
              <input
                value={resPhone}
                onChange={(e) => setResPhone(e.target.value)}
                placeholder="Telefon (0532...)"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 font-mono text-white"
              />
              <select
                value={resTableId}
                onChange={(e) => setResTableId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.zone} · {t.seats} Kişi)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={resDateTime}
                  onChange={(e) => setResDateTime(e.target.value)}
                  placeholder="Saat (20:30)"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 font-mono text-white"
                />
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={resGuests}
                  onChange={(e) => setResGuests(Number(e.target.value) || 2)}
                  placeholder="Kişi"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 font-mono text-white"
                />
              </div>
              <input
                value={resNote}
                onChange={(e) => setResNote(e.target.value)}
                placeholder="Not (Doğum günü, cam kenarı...)"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold"
              >
                Rezervasyon Oluştur
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {reservations.length === 0 ? (
                <p className="text-center text-slate-500 py-4">Henüz kayıtlı rezervasyon yok.</p>
              ) : (
                reservations.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {r.customerName} · <span className="text-indigo-300">{r.tableName}</span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {r.dateTime} · {r.guestCount} kişi {r.phone ? `· ${r.phone}` : ''}
                        {r.note ? ` · ${r.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {r.status === 'Bekliyor' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSeatReservation(r.id);
                              setShowReservationModal(false);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                          >
                            Oturt
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelReservation(r.id)}
                            className="px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-300 font-bold"
                          >
                            İptal
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-[11px] font-bold ${
                            r.status === 'Oturtuldu' ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {r.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* YÖNETİCİ PIN & İPTAL GEREKÇESİ MODAL (Mutfağa gönderilmiş ürün) */}
      {cancelTarget && activeTable && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!MANAGER_PINS.includes(cancelPin.trim())) {
                setCancelPinError('Geçersiz yönetici PIN (Örnek: 9999 veya 1234)');
                return;
              }
              onRemoveItem(activeTable.id, cancelTarget.id, {
                reason: cancelReason,
                approvedBy: cancelPin.trim() === '9999' ? 'Müdür' : 'Şef Garson',
                restoreStock: cancelRestoreStock,
              });
              setCancelTarget(null);
            }}
            className="bg-slate-900 border border-red-500/40 text-white rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-red-400">Mutfağa İletilmiş Ürün İptali</h3>
              <button type="button" onClick={() => setCancelTarget(null)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <p className="text-slate-300">
              <strong>{cancelTarget.qty}x {cancelTarget.name}</strong> ({formatTL(cancelTarget.qty * cancelTarget.unitPrice, 0)}) mutfak ekranında iptal olarak işaretlenecek.
            </p>
            <div>
              <label className="block text-slate-400 font-bold mb-1">İptal Nedeni</label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="Müşteri Vazgeçti">Müşteri Vazgeçti</option>
                <option value="Hatalı Giriş">Hatalı Giriş</option>
                <option value="Gecikme">Gecikme</option>
                <option value="Mutfak Hatası">Mutfak Hatası</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cancelRestoreStock}
                onChange={(e) => setCancelRestoreStock(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Ürün hazırlanmadı, hammaddeyi stoğa iade et</span>
            </label>
            <div>
              <label className="block text-slate-400 font-bold mb-1">Yönetici PIN (9999 / 1234)</label>
              <input
                required
                type="password"
                maxLength={4}
                value={cancelPin}
                onChange={(e) => {
                  setCancelPin(e.target.value);
                  setCancelPinError('');
                }}
                placeholder="****"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-center text-base tracking-widest text-white"
              />
              {cancelPinError && <p className="text-red-400 font-bold mt-1">{cancelPinError}</p>}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold"
            >
              İptali Onayla ve Mutfağa Bildir
            </button>
          </form>
        </div>
      )}

      {/* 80MM TERMAL ADİSYON YAZDIRMA ÖNİZLEME */}
      {showPrintAdisyon && activeTable && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-xs p-5 space-y-3 shadow-2xl font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-400 pb-2.5">
              <p className="text-base font-extrabold">ChefOS Ocakbaşı</p>
              <p className="text-[11px]">{activeTable.name} · {activeTable.zone}</p>
              <p className="text-[10px] text-slate-500">
                Garson: {activeTable.waiter} · {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-2.5">
              {activeTable.items.map((it) => (
                <div key={it.id} className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>{it.qty}x {it.name}</span>
                    <span>{it.complimentaryReason ? 'İKRAM' : formatTL(it.qty * it.unitPrice, 0)}</span>
                  </div>
                  {it.options.length > 0 && (
                    <p className="text-[10px] text-slate-500 pl-3">{it.options.join(', ')}</p>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between font-extrabold text-sm">
              <span>TOPLAM</span>
              <span>{formatTL(activeTotal)}</span>
            </div>
            <p className="text-[10px] text-center text-slate-500 pt-1">
              * Mali değeri yoktur (Adisyon Özeti) *
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 no-print font-sans">
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold flex items-center justify-center gap-1"
              >
                <Printer size={14} /> Yazdır
              </button>
              <button
                type="button"
                onClick={() => setShowPrintAdisyon(false)}
                className="py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MASADA QR KOD İLE ÖDEME MODAL */}
      {showQrPayModal && activeTable && onQrPayTable && (() => {
        const qrTipAmt = Math.round(((activeTotal * qrTipPercent) / 100) * 100) / 100;
        const qrGrandTotal = Math.round((activeTotal + qrTipAmt) * 100) / 100;
        const chosenWallet = openAccounts.find((o) => o.id === qrWalletId) ?? openAccounts[0];
        const qrPayUrl = `https://pay.chefos.tr/masa/${activeTable.id}?tutar=${qrGrandTotal.toFixed(2)}&tip=${qrTipAmt.toFixed(2)}`;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-slate-900 text-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl border border-slate-700 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <QrCode size={18} className="text-indigo-400" />
                  <h3 className="text-base font-extrabold">
                    {qrPayReceipt ? 'QR Ödeme Tamamlandı' : `Masada QR Kod ile Ödeme · ${activeTable.name}`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowQrPayModal(false);
                    setQrPayReceipt(null);
                    setQrPayError('');
                  }}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X size={18} />
                </button>
              </div>

              {qrPayReceipt ? (
                <div className="py-4 space-y-3 text-center">
                  <CheckCircle2 size={44} className="text-emerald-400 mx-auto" />
                  <div>
                    <p className="text-sm font-extrabold text-white">
                      {qrPayReceipt.tableName} hesabı QR ile kapandı!
                    </p>
                    <p className="text-xs font-mono text-slate-400 mt-1">
                      Fiş No: {qrPayReceipt.checkNo}
                    </p>
                  </div>
                  <p className="text-3xl font-mono font-extrabold text-emerald-400 tabular-nums">
                    {formatTL(qrPayReceipt.total)}
                  </p>
                  <p className="text-xs text-slate-400">
                    Kasa, Mutfak, Z Raporu ve Canlı Operasyon akışı anlık güncellendi.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQrPayModal(false);
                      setQrPayReceipt(null);
                      onCloseDrawer();
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold"
                  >
                    Tamam
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950/70 rounded-2xl p-4 border border-slate-800">
                    <div className="bg-white p-3 rounded-2xl shrink-0">
                      <QRCodeSVG
                        value={qrPayUrl}
                        size={128}
                        level="M"
                        fgColor="#0F172A"
                        bgColor="#FFFFFF"
                      />
                    </div>
                    <div className="space-y-1.5 text-center sm:text-left min-w-0">
                      <p className="text-xs font-bold text-indigo-300">Misafir Okut &amp; Öde Kodu</p>
                      <p className="text-2xl font-mono font-extrabold text-white tabular-nums">
                        {formatTL(qrGrandTotal)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Adisyon: {formatTL(activeTotal, 0)}
                        {qrTipAmt > 0 ? ` + Bahşiş: ${formatTL(qrTipAmt, 0)}` : ''}
                      </p>
                      <p className="text-[10px] font-mono text-slate-500 truncate">
                        pay.chefos.tr/masa/{activeTable.id}
                      </p>
                    </div>
                  </div>

                  {/* Tip Selector */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-300">Garson Bahşişi</span>
                    <div className="grid grid-cols-4 gap-2">
                      {([0, 5, 10, 15] as const).map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setQrTipPercent(pct)}
                          className={`py-2 rounded-xl text-xs font-bold border ${
                            qrTipPercent === pct
                              ? 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-slate-800 border-slate-700 text-slate-300'
                          }`}
                        >
                          {pct === 0 ? 'Yok' : `%${pct}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Method Selector */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-300">QR Ödeme Kanalı</span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        { id: 'qr_wallet' as const, label: 'Dijital QR / Apple & Google Pay' },
                        { id: 'card' as const, label: 'Kredi / Banka Kartı (QR Web POS)' },
                        { id: 'prepaid_wallet' as const, label: 'ChefOS Ön Ödemeli Cüzdan Kartı' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setQrPayMethod(opt.id);
                            setQrPayError('');
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                            qrPayMethod === opt.id
                              ? 'bg-indigo-600/25 border-indigo-400 text-white'
                              : 'bg-slate-800/80 border-slate-700 text-slate-300'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {qrPayMethod === opt.id && <CheckCircle2 size={14} className="text-indigo-400" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {qrPayMethod === 'prepaid_wallet' && openAccounts.length > 0 && (
                    <select
                      value={chosenWallet?.id ?? ''}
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
                    <p className="text-xs font-bold text-red-400">{qrPayError}</p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const res = onQrPayTable(activeTable.id, {
                        method: qrPayMethod,
                        tipAmount: qrTipAmt,
                        walletCustomerId: qrPayMethod === 'prepaid_wallet' ? chosenWallet?.id : undefined,
                      });
                      if (!res) {
                        setQrPayError('Ödeme tamamlanamadı. Seçili cüzdan bakiyesini veya adisyonu kontrol edin.');
                        return;
                      }
                      setQrPayReceipt({
                        checkNo: res.checkNo,
                        total: res.total,
                        tableName: activeTable.name,
                      });
                    }}
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 min-h-[50px]"
                  >
                    <QrCode size={17} /> Misafir QR Ödemeyi Tamamla · {formatTL(qrGrandTotal)}
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
