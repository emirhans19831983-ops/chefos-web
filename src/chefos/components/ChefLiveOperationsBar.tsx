/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Flame,
  Package,
  Smartphone,
  UtensilsCrossed,
} from 'lucide-react';
import {
  AutomationEvent,
  AutomationStage,
  ChefTab,
  DeliveryOrder,
  KitchenOrder,
  RestaurantTable,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';

interface ChefLiveOperationsBarProps {
  orders: KitchenOrder[];
  tables: RestaurantTable[];
  deliveries: DeliveryOrder[];
  automationLog: AutomationEvent[];
  pendingAccountingCount: number;
  activeTab: ChefTab;
  onNavigateTab: (tab: ChefTab, tableId?: string) => void;
  onOpenTableDrawer: (tableId: string) => void;
  onMarkKdsReady: (orderId: string) => void;
  onServeOrder: (orderId: string) => void;
  onDismissWaiterCall: (tableId: string) => void;
}

type QueueFilter = 'active' | 'delayed' | 'ready' | 'served';

interface LivePipelineItem {
  id: string;
  kind: 'order' | 'call' | 'bill';
  orderId?: string;
  tableId?: string;
  title: string;
  subtitle: string;
  itemsSummary: string;
  stageStep: 1 | 2 | 3 | 4; // 1: Sipariş, 2: Mutfak, 3: Teslim/Çağrı, 4: Servis/Ödeme
  stageOwner: string;
  stageHint: string;
  elapsedSec: number;
  isDelayed: boolean;
  isWarning: boolean;
  delayReason?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  jumpTab: ChefTab;
  jumpLabel: string;
}

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const remSec = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
}

export const ChefLiveOperationsBar: React.FC<ChefLiveOperationsBarProps> = ({
  orders,
  tables,
  deliveries,
  automationLog,
  pendingAccountingCount,
  activeTab,
  onNavigateTab,
  onOpenTableDrawer,
  onMarkKdsReady,
  onServeOrder,
  onDismissWaiterCall,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [expandedTab, setExpandedTab] = useState<'queue' | 'flow'>('queue');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('active');
  const [flowFilter, setFlowFilter] = useState<'all' | AutomationStage>('all');
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const tableMap = useMemo(() => {
    const map = new Map<string, RestaurantTable>();
    tables.forEach((t) => map.set(t.id, t));
    return map;
  }, [tables]);

  const liveItems = useMemo<LivePipelineItem[]>(() => {
    const items: LivePipelineItem[] = [];

    orders.forEach((order) => {
      const tbl = tableMap.get(order.tableId);
      const isOpenTable =
        order.channel !== 'Masa' || (tbl && tbl.status !== 'empty');

      // Masa kapandıysa servis edilmiş eski fişleri aktif sıradan düşür
      if (order.status === 'served' && !isOpenTable) {
        return;
      }

      // Paket sipariş teslim edildiyse aktif sıradan düşür
      if (order.channel !== 'Masa' && order.channel !== 'Kiosk') {
        const dl = deliveries.find((d) => d.orderNo === order.ticketNo);
        if (dl && dl.stage === 'Teslim Edildi') {
          return;
        }
      }

      const elapsedSec = Math.max(0, Math.floor((nowTs - order.timestamp) / 1000));
      const elapsedMin = elapsedSec / 60;
      const itemsSummary = order.items
        .filter((i) => !i.cancelled)
        .map((i) => `${i.qty}x ${i.name}`)
        .join(', ');

      if (order.status === 'preparing') {
        const isDelayed = elapsedMin >= 10 || tbl?.status === 'delayed';
        const isWarning = !isDelayed && elapsedMin >= 6;
        items.push({
          id: `ord-${order.id}`,
          kind: 'order',
          orderId: order.id,
          tableId: order.channel === 'Masa' ? order.tableId : undefined,
          title: order.tableName,
          subtitle: `${order.ticketNo} · ${order.waiterOrCourier}`,
          itemsSummary: itemsSummary || 'Hazırlanıyor',
          stageStep: 2,
          stageOwner: 'Sıra: Mutfak',
          stageHint: isDelayed
            ? `${Math.floor(elapsedMin)} dk geçti · Mutfakta gecikme!`
            : 'Mutfak istasyonunda hazırlanıyor',
          elapsedSec,
          isDelayed,
          isWarning,
          delayReason: isDelayed ? 'Mutfak Süresi Aşıldı' : undefined,
          primaryActionLabel: 'Hazır İşaretle',
          onPrimaryAction: () => onMarkKdsReady(order.id),
          jumpTab: 'kds',
          jumpLabel: 'Mutfağa Git',
        });
      } else if (order.status === 'ready') {
        const isDelayed = elapsedMin >= 5 || tbl?.status === 'delayed';
        const isWarning = !isDelayed && elapsedMin >= 3;
        items.push({
          id: `ord-${order.id}`,
          kind: 'order',
          orderId: order.id,
          tableId: order.channel === 'Masa' ? order.tableId : undefined,
          title: order.tableName,
          subtitle: `${order.ticketNo} · Hazır ${order.readyAt ?? ''}`.trim(),
          itemsSummary: itemsSummary || 'Tezgahta bekliyor',
          stageStep: 3,
          stageOwner: 'Sıra: Garson',
          stageHint: isDelayed
            ? 'Tezgahta bekliyor · Acil servis!'
            : 'Mutfak çıkardı, garson teslimi bekleniyor',
          elapsedSec,
          isDelayed,
          isWarning,
          delayReason: isDelayed ? 'Tezgahta Bekliyor' : undefined,
          primaryActionLabel: 'Servis Et',
          onPrimaryAction: () => onServeOrder(order.id),
          jumpTab: 'waiter',
          jumpLabel: 'Garson',
        });
      } else if (order.status === 'served' && tbl) {
        const tableElapsedMin = tbl.openedAt
          ? Math.max(0, Math.floor((nowTs - tbl.openedAt) / 60000))
          : Math.floor(elapsedMin);
        const isBill = tbl.status === 'bill_requested';
        const isDelayed = tbl.status === 'delayed' || tableElapsedMin >= 55;
        items.push({
          id: `ord-${order.id}`,
          kind: 'order',
          orderId: order.id,
          tableId: tbl.id,
          title: tbl.name,
          subtitle: `${order.ticketNo} · Servis ${order.servedAt ?? ''}`.trim(),
          itemsSummary: itemsSummary || 'Masada servis edildi',
          stageStep: 4,
          stageOwner: isBill ? 'Sıra: Kasa / QR' : 'Sıra: Misafir',
          stageHint: isBill
            ? 'Hesap istendi, ödeme bekleniyor'
            : `${order.servedBy ?? 'Garson'} servis etti · Ödeme açık`,
          elapsedSec,
          isDelayed,
          isWarning: isBill && !isDelayed,
          delayReason: isDelayed ? 'Masa Süresi Uzun' : undefined,
          primaryActionLabel: isBill ? 'Tahsil Et' : 'Masayı Aç',
          onPrimaryAction: () =>
            isBill ? onNavigateTab('cashier', tbl.id) : onOpenTableDrawer(tbl.id),
          jumpTab: isBill ? 'cashier' : 'tables',
          jumpLabel: isBill ? 'Kasa' : 'Masa',
        });
      }
    });

    // Aktif garson çağrısı veya siparişi olmayan hesap bekleyen masaları da ekle
    tables.forEach((tbl) => {
      if (tbl.waiterCallActive) {
        const elapsedSec = tbl.openedAt
          ? Math.max(60, Math.floor((nowTs - tbl.openedAt) / 1000))
          : 90;
        items.unshift({
          id: `call-${tbl.id}`,
          kind: 'call',
          tableId: tbl.id,
          title: tbl.name,
          subtitle: `Garson Çağrısı · ${tbl.waiter}`,
          itemsSummary: tbl.waiterCallReason || 'Masadan garson çağrısı var',
          stageStep: 3,
          stageOwner: 'Sıra: Garson Çağrı',
          stageHint: tbl.waiterCallReason || 'Misafir masada bekliyor',
          elapsedSec,
          isDelayed: true,
          isWarning: false,
          delayReason: 'Canlı Çağrı',
          primaryActionLabel: 'Tamamla',
          onPrimaryAction: () => onDismissWaiterCall(tbl.id),
          jumpTab: 'waiter',
          jumpLabel: 'Garson',
        });
      } else if (
        tbl.status === 'bill_requested' &&
        !items.some((it) => it.tableId === tbl.id)
      ) {
        const tblTotal = tbl.items.reduce(
          (s, i) => (i.complimentaryReason ? s : s + i.qty * i.unitPrice),
          0
        );
        items.unshift({
          id: `bill-${tbl.id}`,
          kind: 'bill',
          tableId: tbl.id,
          title: tbl.name,
          subtitle: `Hesap İstendi · ${formatTL(tblTotal, 0)}`,
          itemsSummary: `${tbl.items.reduce((s, i) => s + i.qty, 0)} ürün adisyonda`,
          stageStep: 4,
          stageOwner: 'Sıra: Kasa / QR',
          stageHint: 'Ödeme alınmayı bekliyor',
          elapsedSec: tbl.openedAt
            ? Math.max(0, Math.floor((nowTs - tbl.openedAt) / 1000))
            : 0,
          isDelayed: false,
          isWarning: true,
          primaryActionLabel: 'Tahsil Et',
          onPrimaryAction: () => onNavigateTab('cashier', tbl.id),
          jumpTab: 'cashier',
          jumpLabel: 'Kasa',
        });
      }
    });

    // Öncelik: Gecikmeli/Çağrı > Hazır (Garson Bekleyen) > Mutfakta > Servis Edildi
    return items.sort((a, b) => {
      if (a.isDelayed !== b.isDelayed) return a.isDelayed ? -1 : 1;
      if (a.stageStep !== b.stageStep) {
        const rank = (step: number) => (step === 3 ? 0 : step === 2 ? 1 : step === 4 ? 2 : 3);
        return rank(a.stageStep) - rank(b.stageStep);
      }
      return b.elapsedSec - a.elapsedSec;
    });
  }, [
    orders,
    tables,
    deliveries,
    tableMap,
    nowTs,
    onMarkKdsReady,
    onServeOrder,
    onDismissWaiterCall,
    onNavigateTab,
    onOpenTableDrawer,
  ]);

  const preparingCount = useMemo(
    () => orders.filter((o) => o.status === 'preparing').length,
    [orders]
  );
  const readyCount = useMemo(
    () => orders.filter((o) => o.status === 'ready').length,
    [orders]
  );
  const servedActiveCount = useMemo(
    () => liveItems.filter((i) => i.stageStep === 4 && i.kind === 'order').length,
    [liveItems]
  );
  const callOrBillCount = useMemo(
    () => tables.filter((t) => t.waiterCallActive || t.status === 'bill_requested').length,
    [tables]
  );
  const delayedItems = useMemo(
    () => liveItems.filter((i) => i.isDelayed),
    [liveItems]
  );

  const filteredQueue = useMemo(() => {
    switch (queueFilter) {
      case 'delayed':
        return liveItems.filter((i) => i.isDelayed);
      case 'ready':
        return liveItems.filter((i) => i.stageStep === 3);
      case 'served':
        return liveItems.filter((i) => i.stageStep === 4);
      default:
        return liveItems;
    }
  }, [liveItems, queueFilter]);

  const filteredEvents = useMemo(
    () =>
      flowFilter === 'all'
        ? automationLog
        : automationLog.filter((ev) => ev.stage === flowFilter),
    [automationLog, flowFilter]
  );

  return (
    <section
      className={`no-print mx-5 sm:mx-8 mt-4 rounded-2xl bg-white border shadow-sm transition-colors ${
        delayedItems.length > 0 ? 'border-red-300' : 'border-slate-200'
      }`}
    >
      {/* ÜST ÖZET ŞERİDİ (Her Sayfada Görünür) */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <span
              className={`w-2 h-2 rounded-full ${
                delayedItems.length > 0 ? 'bg-red-500' : 'bg-emerald-500'
              }`}
            />
            <span>Canlı Operasyon</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold text-slate-600">
            <button
              type="button"
              onClick={() => onNavigateTab('kds')}
              className={`inline-flex items-center gap-1.5 hover:text-orange-600 transition-colors ${
                activeTab === 'kds' ? 'text-orange-600 underline underline-offset-4' : ''
              }`}
            >
              <ChefHat size={14} className="text-orange-500" />
              <span>Mutfak</span>
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                {preparingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('waiter')}
              className={`inline-flex items-center gap-1.5 hover:text-emerald-600 transition-colors ${
                activeTab === 'waiter' ? 'text-emerald-600 underline underline-offset-4' : ''
              }`}
            >
              <Smartphone size={14} className="text-emerald-600" />
              <span>Teslim</span>
              <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                {readyCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('cashier')}
              className={`inline-flex items-center gap-1.5 hover:text-blue-600 transition-colors ${
                activeTab === 'cashier' ? 'text-blue-600 underline underline-offset-4' : ''
              }`}
            >
              <CreditCard size={14} className="text-blue-600" />
              <span>Çağrı/Hesap</span>
              <span className="font-mono font-extrabold text-blue-700 tabular-nums">
                {callOrBillCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('zreport')}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
            >
              <Package size={14} className="text-slate-500" />
              <span>Muhasebe</span>
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                {pendingAccountingCount}
              </span>
            </button>

            {delayedItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQueueFilter('delayed');
                  setExpandedTab('queue');
                  setExpanded(true);
                }}
                className="inline-flex items-center gap-1 font-extrabold text-red-600 hover:text-red-700"
              >
                <AlertTriangle size={14} />
                <span>Gecikme: {delayedItems.length}</span>
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors shrink-0"
        >
          <span>{expanded ? 'Kapat' : `Akış & Sıra (${liveItems.length})`}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* KOMPAKT CANLI SIRA ŞERİDİ (Tek Satırlı Sade Görünüm) */}
      {liveItems.length > 0 && !expanded && (
        <div className="px-4 py-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          {liveItems.slice(0, 7).map((item) => {
            const chipTone = item.isDelayed
              ? 'bg-red-50 border-red-200 text-red-900'
              : item.stageStep === 3
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : item.stageStep === 2
              ? 'bg-orange-50/70 border-orange-200 text-slate-900'
              : 'bg-slate-50 border-slate-200 text-slate-800';

            const ownerText = item.isDelayed
              ? 'text-red-600'
              : item.stageStep === 3
              ? 'text-emerald-700'
              : item.stageStep === 2
              ? 'text-orange-700'
              : 'text-slate-600';

            return (
              <div
                key={item.id}
                className={`shrink-0 rounded-xl border px-3 py-1.5 flex items-center gap-2.5 text-xs ${chipTone}`}
              >
                {item.isDelayed && <Flame size={12} className="text-red-600 shrink-0" />}
                <button
                  type="button"
                  onClick={() => {
                    if (item.jumpTab === 'tables' && item.tableId) {
                      onOpenTableDrawer(item.tableId);
                    } else {
                      onNavigateTab(item.jumpTab, item.tableId);
                    }
                  }}
                  className="font-extrabold hover:underline whitespace-nowrap"
                >
                  {item.title}
                </button>
                <span className={`text-[11px] font-bold whitespace-nowrap ${ownerText}`}>
                  {item.stageOwner}
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-500 tabular-nums whitespace-nowrap">
                  {formatTimer(item.elapsedSec)}
                </span>
                {item.primaryActionLabel && item.onPrimaryAction && (
                  <button
                    type="button"
                    onClick={item.onPrimaryAction}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold text-white transition-colors whitespace-nowrap ${
                      item.isDelayed
                        ? 'bg-red-600 hover:bg-red-500'
                        : item.stageStep === 3
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : item.stageStep === 2
                        ? 'bg-orange-500 hover:bg-orange-400'
                        : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    {item.primaryActionLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* AÇILIR DETAY PANELİ: SEKMELİ SIRA TAKİBİ + HAREKET AKIŞI */}
      {expanded && (
        <div className="border-t border-slate-200 p-4 bg-slate-50/70 rounded-b-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-200/80 gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setExpandedTab('queue')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  expandedTab === 'queue'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Aktif Sıra &amp; Müdahale ({liveItems.length})
              </button>
              <button
                type="button"
                onClick={() => setExpandedTab('flow')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  expandedTab === 'flow'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Canlı Hareket Akışı ({automationLog.length})
              </button>
            </div>

            {expandedTab === 'queue' ? (
              <div className="inline-flex p-1 rounded-xl bg-slate-200/70 gap-1 text-[11px] font-bold">
                {(
                  [
                    { id: 'active', label: `Tümü (${liveItems.length})` },
                    { id: 'delayed', label: `Gecikme (${delayedItems.length})` },
                    { id: 'ready', label: `Teslim (${readyCount})` },
                    { id: 'served', label: `Servis (${servedActiveCount})` },
                  ] as { id: QueueFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setQueueFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      queueFilter === f.id
                        ? f.id === 'delayed' && delayedItems.length > 0
                          ? 'bg-red-600 text-white'
                          : 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/70 gap-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'all', label: 'Tümü' },
                    { id: 'order', label: 'Sipariş' },
                    { id: 'kitchen', label: 'Mutfak' },
                    { id: 'service', label: 'Servis' },
                    { id: 'stock', label: 'Stok' },
                    { id: 'call', label: 'Çağrı' },
                    { id: 'payment', label: 'Ödeme' },
                  ] as { id: 'all' | AutomationStage; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFlowFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors ${
                      flowFilter === tab.id
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {expandedTab === 'queue' ? (
            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[320px] overflow-y-auto px-4">
              {filteredQueue.length === 0 ? (
                <div className="py-8 text-center text-xs font-medium text-slate-400">
                  Bu filtrede bekleyen sipariş veya çağrı bulunmuyor.
                </div>
              ) : (
                filteredQueue.map((item) => (
                  <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-extrabold text-slate-900">{item.title}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-[11px] text-slate-500">{item.subtitle}</span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`font-extrabold ${
                            item.isDelayed
                              ? 'text-red-600'
                              : item.stageStep === 3
                              ? 'text-emerald-600'
                              : item.stageStep === 2
                              ? 'text-orange-600'
                              : 'text-slate-700'
                          }`}
                        >
                          {item.stageOwner}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate">
                        {item.itemsSummary}
                        <span className={`ml-2 text-[11px] ${item.isDelayed ? 'text-red-600 font-semibold' : 'text-slate-400'}`}>
                          · {item.stageHint}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-xs font-extrabold tabular-nums inline-flex items-center gap-1 ${
                          item.isDelayed ? 'text-red-600' : 'text-slate-700'
                        }`}
                      >
                        <Clock size={12} />
                        {formatTimer(item.elapsedSec)}
                      </span>

                      {item.primaryActionLabel && item.onPrimaryAction && (
                        <button
                          type="button"
                          onClick={item.onPrimaryAction}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-white transition-colors ${
                            item.isDelayed
                              ? 'bg-red-600 hover:bg-red-500'
                              : item.stageStep === 3
                              ? 'bg-emerald-600 hover:bg-emerald-500'
                              : item.stageStep === 2
                              ? 'bg-orange-500 hover:bg-orange-400'
                              : 'bg-slate-900 hover:bg-slate-800'
                          }`}
                        >
                          {item.stageStep === 3 ? (
                            <CheckCircle2 size={12} />
                          ) : item.kind === 'call' ? (
                            <BellRing size={12} />
                          ) : (
                            <UtensilsCrossed size={12} />
                          )}
                          <span>{item.primaryActionLabel}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (item.jumpTab === 'tables' && item.tableId) {
                            onOpenTableDrawer(item.tableId);
                          } else {
                            onNavigateTab(item.jumpTab, item.tableId);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-extrabold transition-colors"
                      >
                        <span>{item.jumpLabel}</span>
                        <ArrowRight size={11} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[320px] overflow-y-auto px-4">
              {filteredEvents.length === 0 ? (
                <div className="py-8 text-center text-xs font-medium text-slate-400">
                  Bu aşamada henüz hareket bulunmuyor.
                </div>
              ) : (
                filteredEvents.map((ev) => {
                  const stageAccent =
                    ev.stage === 'order'
                      ? 'text-indigo-600'
                      : ev.stage === 'kitchen'
                      ? 'text-orange-600'
                      : ev.stage === 'service'
                      ? 'text-emerald-600'
                      : ev.stage === 'stock'
                      ? 'text-amber-600'
                      : ev.stage === 'call'
                      ? 'text-rose-600'
                      : 'text-sky-600';

                  return (
                    <div
                      key={ev.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums pt-0.5 shrink-0">
                          {ev.time}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className={`font-extrabold ${stageAccent}`}>
                              {ev.fromLabel} → {ev.toLabel}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-bold text-slate-900 truncate">{ev.title}</span>
                          </div>
                          {ev.detail && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">{ev.detail}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {typeof ev.amount === 'number' && ev.amount > 0 && (
                          <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                            {formatTL(ev.amount, 0)}
                          </span>
                        )}
                        {ev.targetTab && (
                          <button
                            type="button"
                            onClick={() => {
                              if (ev.targetTab === 'tables' && ev.tableId) {
                                onOpenTableDrawer(ev.tableId);
                              } else {
                                onNavigateTab(ev.targetTab!, ev.tableId);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-extrabold text-slate-700"
                          >
                            <span>Git</span>
                            <ArrowRight size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
