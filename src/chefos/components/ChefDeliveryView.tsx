/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Phone,
  Plus,
  Search,
  Settings2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { COURIERS, getSmartOptionsForItem } from '../data/chefosData';
import {
  CallerIdCustomer,
  DeliveryChannel,
  DeliveryOrder,
  DeliveryStage,
  MenuItem,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';

interface ChefDeliveryViewProps {
  deliveries: DeliveryOrder[];
  callerDirectory: CallerIdCustomer[];
  menuItems: MenuItem[];
  commissionRates: Record<DeliveryChannel, number>;
  onUpdateCommissionRate: (channel: DeliveryChannel, rate: number) => void;
  onAssignCourier: (deliveryId: string, courier: string) => void;
  onAdvanceDeliveryStage: (deliveryId: string, nextStage: DeliveryStage) => void;
  onCreateDelivery: (payload: {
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
  }) => void;
}

interface DeliveryCartLine {
  cartKey: string;
  menuItemId: string;
  name: string;
  qty: number;
  unitPrice: number;
  vatRate: 1 | 10 | 20;
  options: string[];
}

const CHANNELS: ('Tümü' | DeliveryChannel)[] = [
  'Tümü',
  'Trendyol Yemek',
  'Getir',
  'Yemeksepeti',
  'Telefon Siparişi',
];

const STAGES: DeliveryStage[] = ['Hazırlanıyor', 'Kuryeye Verildi', 'Teslim Edildi'];

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '');
}

function getChannelTextTone(channel: DeliveryChannel): string {
  switch (channel) {
    case 'Trendyol Yemek':
      return 'text-orange-400';
    case 'Getir':
      return 'text-purple-400';
    case 'Yemeksepeti':
      return 'text-rose-400';
    case 'Telefon Siparişi':
      return 'text-emerald-400';
  }
}

export const ChefDeliveryView: React.FC<ChefDeliveryViewProps> = ({
  deliveries,
  callerDirectory,
  menuItems,
  commissionRates,
  onUpdateCommissionRate,
  onAssignCourier,
  onAdvanceDeliveryStage,
  onCreateDelivery,
}) => {
  const [channelFilter, setChannelFilter] = useState<'Tümü' | DeliveryChannel>('Tümü');
  const [showCommissionBar, setShowCommissionBar] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);

  // Caller ID & New Delivery state
  const [newChannel, setNewChannel] = useState<DeliveryChannel>('Telefon Siparişi');
  const [phoneInput, setPhoneInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [courierInput, setCourierInput] = useState(COURIERS[0]);
  const [paymentLabel, setPaymentLabel] = useState('Kapıda Nakit');
  const [callerMatched, setCallerMatched] = useState<CallerIdCustomer | null>(null);
  const [cart, setCart] = useState<DeliveryCartLine[]>([
    {
      cartKey: 'mn-iskender|',
      menuItemId: 'mn-iskender',
      name: 'İskender Kebap',
      qty: 1,
      unitPrice: 420,
      vatRate: 10,
      options: [],
    },
  ]);

  // Inline smart options picker state for delivery item
  const [optionTarget, setOptionTarget] = useState<MenuItem | null>(null);
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);

  const filtered = useMemo(
    () => (channelFilter === 'Tümü' ? deliveries : deliveries.filter((d) => d.channel === channelFilter)),
    [deliveries, channelFilter]
  );

  const handlePhoneChange = (val: string) => {
    setPhoneInput(val);
    const digits = normalizePhone(val);
    if (digits.length >= 6) {
      const match = callerDirectory.find(
        (c) => normalizePhone(c.phone).includes(digits) || digits.includes(normalizePhone(c.phone).slice(-7))
      );
      if (match) {
        setCallerMatched(match);
        setNameInput(match.name);
        setAddressInput(match.address);
        if (match.favoriteNote) setNoteInput(match.favoriteNote);
        return;
      }
    }
    setCallerMatched(null);
  };

  const applyQuickCaller = (c: CallerIdCustomer) => {
    setPhoneInput(c.phone);
    setNameInput(c.name);
    setAddressInput(c.address);
    setNoteInput(c.favoriteNote ?? '');
    setCallerMatched(c);
  };

  const pushMenuToCart = (item: MenuItem, opts: string[] = []) => {
    if (item.soldOut) return;
    const sorted = [...opts].sort();
    const cartKey = `${item.id}|${sorted.join(',')}`;
    setCart((prev) => {
      const ex = prev.find((p) => p.cartKey === cartKey);
      if (ex) {
        return prev.map((p) => (p.cartKey === cartKey ? { ...p, qty: p.qty + 1 } : p));
      }
      return [
        ...prev,
        {
          cartKey,
          menuItemId: item.id,
          name: item.name,
          qty: 1,
          unitPrice: item.price,
          vatRate: item.vatRate,
          options: sorted,
        },
      ];
    });
  };

  const handleQuickAddClick = (item: MenuItem) => {
    if (item.soldOut) return;
    const smartOpts = getSmartOptionsForItem(item);
    if (smartOpts.length > 0) {
      setOptionTarget(item);
      setSelectedOpts([]);
    } else {
      pushMenuToCart(item, []);
    }
  };

  const confirmOptionAdd = () => {
    if (!optionTarget) return;
    pushMenuToCart(optionTarget, selectedOpts);
    setOptionTarget(null);
    setSelectedOpts([]);
  };

  const toggleSmartOption = (opt: string) => {
    setSelectedOpts((prev) => (prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]));
  };

  const cartTotal = useMemo(
    () => cart.reduce((s, c) => s + c.qty * c.unitPrice, 0),
    [cart]
  );

  const deliveryUpsellSuggestions = useMemo(() => {
    const ids = new Set<string>();
    cart.forEach((c) => {
      const def = menuItems.find((m) => m.id === c.menuItemId);
      (def?.upsellIds ?? []).forEach((uid) => ids.add(uid));
    });
    return menuItems
      .filter((m) => ids.has(m.id) && !m.soldOut && !cart.some((c) => c.menuItemId === m.id))
      .slice(0, 3);
  }, [cart, menuItems]);

  const submitNewDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !phoneInput.trim() || !addressInput.trim() || cart.length === 0) return;
    onCreateDelivery({
      channel: newChannel,
      customerName: nameInput.trim(),
      phone: phoneInput.trim(),
      address: addressInput.trim(),
      note: noteInput.trim() || undefined,
      courier: courierInput,
      paymentLabel,
      items: cart.map(({ menuItemId, name, qty, unitPrice, vatRate, options }) => ({
        menuItemId,
        name,
        qty,
        unitPrice,
        vatRate,
        options,
      })),
    });
    setShowNewModal(false);
    setOptionTarget(null);
    setSelectedOpts([]);
    setPhoneInput('');
    setNameInput('');
    setAddressInput('');
    setNoteInput('');
    setCallerMatched(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Channel Filter + Collapsible Commission Toggle + Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">Paket &amp; Kurye</h2>

          <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            {CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  channelFilter === ch
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCommissionBar((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap min-h-[42px] transition-colors ${
              showCommissionBar
                ? 'bg-slate-800 border-orange-500/50 text-orange-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Settings2 size={14} /> Komisyon Oranları
          </button>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold transition-colors min-h-[42px] whitespace-nowrap"
          >
            <Phone size={15} /> Telefon Siparişi
          </button>
        </div>
      </div>

      {/* Collapsible Platform Commission Settings */}
      {showCommissionBar && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="font-bold text-slate-200">Platform Komisyon Oranları (%)</span>
          <div className="flex flex-wrap items-center gap-5">
            {(['Trendyol Yemek', 'Getir', 'Yemeksepeti', 'Telefon Siparişi'] as DeliveryChannel[]).map((ch) => (
              <label key={ch} className="inline-flex items-center gap-2 text-slate-400">
                <span className="font-semibold text-slate-300">{ch}</span>
                <input
                  type="number"
                  min="0"
                  max="40"
                  step="0.5"
                  value={commissionRates[ch]}
                  onChange={(e) => onUpdateCommissionRate(ch, Math.max(0, Math.min(40, Number(e.target.value) || 0)))}
                  className="w-14 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono text-right text-orange-400 font-bold"
                />
                <span>%</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 3-Stage Delivery Kanban */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {STAGES.map((stage) => {
          const items = filtered.filter((d) => d.stage === stage);
          const nextStage: DeliveryStage | null =
            stage === 'Hazırlanıyor'
              ? 'Kuryeye Verildi'
              : stage === 'Kuryeye Verildi'
              ? 'Teslim Edildi'
              : null;

          return (
            <div key={stage} className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  {stage === 'Kuryeye Verildi' ? (
                    <Bike size={16} className="text-orange-400" />
                  ) : (
                    <ShoppingBag size={15} className="text-slate-400" />
                  )}
                  {stage}
                </h2>
                <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-10 px-4">
                  Bu aşamada sipariş yok
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {items.map((ord) => {
                    const elapsedMin = Math.max(0, Math.floor((Date.now() - ord.createdAt) / 60000));
                    return (
                      <div key={ord.id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className={`font-extrabold ${getChannelTextTone(ord.channel)}`}>
                            {ord.channel}
                          </span>
                          <span className="font-mono text-slate-400 tabular-nums">
                            {ord.orderNo} · {elapsedMin} dk
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-sm font-bold text-white truncate">{ord.customerName}</p>
                            <span className="font-mono text-[11px] text-slate-400 shrink-0">{ord.phone}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{ord.address}</p>
                          {ord.note && (
                            <p className="text-[11px] text-orange-300 font-semibold mt-1">Not: {ord.note}</p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-800/70 space-y-1 text-xs">
                          {ord.items.map((it, i) => (
                            <div key={`${ord.id}-${i}`} className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-slate-200 font-medium">
                                  {it.qty}x {it.name}
                                </span>
                                {it.options && it.options.length > 0 && (
                                  <span className="block text-[11px] text-orange-300/90">
                                    {it.options.join(' · ')}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-slate-300 tabular-nums shrink-0">
                                {formatTL(it.qty * it.unitPrice, 0)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/70">
                          <span className="text-slate-400">
                            {ord.paymentLabel}
                            {ord.commissionAmount > 0 && (
                              <span className="text-red-400 font-mono ml-2">
                                (-{formatTL(ord.commissionAmount, 0)} kom.)
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-extrabold text-white tabular-nums">
                            {formatTL(ord.subtotal, 0)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <select
                            value={ord.courier}
                            onChange={(e) => onAssignCourier(ord.id, e.target.value)}
                            disabled={stage === 'Teslim Edildi'}
                            className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white min-h-[38px]"
                          >
                            {COURIERS.map((c) => (
                              <option key={c} value={c}>
                                Kurye: {c}
                              </option>
                            ))}
                          </select>

                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => onAdvanceDeliveryStage(ord.id, nextStage)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors min-h-[38px] whitespace-nowrap ${
                                nextStage === 'Teslim Edildi'
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : 'bg-orange-500 hover:bg-orange-400 text-white'
                              }`}
                            >
                              {nextStage === 'Kuryeye Verildi' ? 'Kuryeye Ver' : 'Teslim Et'}
                              <ArrowRight size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* NEW PHONE / DELIVERY ORDER MODAL (CALLER ID) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={submitNewDelivery}
            className="bg-[#0F172A] border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden my-auto"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Phone size={17} className="text-orange-400" /> Yeni Paket Siparişi (Caller ID)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewModal(false);
                  setOptionTarget(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Sipariş Kanalı</label>
                  <select
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value as DeliveryChannel)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="Telefon Siparişi">Telefon Siparişi</option>
                    <option value="Trendyol Yemek">Trendyol Yemek (%{commissionRates['Trendyol Yemek']})</option>
                    <option value="Getir">Getir (%{commissionRates.Getir})</option>
                    <option value="Yemeksepeti">Yemeksepeti (%{commissionRates.Yemeksepeti})</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <Search size={12} className="text-orange-400" /> Telefon Numarası (Caller ID)
                  </label>
                  <input
                    required
                    value={phoneInput}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="Örn: 0532 411 22 33"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-orange-500/50 font-mono text-white"
                  />
                  {callerMatched && (
                    <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                      Kayıtlı müşteri bulundu! Adres otomatik getirildi.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {callerDirectory.slice(0, 3).map((c) => (
                      <button
                        key={c.phone}
                        type="button"
                        onClick={() => applyQuickCaller(c)}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-orange-300"
                      >
                        {c.phone} ({c.name.split(' ')[0]})
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Müşteri Adı *</label>
                  <input
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Teslimat Adresi *</label>
                  <textarea
                    required
                    rows={2}
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Sipariş / Mutfak Notu</label>
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Örn: Zile basmayın, acısız olsun"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Kurye</label>
                    <select
                      value={courierInput}
                      onChange={(e) => setCourierInput(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      {COURIERS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Ödeme</label>
                    <select
                      value={paymentLabel}
                      onChange={(e) => setPaymentLabel(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="Kapıda Nakit">Kapıda Nakit</option>
                      <option value="Kapıda POS">Kapıda POS</option>
                      <option value="Online Ödendi">Online Ödendi</option>
                      <option value="Multinet">Multinet</option>
                      <option value="Sodexo">Sodexo</option>
                      <option value="Ticket">Ticket</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Right: Menu Quick Add + Dynamic Option Picker + Cart */}
              <div className="space-y-3 flex flex-col">
                <span className="font-semibold text-slate-300">Hızlı Ürün Ekle</span>
                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {menuItems.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={Boolean(m.soldOut)}
                      onClick={() => handleQuickAddClick(m)}
                      className={`p-2 rounded-xl border text-left flex items-center justify-between gap-1 ${
                        m.soldOut
                          ? 'bg-slate-950/40 border-slate-800/60 opacity-50 cursor-not-allowed'
                          : optionTarget?.id === m.id
                          ? 'bg-orange-500/20 border-orange-500 text-white'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-800'
                      }`}
                    >
                      <span className={`truncate font-medium ${m.soldOut ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                        {m.name}
                      </span>
                      {m.soldOut ? (
                        <span className="text-[10px] font-bold text-red-400 shrink-0">Tükendi</span>
                      ) : (
                        <Plus size={12} className="text-orange-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>

                {optionTarget && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-orange-500/60 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-orange-300 truncate">{optionTarget.name} Seçenekleri</span>
                      <button
                        type="button"
                        onClick={() => setOptionTarget(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {getSmartOptionsForItem(optionTarget).map((opt) => {
                        const active = selectedOpts.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleSmartOption(opt)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              active
                                ? 'bg-orange-500 border-orange-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={confirmOptionAdd}
                      className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px]"
                    >
                      Sepete Ekle ({formatTL(optionTarget.price, 0)})
                    </button>
                  </div>
                )}

                <div className="flex-1 border border-slate-800 rounded-xl bg-slate-950/60 p-3 space-y-2">
                  <span className="font-bold text-slate-300 block">Sipariş Sepeti</span>
                  <div className="divide-y divide-slate-800/80">
                    {cart.map((c) => (
                      <div key={c.cartKey} className="py-2 flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="text-white font-semibold">{c.qty}x {c.name}</span>
                          {c.options.length > 0 && (
                            <span className="block text-[11px] text-orange-300/90">
                              {c.options.join(' · ')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-orange-400 tabular-nums">{formatTL(c.qty * c.unitPrice, 0)}</span>
                          <button
                            type="button"
                            onClick={() => setCart((p) => p.filter((x) => x.cartKey !== c.cartKey))}
                            className="text-slate-500 hover:text-red-400"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-800 pt-2 flex justify-between text-sm font-extrabold text-white">
                    <span>Toplam</span>
                    <span className="font-mono text-orange-400 tabular-nums">{formatTL(cartTotal, 0)}</span>
                  </div>
                </div>

                {deliveryUpsellSuggestions.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <span className="text-[11px] font-extrabold text-orange-300 block">
                      Yanında İyi Gider
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {deliveryUpsellSuggestions.map((up) => (
                        <button
                          key={up.id}
                          type="button"
                          onClick={() => pushMenuToCart(up, [])}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-orange-500 border border-slate-800 hover:border-orange-500 text-white text-[11px] font-bold transition-colors"
                        >
                          + {up.name} ({formatTL(up.price, 0)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-950/60 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewModal(false);
                  setOptionTarget(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold"
              >
                Siparişi Oluştur ve Mutfağa İlet
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
