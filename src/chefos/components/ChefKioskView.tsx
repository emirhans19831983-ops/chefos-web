/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Coffee,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { getDietaryTagsForItem, getMenuDisplayName } from '../data/chefosData';
import { DietaryTag, MenuCategory, MenuItem } from '../types/chefos';
import { formatTL } from '../utils/formatters';
import { getMenuItemImage } from '../utils/menuMedia';
import { ChefModifierModal } from './ChefModifierModal';

export interface KioskCartItem {
  cartKey: string;
  menuItem: MenuItem;
  qty: number;
  unitPrice: number;
  selectedOptions: string[];
}

interface ChefKioskViewProps {
  branchLabel: string;
  menuItems: MenuItem[];
  nextOrderNo: number;
  onCompleteKioskOrder: (payload: {
    diningMode: 'Burada Ye' | 'Paket Al';
    paymentMethod: 'Kredi Kartı (POS)' | 'Nakit' | 'QR Ödeme';
    items: {
      menuItem: MenuItem;
      qty: number;
      unitPrice: number;
      options: string[];
    }[];
  }) => number;
}

const CATEGORIES: ('Tümü' | MenuCategory)[] = [
  'Tümü',
  'Kebaplar',
  'Ana Yemekler',
  'Başlangıçlar',
  'İçecekler',
  'Tatlılar',
];

const KioskPhoto: React.FC<{ item: MenuItem }> = ({ item }) => {
  const [failed, setFailed] = useState(false);
  const src = getMenuItemImage(item.id);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${item.soldOut ? 'grayscale' : ''}`}
      />
    );
  }
  const isDrink = item.category === 'İçecekler';
  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-orange-950/50 flex flex-col items-center justify-center gap-1.5 text-center p-2">
      {isDrink ? <Coffee size={32} className="text-orange-400" /> : <UtensilsCrossed size={30} className="text-orange-400" />}
      <span className="text-xs font-bold text-slate-300">{item.category}</span>
    </div>
  );
};

export const ChefKioskView: React.FC<ChefKioskViewProps> = ({
  branchLabel,
  menuItems,
  nextOrderNo,
  onCompleteKioskOrder,
}) => {
  const [category, setCategory] = useState<'Tümü' | MenuCategory>('Tümü');
  const [dietaryFilter, setDietaryFilter] = useState<'Tümü' | DietaryTag>('Tümü');
  const [kioskLang, setKioskLang] = useState<'tr' | 'en'>('tr');
  const [diningMode, setDiningMode] = useState<'Burada Ye' | 'Paket Al'>('Burada Ye');
  const [paymentMethod, setPaymentMethod] = useState<'Kredi Kartı (POS)' | 'Nakit' | 'QR Ödeme'>('Kredi Kartı (POS)');
  const [cart, setCart] = useState<KioskCartItem[]>([]);
  const [modifierTarget, setModifierTarget] = useState<MenuItem | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [issuedTicketNo, setIssuedTicketNo] = useState<number | null>(null);

  const visibleMenu = useMemo(
    () =>
      menuItems.filter((m) => {
        if (category !== 'Tümü' && m.category !== category) return false;
        if (dietaryFilter !== 'Tümü' && !getDietaryTagsForItem(m).includes(dietaryFilter)) return false;
        return true;
      }),
    [menuItems, category, dietaryFilter]
  );

  // Live upsell recommendations based on items currently in the cart
  const upsellItems = useMemo(() => {
    const suggestedIds = new Set<string>();
    cart.forEach((c) => {
      (c.menuItem.upsellIds ?? []).forEach((id) => suggestedIds.add(id));
    });
    if (suggestedIds.size === 0) {
      ['mn-patates', 'mn-ayran', 'mn-kunefe'].forEach((id) => suggestedIds.add(id));
    }
    return menuItems
      .filter((m) => suggestedIds.has(m.id) && !m.soldOut && !cart.some((c) => c.menuItem.id === m.id))
      .slice(0, 3);
  }, [cart, menuItems]);

  const totalAmount = useMemo(
    () => cart.reduce((s, c) => s + c.qty * c.unitPrice, 0),
    [cart]
  );
  const totalCount = useMemo(
    () => cart.reduce((s, c) => s + c.qty, 0),
    [cart]
  );

  const addItemDirect = (
    item: MenuItem,
    qty = 1,
    unitPrice = item.price,
    selectedOptions: string[] = []
  ) => {
    if (item.soldOut) return;
    const key = `${item.id}|${[...selectedOptions].sort().join(',')}|${unitPrice}`;
    setCart((prev) => {
      const existing = prev.find((p) => p.cartKey === key);
      if (existing) {
        return prev.map((p) => (p.cartKey === key ? { ...p, qty: p.qty + qty } : p));
      }
      return [...prev, { cartKey: key, menuItem: item, qty, unitPrice, selectedOptions }];
    });
  };

  const handleProductTap = (item: MenuItem) => {
    if (item.soldOut) return;
    if (item.modifierGroups && item.modifierGroups.length > 0) {
      setModifierTarget(item);
    } else {
      addItemDirect(item);
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const assignedNo = onCompleteKioskOrder({
      diningMode,
      paymentMethod,
      items: cart.map((c) => ({
        menuItem: c.menuItem,
        qty: c.qty,
        unitPrice: c.unitPrice,
        options: c.selectedOptions,
      })),
    });
    setIssuedTicketNo(assignedNo);
    setCart([]);
  };

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-[#0B1120] p-4 sm:p-6 overflow-y-auto flex flex-col gap-5'
    : 'space-y-5';

  // Celebration Ticket Number Screen after completing order
  if (issuedTicketNo !== null) {
    return (
      <div className={`${wrapperClass} items-center justify-center`}>
        <div className="max-w-lg w-full bg-[#111827] border-2 border-emerald-500/70 rounded-3xl p-8 text-center space-y-5 shadow-2xl mx-auto my-8">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto">
            <CheckCircle2 size={42} className="text-emerald-400" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Siparişiniz Alındı · Mutfağa İletildi
            </p>
            <h2 className="text-5xl font-extrabold font-mono text-white tabular-nums tracking-tight pt-1">
              #{issuedTicketNo}
            </h2>
            <p className="text-sm font-semibold text-slate-300 pt-2">
              {diningMode} · {branchLabel}
            </p>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Siparişiniz anında Mutfak Ekranına (KDS) düşürüldü ve hazırlanmaya başlandı. Lütfen üst ekrandaki sıra numaranızı takip ediniz.
          </p>
          <button
            type="button"
            onClick={() => setIssuedTicketNo(null)}
            className="w-full min-h-[54px] rounded-2xl bg-orange-500 hover:bg-orange-400 text-white text-base font-extrabold transition-colors"
          >
            Yeni Sipariş Başlat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      {/* Kiosk Top Bar */}
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0">
            <ChefHat size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight leading-tight">
              Kiosk · <span className="font-mono text-orange-400">#{nextOrderNo}</span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setKioskLang('tr')}
              className={`px-3 py-2 rounded-lg min-h-[40px] ${
                kioskLang === 'tr' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => setKioskLang('en')}
              className={`px-3 py-2 rounded-lg min-h-[40px] ${
                kioskLang === 'en' ? 'bg-orange-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl gap-1">
            {(['Burada Ye', 'Paket Al'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDiningMode(mode)}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap min-h-[40px] ${
                  diningMode === mode ? 'bg-orange-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {kioskLang === 'en' ? (mode === 'Burada Ye' ? 'Dine In' : 'Takeaway') : mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white min-h-[42px]"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{isFullscreen ? 'Panel Görünümü' : 'Tam Ekran Kiosk'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Big Visual Touch Menu | Right Cart & Checkout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start flex-1">
        <div className="xl:col-span-8 space-y-4">
          {/* Categories & Dietary Filter */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors min-h-[44px] whitespace-nowrap ${
                    category === cat
                      ? 'bg-orange-500 border-orange-400 text-white'
                      : 'bg-[#111827] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['Tümü', 'Vejetaryen', 'Acılı', 'Glutensiz'] as const).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDietaryFilter(tag)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    dietaryFilter === tag
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-[#111827] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Product Touch Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {visibleMenu.length === 0 ? (
              <p className="col-span-full text-xs text-slate-400 text-center py-10 bg-[#111827] border border-slate-800 rounded-2xl">
                {kioskLang === 'en' ? 'No products match this filter.' : 'Bu filtreye uygun ürün bulunamadı.'}
              </p>
            ) : visibleMenu.map((item) => {
              const tags = getDietaryTagsForItem(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={Boolean(item.soldOut)}
                  onClick={() => handleProductTap(item)}
                  className={`text-left rounded-2xl overflow-hidden border transition-colors flex flex-col ${
                    item.soldOut
                      ? 'bg-slate-900/50 border-slate-800/70 opacity-60 cursor-not-allowed'
                      : 'bg-[#111827] border-slate-800 hover:border-orange-500 active:scale-[0.99]'
                  }`}
                >
                  <div className="relative h-32 w-full bg-slate-900 overflow-hidden">
                    <KioskPhoto item={item} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    {item.soldOut && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-extrabold">
                          {kioskLang === 'en' ? 'Sold Out' : 'Tükendi'}
                        </span>
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2.5 font-mono text-sm font-extrabold text-orange-300 tabular-nums">
                      {formatTL(item.price, 0)}
                    </span>
                  </div>
                  <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-sm font-extrabold text-white leading-snug">
                        {getMenuDisplayName(item, kioskLang)}
                      </p>
                      {tags.length > 0 && (
                        <p className="text-[10px] font-bold text-emerald-400 mt-0.5">
                          {tags.join(' · ')}
                        </p>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {item.modifierGroups && item.modifierGroups.length > 0
                        ? kioskLang === 'en' ? 'Options · Tap to add' : 'Seçenekli · Dokun ve ekle'
                        : kioskLang === 'en' ? 'Tap to add' : 'Tek tıkla sepete ekle'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Touch Cart & Checkout */}
        <div className="xl:col-span-4 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden flex flex-col sticky top-4">
          <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <ShoppingBag size={17} className="text-orange-400" /> Siparişim ({totalCount})
            </h3>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-bold text-red-400 hover:text-red-300"
              >
                Temizle
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800/80 px-4 max-h-[320px] overflow-y-auto">
            {cart.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                Siparişe başlamak için sol taraftaki ürün görsellerine dokunun.
              </p>
            ) : (
              cart.map((c) => (
                <div key={c.cartKey} className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white">{c.menuItem.name}</p>
                      {c.selectedOptions.length > 0 && (
                        <p className="text-[11px] text-orange-300 mt-0.5">
                          {c.selectedOptions.join(' · ')}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-white tabular-nums shrink-0">
                      {formatTL(c.qty * c.unitPrice, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev
                              .map((x) => (x.cartKey === c.cartKey ? { ...x, qty: x.qty - 1 } : x))
                              .filter((x) => x.qty > 0)
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-bold text-white">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((x) => (x.cartKey === c.cartKey ? { ...x, qty: x.qty + 1 } : x))
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((x) => x.cartKey !== c.cartKey))}
                      className="text-slate-500 hover:text-red-400 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Smart Upsell Strip */}
          {upsellItems.length > 0 && (
            <div className="px-4 py-3 border-t border-slate-800 bg-orange-500/5 space-y-2">
              <p className="text-[11px] font-extrabold text-orange-400">
                Yanında İyi Gider (Tek Tıkla Ekle)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {upsellItems.map((up) => (
                  <button
                    key={up.id}
                    type="button"
                    onClick={() => addItemDirect(up)}
                    className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-orange-500/15 border border-slate-700 hover:border-orange-500/60 flex items-center justify-between text-xs font-bold text-white transition-colors"
                  >
                    <span className="truncate">{up.name}</span>
                    <span className="font-mono text-orange-400 tabular-nums shrink-0 ml-2">
                      + {formatTL(up.price, 0)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Payment Mode & Checkout */}
          <div className="p-4 border-t border-slate-800 bg-slate-950/60 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(['Kredi Kartı (POS)', 'QR Ödeme', 'Nakit'] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`py-2 px-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
                    paymentMethod === pm
                      ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {pm === 'Kredi Kartı (POS)' ? 'Kart / POS' : pm}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">Ödenecek Toplam</span>
              <span className="text-2xl font-extrabold font-mono text-orange-400 tabular-nums">
                {formatTL(totalAmount, 0)}
              </span>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="w-full min-h-[54px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <ChefHat size={18} />
              Siparişi Tamamla &amp; Numara Al ({formatTL(totalAmount, 0)})
            </button>
          </div>
        </div>
      </div>

      {modifierTarget && (
        <ChefModifierModal
          item={modifierTarget}
          onCancel={() => setModifierTarget(null)}
          onConfirm={({ item, qty, selectedOptions, finalUnitPrice }) => {
            addItemDirect(item, qty, finalUnitPrice, selectedOptions);
            setModifierTarget(null);
          }}
        />
      )}
    </div>
  );
};
