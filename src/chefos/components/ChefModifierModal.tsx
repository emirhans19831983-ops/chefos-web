/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { MenuItem } from '../types/chefos';
import { formatTL } from '../utils/formatters';

interface ChefModifierModalProps {
  item: MenuItem;
  onCancel: () => void;
  onConfirm: (payload: {
    item: MenuItem;
    qty: number;
    selectedOptions: string[];
    extraUnitPrice: number;
    finalUnitPrice: number;
  }) => void;
}

export const ChefModifierModal: React.FC<ChefModifierModalProps> = ({
  item,
  onCancel,
  onConfirm,
}) => {
  const groups = useMemo(() => item.modifierGroups ?? [], [item.modifierGroups]);
  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    groups.forEach((g) => {
      initial[g.id] = [];
    });
    return initial;
  });
  const [qty, setQty] = useState(1);

  const toggleOption = (groupId: string, optionLabel: string, multiSelect?: boolean) => {
    setSelections((prev) => {
      const current = prev[groupId] ?? [];
      if (multiSelect) {
        return {
          ...prev,
          [groupId]: current.includes(optionLabel)
            ? current.filter((l) => l !== optionLabel)
            : [...current, optionLabel],
        };
      }
      return {
        ...prev,
        [groupId]: current.includes(optionLabel) ? [] : [optionLabel],
      };
    });
  };

  const missingRequired = useMemo(
    () => groups.filter((g) => g.required && (selections[g.id]?.length ?? 0) === 0),
    [groups, selections]
  );

  const { extraUnitPrice, selectedOptions } = useMemo(() => {
    let extra = 0;
    const labels: string[] = [];
    groups.forEach((g) => {
      const chosen = selections[g.id] ?? [];
      chosen.forEach((optLabel) => {
        if (optLabel === 'İçeceksiz') return;
        const def = g.options.find((o) => o.label === optLabel);
        if (def) {
          extra += def.extraPrice;
          labels.push(
            def.extraPrice > 0 ? `${def.label} (+${def.extraPrice} ₺)` : def.label
          );
        }
      });
    });
    return { extraUnitPrice: extra, selectedOptions: labels };
  }, [groups, selections]);

  const finalUnitPrice = item.price + extraUnitPrice;
  const totalPrice = finalUnitPrice * qty;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-slate-950/60">
          <div>
            <span className="text-[11px] font-semibold text-orange-400">
              {item.category} · Özellik &amp; Ekstra Seçimi
            </span>
            <h3 className="text-lg font-extrabold text-white mt-0.5">{item.name}</h3>
            <p className="text-xs font-mono text-slate-400 tabular-nums">
              Taban Fiyat: {formatTL(item.price, 0)}
              {extraUnitPrice > 0 ? ` + Ekstra: ${formatTL(extraUnitPrice, 0)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            aria-label="Kapat"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {groups.map((group) => {
            const chosen = selections[group.id] ?? [];
            const isMissing = group.required && chosen.length === 0;
            return (
              <div key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-white">{group.title}</span>
                  <span
                    className={`text-[11px] font-bold ${
                      isMissing
                        ? 'text-red-400'
                        : group.required
                        ? 'text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {group.required
                      ? isMissing
                        ? 'Zorunlu seçim'
                        : 'Seçildi'
                      : group.multiSelect
                      ? 'Çoklu / İsteğe bağlı'
                      : 'İsteğe bağlı'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {group.options.map((opt) => {
                    const active = chosen.includes(opt.label);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => toggleOption(group.id, opt.label, group.multiSelect)}
                        className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-orange-500/20 border-orange-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-left">
                          <span
                            className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-orange-500 border-orange-400 text-white'
                                : 'border-slate-600'
                            }`}
                          >
                            {active && <Check size={11} />}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-orange-300 tabular-nums shrink-0">
                          {opt.extraPrice > 0 ? `+${opt.extraPrice} ₺` : 'Ücretsiz'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/70 space-y-2.5">
          {missingRequired.length > 0 && (
            <p className="text-xs font-semibold text-red-400 text-center">
              Devam etmek için lütfen seçiniz: {missingRequired.map((g) => g.title).join(', ')}
            </p>
          )}
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-1 gap-1.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                aria-label="Azalt"
              >
                <Minus size={15} />
              </button>
              <span className="w-7 text-center font-mono text-sm font-extrabold text-white tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="w-10 h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                aria-label="Artır"
              >
                <Plus size={15} />
              </button>
            </div>
            <button
              type="button"
              disabled={missingRequired.length > 0}
              onClick={() =>
                onConfirm({
                  item,
                  qty,
                  selectedOptions,
                  extraUnitPrice,
                  finalUnitPrice,
                })
              }
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Siparişe Ekle</span>
              <span className="font-mono tabular-nums">{formatTL(totalPrice, 0)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
