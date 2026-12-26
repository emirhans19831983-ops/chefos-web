/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  IngredientStock,
  MenuCategory,
  MenuItem,
  SupplierAccount,
  SupplierDraftOrder,
  SupplierLedgerEntry,
  SupplierPaymentMethod,
  WasteLogEntry,
} from '../types/chefos';
import { formatNumber, formatTL } from '../utils/formatters';

interface ChefRecipesViewProps {
  menuItems: MenuItem[];
  ingredients: IngredientStock[];
  supplierDrafts: SupplierDraftOrder[];
  supplierAccounts?: SupplierAccount[];
  supplierLedger?: SupplierLedgerEntry[];
  wasteLogs: WasteLogEntry[];
  onUpdateRecipeQty: (menuItemId: string, ingredientId: string, qty: number) => void;
  onAddRecipeIngredient: (menuItemId: string, ingredientId: string, qty: number) => void;
  onRemoveRecipeIngredient: (menuItemId: string, ingredientId: string) => void;
  onRestockIngredient: (ingredientId: string, addQty: number) => void;
  onStockPurchase?: (payload: {
    ingredientId: string;
    addQty: number;
    totalCost: number;
    supplierName: string;
    docNo?: string;
    paymentMode: 'cari' | 'cash';
    cashMethod?: SupplierPaymentMethod;
    note?: string;
  }) => void;
  onCreateSupplierDraft: (ingredientId: string) => void;
  onAdvanceDraftStatus: (draftId: string, nextStatus: SupplierDraftOrder['status']) => void;
  onUpdateMenuItemPrice: (menuItemId: string, newPrice: number) => void;
  onToggleMenuItemSoldOut: (menuItemId: string) => void;
  onAddMenuItem: (payload: {
    name: string;
    category: MenuCategory;
    price: number;
    vatRate: 1 | 10 | 20;
    description?: string;
  }) => void;
  onDeleteMenuItem: (menuItemId: string) => void;
  onLogWaste: (payload: {
    ingredientId: string;
    qty: number;
    reason: WasteLogEntry['reason'];
    note?: string;
  }) => void;
}

type SubTab = 'recipes' | 'stock' | 'drafts' | 'waste';

const MENU_CATEGORIES: MenuCategory[] = [
  'Başlangıçlar',
  'Ana Yemekler',
  'Kebaplar',
  'İçecekler',
  'Tatlılar',
];

const WASTE_REASONS: WasteLogEntry['reason'][] = [
  'Fire / Bozulma',
  'Personel Yemeği',
  'Hatalı Üretim',
  'Sayım Eksiği',
  'Sayım Fazlası',
];

function formatQtyWithUnit(qty: number, unit: 'gr' | 'adet' | 'ml'): string {
  if (unit === 'gr' && qty >= 1000) {
    return `${formatNumber(qty / 1000, 2)} kg`;
  }
  return `${formatNumber(qty, 0)} ${unit}`;
}

export const ChefRecipesView: React.FC<ChefRecipesViewProps> = ({
  menuItems,
  ingredients,
  supplierDrafts,
  supplierAccounts = [],
  supplierLedger = [],
  wasteLogs,
  onUpdateRecipeQty,
  onAddRecipeIngredient,
  onRemoveRecipeIngredient,
  onRestockIngredient,
  onStockPurchase,
  onCreateSupplierDraft,
  onAdvanceDraftStatus,
  onUpdateMenuItemPrice,
  onToggleMenuItemSoldOut,
  onAddMenuItem,
  onDeleteMenuItem,
  onLogWaste,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('recipes');
  const [selectedMenuId, setSelectedMenuId] = useState<string>(menuItems[3]?.id ?? menuItems[0]?.id ?? '');
  const [newIngId, setNewIngId] = useState<string>(ingredients[0]?.id ?? '');
  const [newIngQty, setNewIngQty] = useState<string>('50');

  // Add Menu Item Modal
  const [showAddMenuModal, setShowAddMenuModal] = useState(false);
  const [menuName, setMenuName] = useState('');
  const [menuCategory, setMenuCategory] = useState<MenuCategory>('Ana Yemekler');
  const [menuPrice, setMenuPrice] = useState('250');
  const [menuVatRate, setMenuVatRate] = useState<1 | 10 | 20>(10);
  const [menuDescription, setMenuDescription] = useState('');

  // Waste / Fire Form
  const [wasteIngId, setWasteIngId] = useState<string>(ingredients[0]?.id ?? '');
  const [wasteQty, setWasteQty] = useState('100');
  const [wasteReason, setWasteReason] = useState<WasteLogEntry['reason']>('Fire / Bozulma');
  const [wasteNote, setWasteNote] = useState('');

  // Stock filter
  const [stockFilter, setStockFilter] = useState<'all' | 'critical'>('all');

  // Stock Purchase -> Supplier Cari Modal
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [buyIngId, setBuyIngId] = useState<string>(ingredients[0]?.id ?? '');
  const [buyQty, setBuyQty] = useState<string>('5000');
  const [buyTotalCost, setBuyTotalCost] = useState<string>('3100');
  const [buySupplierName, setBuySupplierName] = useState<string>(ingredients[0]?.supplier ?? '');
  const [buyDocNo, setBuyDocNo] = useState<string>('');
  const [buyPaymentMode, setBuyPaymentMode] = useState<'cari' | 'cash'>('cari');
  const [buyCashMethod, setBuyCashMethod] = useState<SupplierPaymentMethod>('Nakit');
  const [buyNote, setBuyNote] = useState<string>('');

  const openPurchaseModal = (ing?: IngredientStock) => {
    const target = ing ?? ingredients[0];
    if (!target) return;
    const defaultQty = target.unit === 'gr' ? 5000 : 30;
    const defaultCost = Math.round(defaultQty * target.costPerUnit);
    setBuyIngId(target.id);
    setBuyQty(String(defaultQty));
    setBuyTotalCost(String(defaultCost));
    setBuySupplierName(target.supplier);
    setBuyDocNo('');
    setBuyPaymentMode('cari');
    setBuyCashMethod('Nakit');
    setBuyNote('');
    setShowPurchaseModal(true);
  };

  const totalSupplierDebt = useMemo(
    () => supplierAccounts.reduce((s, a) => s + a.totalDebt, 0),
    [supplierAccounts]
  );

  const activeMenu = useMemo(
    () => menuItems.find((m) => m.id === selectedMenuId) ?? menuItems[0] ?? null,
    [menuItems, selectedMenuId]
  );

  const calcMenuCost = (item: MenuItem): number => {
    return item.recipe.reduce((sum, line) => {
      const ing = ingredients.find((i) => i.id === line.ingredientId);
      return sum + (ing ? ing.costPerUnit * line.qty : 0);
    }, 0);
  };

  const criticalCount = useMemo(
    () => ingredients.filter((i) => i.currentQty < i.minQty).length,
    [ingredients]
  );

  const visibleIngredients = useMemo(
    () => (stockFilter === 'critical' ? ingredients.filter((i) => i.currentQty < i.minQty) : ingredients),
    [ingredients, stockFilter]
  );

  const totalWasteLoss = useMemo(
    () => wasteLogs.reduce((s, w) => s + w.estimatedLoss, 0),
    [wasteLogs]
  );

  const handleCreateMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(menuPrice);
    if (!menuName.trim() || !(numericPrice > 0)) return;
    onAddMenuItem({
      name: menuName.trim(),
      category: menuCategory,
      price: Math.round(numericPrice),
      vatRate: menuVatRate,
      description: menuDescription.trim() || undefined,
    });
    setMenuName('');
    setMenuPrice('250');
    setMenuVatRate(10);
    setMenuDescription('');
    setShowAddMenuModal(false);
  };

  const handleSubmitWaste = (e: React.FormEvent) => {
    e.preventDefault();
    const numericQty = Number(wasteQty);
    if (!wasteIngId || !(numericQty > 0)) return;
    onLogWaste({
      ingredientId: wasteIngId,
      qty: numericQty,
      reason: wasteReason,
      note: wasteNote.trim() || undefined,
    });
    setWasteQty('100');
    setWasteNote('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">Stok &amp; Reçete</h2>

          <div className="inline-flex flex-wrap items-center p-1 bg-slate-900 border border-slate-800 rounded-xl gap-0.5">
            <button
              type="button"
              onClick={() => setSubTab('recipes')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                subTab === 'recipes' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Reçete &amp; Maliyet ({menuItems.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('stock')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                subTab === 'stock' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Mutfak Deposu {criticalCount > 0 ? `(${criticalCount} kritik)` : ''}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('waste')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                subTab === 'waste' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Fire &amp; Sayım ({wasteLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('drafts')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                subTab === 'drafts' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Tedarikçi Taslakları ({supplierDrafts.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'recipes' && (
            <button
              type="button"
              onClick={() => setShowAddMenuModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold whitespace-nowrap min-h-[42px]"
            >
              <Plus size={15} /> Yeni Ürün Ekle
            </button>
          )}
          {(subTab === 'stock' || subTab === 'drafts') && onStockPurchase && (
            <button
              type="button"
              onClick={() => openPurchaseModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold whitespace-nowrap min-h-[42px]"
            >
              <Plus size={15} /> Mal Alımı &amp; Cari İşle
            </button>
          )}
        </div>
      </div>

      {/* RECIPES & COST TAB */}
      {subTab === 'recipes' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-5 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">Menü Ürünleri &amp; Kârlılık</span>
              <span className="font-mono text-[11px] text-slate-400">{menuItems.length} ürün</span>
            </div>
            <div className="divide-y divide-slate-800/80 max-h-[580px] overflow-y-auto">
              {menuItems.map((item) => {
                const cost = calcMenuCost(item);
                const profit = item.price - cost;
                const margin = item.price > 0 ? Math.round((profit / item.price) * 100) : 0;
                const selected = activeMenu?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMenuId(item.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      selected ? 'bg-orange-500/15' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-bold ${item.soldOut ? 'line-through text-slate-400' : 'text-white'}`}>
                        {item.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.soldOut && (
                          <span className="text-[10px] font-bold text-red-400">Tükendi</span>
                        )}
                        <span className="font-mono text-xs font-bold text-orange-400 tabular-nums">
                          {formatTL(item.price, 0)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                      <span>
                        {item.category} · Maliyet: {formatTL(cost)}
                      </span>
                      <span className={margin >= 55 ? 'text-emerald-400 font-bold' : margin >= 40 ? 'text-orange-300 font-bold' : 'text-red-400 font-bold'}>
                        Marj %{margin}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-7 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            {activeMenu && (() => {
              const unitCost = calcMenuCost(activeMenu);
              const grossProfit = activeMenu.price - unitCost;
              const marginPct = activeMenu.price > 0 ? Math.round((grossProfit / activeMenu.price) * 1000) / 10 : 0;
              return (
                <>
                  <div className="p-5 border-b border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-mono text-orange-400 font-semibold">
                          {activeMenu.code} · {activeMenu.category} · %{activeMenu.vatRate} KDV
                        </span>
                        <h3 className="text-xl font-extrabold text-white mt-0.5 flex items-center gap-2.5 flex-wrap">
                          <span>{activeMenu.name}</span>
                          {activeMenu.soldOut && (
                            <span className="text-xs font-bold text-red-400">· QR Menüde Tükendi</span>
                          )}
                        </h3>
                      </div>

                      <div className="grid grid-cols-3 gap-5 text-right font-mono tabular-nums">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">Maliyet</span>
                          <span className="text-base font-bold text-white">{formatTL(unitCost)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">Satış</span>
                          <span className="text-base font-bold text-orange-400">{formatTL(activeMenu.price)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">Kâr Marjı</span>
                          <span className="text-base font-bold text-emerald-400">%{marginPct}</span>
                        </div>
                      </div>
                    </div>

                    {/* Inline Price & Stock Controls (Zero nested card box) */}
                    <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor="recipe-price-input" className="text-xs font-bold text-slate-300 whitespace-nowrap">
                          Satış Fiyatı (₺):
                        </label>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onUpdateMenuItemPrice(activeMenu.id, Math.max(5, activeMenu.price - 10))}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200"
                          >
                            -10
                          </button>
                          <input
                            id="recipe-price-input"
                            type="number"
                            min="1"
                            step="1"
                            value={activeMenu.price}
                            onChange={(e) => {
                              const nextVal = Number(e.target.value);
                              if (nextVal > 0) onUpdateMenuItemPrice(activeMenu.id, Math.round(nextVal));
                            }}
                            className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-right font-mono font-bold text-xs text-orange-400 tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateMenuItemPrice(activeMenu.id, activeMenu.price + 10)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200"
                          >
                            +10
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleMenuItemSoldOut(activeMenu.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors whitespace-nowrap ${
                            activeMenu.soldOut
                              ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                              : 'bg-red-600/20 hover:bg-red-600/35 border-red-500/60 text-red-300'
                          }`}
                        >
                          {activeMenu.soldOut ? 'Satışa Aç' : 'Tükendi İşaretle'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const fallback = menuItems.find((m) => m.id !== activeMenu.id);
                            onDeleteMenuItem(activeMenu.id);
                            if (fallback) setSelectedMenuId(fallback.id);
                          }}
                          title="Ürünü menüden sil"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-red-600/30 border border-slate-700 hover:border-red-500/50 text-slate-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-900/70 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2.5 px-5 font-semibold">Hammadde</th>
                          <th className="py-2.5 px-3 font-semibold text-right w-32">Miktar</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Birim</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Maliyet</th>
                          <th className="py-2.5 px-3 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {activeMenu.recipe.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 px-5 text-center text-slate-500">
                              Henüz reçete hammaddesi eklenmedi.
                            </td>
                          </tr>
                        ) : (
                          activeMenu.recipe.map((line) => {
                            const ing = ingredients.find((i) => i.id === line.ingredientId);
                            if (!ing) return null;
                            const lineCost = ing.costPerUnit * line.qty;
                            return (
                              <tr key={line.ingredientId} className="hover:bg-slate-900/40">
                                <td className="py-3 px-5">
                                  <p className="font-bold text-white">{ing.name}</p>
                                  <p className="text-[10px] text-slate-500 font-mono">
                                    Depo: {formatQtyWithUnit(ing.currentQty, ing.unit)}
                                  </p>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="number"
                                      min="1"
                                      value={line.qty}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (v > 0) onUpdateRecipeQty(activeMenu.id, line.ingredientId, v);
                                      }}
                                      className="w-16 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-right font-mono text-white"
                                    />
                                    <span className="text-slate-400 w-8 text-left">{ing.unit}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-slate-400 tabular-nums">
                                  {formatTL(ing.costPerUnit)}/{ing.unit}
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-bold text-white tabular-nums">
                                  {formatTL(lineCost)}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => onRemoveRecipeIngredient(activeMenu.id, line.ingredientId)}
                                    className="text-slate-500 hover:text-red-400"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Add Ingredient to Recipe */}
                  <div className="p-4 border-t border-slate-800 bg-slate-900/30 flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Reçeteye Malzeme Ekle</label>
                      <select
                        value={newIngId}
                        onChange={(e) => setNewIngId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      >
                        {ingredients.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} ({i.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-full sm:w-28">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Miktar</label>
                      <input
                        type="number"
                        min="1"
                        value={newIngQty}
                        onChange={(e) => setNewIngQty(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const q = Number(newIngQty);
                        if (newIngId && q > 0) onAddRecipeIngredient(activeMenu.id, newIngId, q);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold min-h-[38px]"
                    >
                      <Plus size={14} /> Ekle
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* KITCHEN STOCK TAB */}
      {subTab === 'stock' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">Mutfak Hammadde Deposu</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Stok alımları tedarikçi carisine borç işlenir ve kasadan ödenir · Güncel Tedarikçi Borcu:{' '}
                <strong className="font-mono text-amber-300">{formatTL(totalSupplierDebt, 0)}</strong>
              </p>
            </div>
            <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className={`px-3 py-1.5 rounded-lg ${
                  stockFilter === 'all' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Tümü ({ingredients.length})
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('critical')}
                className={`px-3 py-1.5 rounded-lg ${
                  stockFilter === 'critical' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Kritik Seviye ({criticalCount})
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Hammadde Kodu / Adı</th>
                  <th className="py-3 px-3 font-semibold text-right">Mevcut Stok</th>
                  <th className="py-3 px-3 font-semibold text-right">Min. Kritik</th>
                  <th className="py-3 px-3 font-semibold">Tedarikçi</th>
                  <th className="py-3 px-3 font-semibold">Durum</th>
                  <th className="py-3 px-4 font-semibold text-right">Alım &amp; Cari İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {visibleIngredients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Kritik seviyenin altında hammadde bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  visibleIngredients.map((ing) => {
                    const isCrit = ing.currentQty < ing.minQty;
                    const addAmt = ing.unit === 'gr' ? 5000 : 30;
                    const quickCost = Math.round(addAmt * ing.costPerUnit);
                    const supDebt =
                      supplierAccounts.find(
                        (s) => s.supplierName.toLowerCase() === ing.supplier.toLowerCase()
                      )?.totalDebt ?? 0;
                    return (
                      <tr key={ing.id} className={isCrit ? 'bg-red-950/25' : 'hover:bg-slate-900/50'}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white">{ing.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {ing.code} · {formatTL(ing.costPerUnit)}/{ing.unit}
                          </div>
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${isCrit ? 'text-red-400' : 'text-emerald-400'}`}>
                          {formatQtyWithUnit(ing.currentQty, ing.unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-400 tabular-nums">
                          {formatQtyWithUnit(ing.minQty, ing.unit)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-slate-200 font-medium">{ing.supplier}</div>
                          {supDebt > 0 && (
                            <div className="text-[10px] font-mono text-amber-400">
                              Cari Borç: {formatTL(supDebt, 0)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {isCrit ? (
                            <span className="inline-flex items-center gap-1 text-red-400 font-bold">
                              <AlertTriangle size={12} /> Kritik Seviye
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-semibold">Yeterli</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {onStockPurchase && (
                              <button
                                type="button"
                                onClick={() => openPurchaseModal(ing)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 font-bold"
                              >
                                Alım Gir
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onRestockIngredient(ing.id, addAmt)}
                              title={`+${formatQtyWithUnit(addAmt, ing.unit)} al ve cariye ${formatTL(quickCost, 0)} borç işle`}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                            >
                              + {formatQtyWithUnit(addAmt, ing.unit)}
                            </button>
                            {isCrit && (
                              <button
                                type="button"
                                onClick={() => onCreateSupplierDraft(ing.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold"
                              >
                                Taslak
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WASTE & STOCK COUNT TAB */}
      {subTab === 'waste' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSubmitWaste}
            className="xl:col-span-4 bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <ClipboardList size={17} className="text-orange-400" />
              <h3 className="text-sm font-extrabold text-white">Fire / Sayım Kaydı</h3>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Hammadde</label>
              <select
                value={wasteIngId}
                onChange={(e) => setWasteIngId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Stok: {formatQtyWithUnit(i.currentQty, i.unit)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">İşlem Türü / Neden</label>
              <select
                value={wasteReason}
                onChange={(e) => setWasteReason(e.target.value as WasteLogEntry['reason'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                {WASTE_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Miktar ({ingredients.find((i) => i.id === wasteIngId)?.unit ?? 'birim'})
              </label>
              <input
                type="number"
                min="1"
                required
                value={wasteQty}
                onChange={(e) => setWasteQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Açıklama / Not</label>
              <input
                value={wasteNote}
                onChange={(e) => setWasteNote(e.target.value)}
                placeholder="Örn: Akşam vardiya sayımı"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold transition-colors"
            >
              {wasteReason === 'Sayım Fazlası' ? 'Stoğa Fazla Ekle' : 'Stoktan Düş & Kaydet'}
            </button>
          </form>

          <div className="xl:col-span-8 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">Fire &amp; Sayım Geçmişi</h3>
              <span className="font-mono text-xs font-extrabold text-red-400 tabular-nums">
                Toplam Maliyet: {formatTL(totalWasteLoss)}
              </span>
            </div>

            {wasteLogs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <ClipboardList size={28} className="text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-white">Henüz Fire veya Sayım Kaydı Yok</p>
                <p className="text-xs text-slate-400">Sol formdan fire, personel yemeği veya sayım düzeltmesi girebilirsiniz.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Tarih</th>
                      <th className="py-3 px-3 font-semibold">Hammadde</th>
                      <th className="py-3 px-3 font-semibold">Tür</th>
                      <th className="py-3 px-3 font-semibold text-right">Miktar</th>
                      <th className="py-3 px-4 font-semibold text-right">Maliyet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {wasteLogs.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-900/50">
                        <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">{w.date}</td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-white">{w.ingredientName}</div>
                          {w.note && <div className="text-[10px] text-slate-400">{w.note}</div>}
                        </td>
                        <td className="py-3 px-3">
                          <span className={w.reason === 'Sayım Fazlası' ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                            {w.reason}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                          {w.reason === 'Sayım Fazlası' ? '+' : '-'}{formatQtyWithUnit(w.qty, w.unit)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-orange-300">
                          {formatTL(w.estimatedLoss)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUPPLIER DRAFTS & PURCHASE LEDGER TAB */}
      {subTab === 'drafts' && (
        <div className="space-y-5">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            {supplierDrafts.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <ShoppingCart size={28} className="text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-white">Henüz Tedarikçi Sipariş Taslağı Yok</p>
                <p className="text-xs text-slate-400">
                  Mutfak Deposu sekmesinde kritik seviyenin altındaki malzemeler için taslak oluşturabilir veya üstteki butondan doğrudan cari alım girebilirsiniz.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Taslak No</th>
                      <th className="py-3 px-3 font-semibold">Hammadde</th>
                      <th className="py-3 px-3 font-semibold">Tedarikçi</th>
                      <th className="py-3 px-3 font-semibold text-right">Miktar</th>
                      <th className="py-3 px-3 font-semibold text-right">Tahmini Tutar</th>
                      <th className="py-3 px-3 font-semibold">Durum</th>
                      <th className="py-3 px-4 font-semibold text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {supplierDrafts.map((dr) => (
                      <tr key={dr.id}>
                        <td className="py-3 px-4 font-mono text-orange-400 font-semibold">{dr.draftNo}</td>
                        <td className="py-3 px-3 font-bold text-white">{dr.ingredientName}</td>
                        <td className="py-3 px-3 text-slate-300">{dr.supplier}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {formatQtyWithUnit(dr.orderQty, dr.unit)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-white tabular-nums">
                          {formatTL(dr.estimatedCost, 0)}
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          <span className={dr.status === 'Teslim Alındı' ? 'text-emerald-400' : dr.status === 'Sipariş Verildi' ? 'text-blue-400' : 'text-orange-400'}>
                            {dr.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {dr.status === 'Taslak' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceDraftStatus(dr.id, 'Sipariş Verildi')}
                              className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-bold"
                            >
                              Tedarikçiye İlet
                            </button>
                          )}
                          {dr.status === 'Sipariş Verildi' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceDraftStatus(dr.id, 'Teslim Alındı')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            >
                              Teslim Al (Stoğa + Cariye İşle)
                            </button>
                          )}
                          {dr.status === 'Teslim Alındı' && (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                              <CheckCircle2 size={13} /> Tamamlandı
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {supplierLedger.length > 0 && (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">Son Mal Alımları &amp; Cari Hareketler</h3>
                <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                  Toplam Borç: {formatTL(totalSupplierDebt, 0)}
                </span>
              </div>
              <div className="divide-y divide-slate-800/80 px-4 text-xs max-h-64 overflow-y-auto">
                {supplierLedger.slice(0, 10).map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] text-orange-400 font-bold">{entry.docNo}</span>
                        <span className="font-bold text-white">{entry.supplierName}</span>
                        <span className={entry.type === 'Alım (Borç)' ? 'text-amber-300 font-semibold' : 'text-emerald-400 font-semibold'}>
                          · {entry.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {entry.description} · {entry.date}
                      </p>
                    </div>
                    <span className={`font-mono font-bold tabular-nums shrink-0 ${entry.type === 'Alım (Borç)' ? 'text-amber-300' : 'text-emerald-400'}`}>
                      {entry.type === 'Alım (Borç)' ? '+' : '-'}{formatTL(entry.amount, 0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADD MENU ITEM MODAL */}
      {showAddMenuModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMenuItem}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Plus size={17} className="text-orange-400" /> Yeni Menü Ürünü Ekle
              </h3>
              <button
                type="button"
                onClick={() => setShowAddMenuModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Ürün Adı *</label>
                <input
                  required
                  value={menuName}
                  onChange={(e) => setMenuName(e.target.value)}
                  placeholder="Örn: Fıstıklı Baklava"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Kategori</label>
                  <select
                    value={menuCategory}
                    onChange={(e) => setMenuCategory(e.target.value as MenuCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Satış Fiyatı (₺) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={menuPrice}
                    onChange={(e) => setMenuPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-orange-400 font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">KDV Oranı</label>
                <select
                  value={menuVatRate}
                  onChange={(e) => setMenuVatRate(Number(e.target.value) as 1 | 10 | 20)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                >
                  <option value={1}>%1 KDV</option>
                  <option value={10}>%10 KDV</option>
                  <option value={20}>%20 KDV</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Kısa Açıklama</label>
                <textarea
                  rows={2}
                  value={menuDescription}
                  onChange={(e) => setMenuDescription(e.target.value)}
                  placeholder="QR menü ve kioskta görünecek kısa bilgi"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-950/60 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddMenuModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold"
              >
                Menüye Ekle
              </button>
            </div>
          </form>
        </div>
      )}

      {/* STOCK PURCHASE & SUPPLIER CARI MODAL */}
      {showPurchaseModal && onStockPurchase && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const qtyNum = Number(buyQty);
              const costNum = Number(buyTotalCost);
              if (!buyIngId || !(qtyNum > 0) || costNum < 0) return;
              onStockPurchase({
                ingredientId: buyIngId,
                addQty: qtyNum,
                totalCost: costNum,
                supplierName: buySupplierName.trim() || 'Genel Tedarikçi',
                docNo: buyDocNo.trim() || undefined,
                paymentMode: buyPaymentMode,
                cashMethod: buyPaymentMode === 'cash' ? buyCashMethod : undefined,
                note: buyNote.trim() || undefined,
              });
              setShowPurchaseModal(false);
            }}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                Stok Mal Alımı &amp; Tedarikçi Carisi
              </h3>
              <button
                type="button"
                onClick={() => setShowPurchaseModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Hammadde *</label>
                <select
                  value={buyIngId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setBuyIngId(nextId);
                    const target = ingredients.find((i) => i.id === nextId);
                    if (target) {
                      const defQty = target.unit === 'gr' ? 5000 : 30;
                      setBuyQty(String(defQty));
                      setBuyTotalCost(String(Math.round(defQty * target.costPerUnit)));
                      setBuySupplierName(target.supplier);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                >
                  {ingredients.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} (Mevcut: {formatQtyWithUnit(i.currentQty, i.unit)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Tedarikçi Firma *</label>
                  <input
                    required
                    value={buySupplierName}
                    onChange={(e) => setBuySupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">İrsaliye / Fatura No</label>
                  <input
                    value={buyDocNo}
                    onChange={(e) => setBuyDocNo(e.target.value)}
                    placeholder="Örn: IRS-2026-415"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Alınan Miktar ({ingredients.find((i) => i.id === buyIngId)?.unit ?? 'birim'}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={buyQty}
                    onChange={(e) => {
                      setBuyQty(e.target.value);
                      const ing = ingredients.find((i) => i.id === buyIngId);
                      const q = Number(e.target.value);
                      if (ing && q > 0) {
                        setBuyTotalCost(String(Math.round(q * ing.costPerUnit)));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Fatura Toplamı (₺) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={buyTotalCost}
                    onChange={(e) => setBuyTotalCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono font-bold text-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1.5">Alım / Ödeme Şekli</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBuyPaymentMode('cari')}
                    className={`py-2.5 px-3 rounded-xl border text-left transition-colors ${
                      buyPaymentMode === 'cari'
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <p className="font-extrabold">Tedarikçiye Cari İşle</p>
                    <p className="text-[10px] opacity-80">Borç olarak kasaya düşer</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyPaymentMode('cash')}
                    className={`py-2.5 px-3 rounded-xl border text-left transition-colors ${
                      buyPaymentMode === 'cash'
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <p className="font-extrabold">Peşin Kasadan Öde</p>
                    <p className="text-[10px] opacity-80">Alım anında borç kapanır</p>
                  </button>
                </div>
              </div>

              {buyPaymentMode === 'cash' && (
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Kasa Ödeme Kanalı</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Nakit', 'Banka / Havale', 'Kredi Kartı'] as SupplierPaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBuyCashMethod(m)}
                        className={`py-2 px-2 rounded-lg border text-[11px] font-bold ${
                          buyCashMethod === m
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Açıklama / Not</label>
                <input
                  value={buyNote}
                  onChange={(e) => setBuyNote(e.target.value)}
                  placeholder="Örn: Haftalık et sevkiyatı"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-950/60 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPurchaseModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
              >
                {buyPaymentMode === 'cari'
                  ? 'Stoğa Ekle & Cari Borç İşle'
                  : 'Stoğa Ekle & Peşin Öde'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
