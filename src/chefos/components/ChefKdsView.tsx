/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Bell, Check, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { KdsStation, KitchenOrder, WaiterNotification } from '../types/chefos';

interface ChefKdsViewProps {
  orders: KitchenOrder[];
  waiterNotifications: WaiterNotification[];
  onToggleItemDone: (orderId: string, itemId: string) => void;
  onMarkOrderReady: (orderId: string) => void;
  onServeOrder?: (orderId: string) => void;
}

type KdsQueueTab = 'preparing' | 'ready' | 'served';

const STATIONS: ('Tümü' | KdsStation)[] = [
  'Tümü',
  'Izgara / Sıcak',
  'Soğuk / Başlangıç',
  'Bar / İçecek',
  'Tatlı',
];

function formatChronometer(elapsedSec: number): string {
  const safe = Math.max(0, elapsedSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ChefKdsView: React.FC<ChefKdsViewProps> = ({
  orders,
  waiterNotifications,
  onToggleItemDone,
  onMarkOrderReady,
  onServeOrder,
}) => {
  const [nowTs, setNowTs] = useState(Date.now());
  const [queueTab, setQueueTab] = useState<KdsQueueTab>('preparing');
  const [stationFilter, setStationFilter] = useState<'Tümü' | KdsStation>('Tümü');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const servedOrders = orders.filter((o) => o.status === 'served');

  const visiblePreparingOrders = preparingOrders
    .map((order) => {
      const items =
        stationFilter === 'Tümü'
          ? order.items
          : order.items.filter((it) => (it.station ?? 'Izgara / Sıcak') === stationFilter);
      return { order, items };
    })
    .filter(({ items }) => items.length > 0);

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Queue Switcher + Station Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">Mutfak (KDS)</h2>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setQueueTab('preparing')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueTab === 'preparing'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Hazırlanan ({visiblePreparingOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueTab('ready')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueTab === 'ready'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Garson Bekleyen ({readyOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueTab('served')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                queueTab === 'served'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Servis Edilen ({servedOrders.length})
            </button>
          </div>
        </div>

        {queueTab === 'preparing' && (
          <div className="inline-flex flex-wrap p-1 bg-slate-900 border border-slate-800 rounded-xl gap-0.5">
            {STATIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStationFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                  stationFilter === st
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Compact Single-Line Waiter / Ready Alert Strip */}
      {(waiterNotifications.length > 0 || (queueTab === 'preparing' && readyOrders.length > 0)) && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-950/45 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-emerald-100 min-w-0">
            <Bell size={14} className="text-emerald-400 shrink-0" />
            <span className="truncate font-semibold">
              {waiterNotifications.length > 0
                ? `${waiterNotifications[0].time} · ${waiterNotifications[0].message}`
                : `${readyOrders.length} sipariş mutfaktan çıktı, garson teslimi bekliyor.`}
            </span>
          </div>
          {queueTab === 'preparing' && readyOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setQueueTab('ready')}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold whitespace-nowrap"
            >
              Bekleyenleri Gör ({readyOrders.length})
            </button>
          )}
        </div>
      )}

      {/* TAB 1: HAZIRLANAN FİŞLER */}
      {queueTab === 'preparing' && (
        visiblePreparingOrders.length === 0 ? (
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center space-y-2">
            <CheckCircle2 size={36} className="text-emerald-400 mx-auto" />
            <h3 className="text-base font-bold text-white">
              {stationFilter === 'Tümü' ? 'Tüm Siparişler Hazırlandı' : `${stationFilter} İstasyonunda Bekleyen Yok`}
            </h3>
            <p className="text-xs text-slate-400">
              Yeni masa, QR veya paket siparişi girildiğinde burada canlı kronometreyle görünür.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {visiblePreparingOrders.map(({ order, items }) => {
              const elapsedSec = Math.floor((nowTs - order.timestamp) / 1000);
              const elapsedMin = elapsedSec / 60;
              const urgencyBorder =
                elapsedMin >= 15
                  ? 'border-red-500/70'
                  : elapsedMin >= 8
                  ? 'border-orange-500/70'
                  : 'border-slate-800';
              const headerTone =
                elapsedMin >= 15
                  ? 'bg-red-950/35'
                  : elapsedMin >= 8
                  ? 'bg-orange-950/25'
                  : 'bg-slate-900/60';
              const timerColor =
                elapsedMin >= 15
                  ? 'text-red-400'
                  : elapsedMin >= 8
                  ? 'text-orange-400'
                  : 'text-emerald-400';

              return (
                <div
                  key={order.id}
                  className={`bg-[#111827] rounded-2xl border overflow-hidden flex flex-col justify-between ${urgencyBorder}`}
                >
                  <div className={`px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 ${headerTone}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-extrabold text-white">{order.tableName}</span>
                        <span className="font-mono text-xs text-slate-400">#{order.ticketNo}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {order.channel} · {order.waiterOrCourier}
                      </p>
                    </div>

                    <div className={`font-mono font-extrabold text-lg tabular-nums flex items-center gap-1.5 ${timerColor}`}>
                      <Clock size={16} />
                      <span>{formatChronometer(elapsedSec)}</span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-800/80 px-4 flex-1">
                    {items.map((item) => {
                      if (item.cancelled) {
                        return (
                          <div key={item.id} className="py-3 flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-extrabold line-through text-red-400">
                                {item.qty}x {item.name}
                              </p>
                              <p className="text-[11px] font-bold text-red-300 mt-0.5">
                                İPTAL{item.cancelReason ? ` · ${item.cancelReason}` : ''}
                              </p>
                            </div>
                            <XCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleItemDone(order.id, item.id)}
                          className={`w-full text-left py-3 transition-opacity flex items-start justify-between gap-3 ${
                            item.done ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`text-sm font-extrabold ${item.done ? 'line-through text-emerald-300' : 'text-white'}`}>
                              {item.qty}x {item.name}
                            </p>
                            {(item.options.length > 0 || (stationFilter === 'Tümü' && item.station)) && (
                              <p className="text-xs mt-0.5">
                                {item.options.length > 0 && (
                                  <span className="font-bold text-orange-300">
                                    {item.options.join(' · ')}
                                  </span>
                                )}
                                {item.options.length > 0 && stationFilter === 'Tümü' && item.station && (
                                  <span className="text-slate-600"> · </span>
                                )}
                                {stationFilter === 'Tümü' && item.station && (
                                  <span className="text-slate-400">{item.station}</span>
                                )}
                              </p>
                            )}
                          </div>
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                              item.done
                                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                : 'border-slate-600 bg-slate-950'
                            }`}
                          >
                            {item.done && <Check size={14} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-3.5 border-t border-slate-800 bg-slate-900/40">
                    <button
                      type="button"
                      onClick={() => onMarkOrderReady(order.id)}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-colors flex items-center justify-center gap-2 min-h-[44px]"
                    >
                      <CheckCircle2 size={16} /> Hazırlandı (Garsona Bildir)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2: GARSON BEKLEYEN */}
      {queueTab === 'ready' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
          {readyOrders.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              Şu an mutfak tezgahında garson bekleyen sipariş yok.
            </p>
          ) : (
            <div className="divide-y divide-slate-800 text-xs">
              {readyOrders.map((ro) => (
                <div key={ro.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-amber-300">#{ro.ticketNo}</span>
                      <span className="text-sm font-extrabold text-white">{ro.tableName}</span>
                      <span className="text-slate-400">· {ro.channel} · Hazır: {ro.readyAt ?? '--:--'}</span>
                    </div>
                    <p className="text-slate-300">
                      {ro.items.map((i) => `${i.qty}x ${i.name}${i.cancelled ? ' [İPTAL]' : ''}`).join(', ')}
                    </p>
                  </div>
                  {onServeOrder && (
                    <button
                      type="button"
                      onClick={() => onServeOrder(ro.id)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold whitespace-nowrap"
                    >
                      Teslim Al &amp; Servis Et
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SERVİS EDİLEN */}
      {queueTab === 'served' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
          {servedOrders.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              Henüz servis edilmiş fiş bulunmuyor.
            </p>
          ) : (
            <div className="divide-y divide-slate-800 text-xs">
              {servedOrders.slice(0, 15).map((ro) => (
                <div key={ro.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-400">#{ro.ticketNo}</span>
                      <span className="text-sm font-extrabold text-white">{ro.tableName}</span>
                      <span className="text-slate-400">· {ro.channel}</span>
                    </div>
                    <p className="text-slate-400">
                      {ro.items.map((i) => `${i.qty}x ${i.name}${i.cancelled ? ' [İPTAL]' : ''}`).join(', ')}
                    </p>
                  </div>
                  <span className="text-emerald-400 font-bold whitespace-nowrap">
                    Servis Edildi · {ro.servedAt ?? ro.readyAt}
                    {ro.servedBy ? ` (${ro.servedBy})` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
