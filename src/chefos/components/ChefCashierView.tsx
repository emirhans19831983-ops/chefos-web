/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Banknote,
  BellRing,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Gift,
  MonitorSmartphone,
  Percent,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Sparkles,
  Split,
  Wallet,
  X,
} from 'lucide-react';
import { COMPLIMENTARY_REASONS } from '../data/chefosData';
import {
  ClosedCheck,
  ComplimentaryReason,
  MealCardBrand,
  OpenAccountDebt,
  PaymentBreakdown,
  RestaurantTable,
  SupplierAccount,
  SupplierLedgerEntry,
  SupplierPaymentMethod,
} from '../types/chefos';
import { formatTL } from '../utils/formatters';
import { getMenuItemImage } from '../utils/menuMedia';

interface ChefCashierViewProps {
  tables: RestaurantTable[];
  closedChecks: ClosedCheck[];
  openAccounts: OpenAccountDebt[];
  supplierAccounts?: SupplierAccount[];
  supplierLedger?: SupplierLedgerEntry[];
  selectedTableId: string;
  branchLabel: string;
  initialSplitHint?: number | null;
  onSelectTable: (id: string) => void;
  onSetItemComplimentary: (
    tableId: string,
    itemId: string,
    reason?: ComplimentaryReason
  ) => void;
  onCloseTableCheck: (payload: {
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
  }) => ClosedCheck | null;
  onCollectOpenAccount: (accountId: string, amount: number, method: 'Nakit' | 'POS') => void;
  onPaySupplierDebt?: (
    supplierId: string,
    amount: number,
    method: SupplierPaymentMethod,
    note?: string
  ) => void;
  onTopUpWallet: (accountId: string, amount: number) => void;
  onCreateWalletCustomer: (name: string, phone: string, initialBalance: number) => void;
  onIssueEDocumentForTable?: (payload: {
    tableId: string;
    docType: 'e-Adisyon' | 'e-Fatura Taslağı';
    discountAmount: number;
    complimentaryAmount: number;
    serviceFee?: number;
    taxId?: string;
    companyName?: string;
  }) => {
    docNo: string;
    total: number;
    items: { name: string; qty: number; total: number }[];
  } | null;
  onDismissWaiterCall?: (tableId: string) => void;
  isOffline: boolean;
}

type CashierViewTab = 'checkout' | 'accounts' | 'closed';
type PayChannel = 'cash' | 'pos' | 'qr' | 'meal' | 'wallet' | 'openAcc';
type AdjustmentTab = 'none' | 'discount' | 'extras' | 'comp';

const SAMPLE_COMPANIES = [
  { name: 'Yılmaz Makina Sanayi Ltd.', taxId: '9820415512' },
  { name: 'Kuzey Lojistik A.Ş.', taxId: '6140298831' },
  { name: 'Anadolu Bilişim Teknolojileri', taxId: '3051184420' },
];

export const ChefCashierView: React.FC<ChefCashierViewProps> = ({
  tables,
  closedChecks,
  openAccounts,
  supplierAccounts = [],
  supplierLedger = [],
  selectedTableId,
  branchLabel,
  initialSplitHint,
  onSelectTable,
  onSetItemComplimentary,
  onCloseTableCheck,
  onCollectOpenAccount,
  onPaySupplierDebt,
  onTopUpWallet,
  onCreateWalletCustomer,
  onIssueEDocumentForTable,
  onDismissWaiterCall,
  isOffline,
}) => {
  const openTables = useMemo(
    () =>
      tables
        .filter((t) => t.status !== 'empty' && t.items.length > 0)
        .sort((a, b) => {
          const aUrgent = a.status === 'bill_requested' || a.waiterCallActive ? 1 : 0;
          const bUrgent = b.status === 'bill_requested' || b.waiterCallActive ? 1 : 0;
          return bUrgent - aUrgent;
        }),
    [tables]
  );

  const urgentQrTables = useMemo(
    () => openTables.filter((t) => t.status === 'bill_requested' || t.waiterCallActive),
    [openTables]
  );

  const activeTable = useMemo(() => {
    const picked = openTables.find((t) => t.id === selectedTableId);
    return picked ?? openTables[0] ?? null;
  }, [openTables, selectedTableId]);

  const [viewTab, setViewTab] = useState<CashierViewTab>('checkout');
  const [payMode, setPayMode] = useState<'quick' | 'split'>('quick');
  const [quickChannel, setQuickChannel] = useState<PayChannel>('pos');
  const [cashTenderedInput, setCashTenderedInput] = useState('');
  const [activeAdjustment, setActiveAdjustment] = useState<AdjustmentTab>('none');

  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [fullCompReason, setFullCompReason] = useState<ComplimentaryReason | ''>('');
  const [compReasonPicker, setCompReasonPicker] = useState<ComplimentaryReason>('Müşteri Memnuniyeti');

  const [cashInput, setCashInput] = useState('');
  const [posInput, setPosInput] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [mealInput, setMealInput] = useState('');
  const [mealBrand, setMealBrand] = useState<MealCardBrand>('Multinet');
  const [openAccInput, setOpenAccInput] = useState('');
  const [openAccName, setOpenAccName] = useState(openAccounts[0]?.customerName ?? 'Ahmet Bey - Yan Esnaf');
  const [tipInput, setTipInput] = useState('');
  const [serviceFeeInput, setServiceFeeInput] = useState('');
  const [selectedPayItemIds, setSelectedPayItemIds] = useState<string[]>([]);

  const walletHolders = useMemo(
    () => openAccounts.filter((a) => (a.walletBalance ?? 0) > 0 || Boolean(a.cardCode)),
    [openAccounts]
  );
  const [walletInput, setWalletInput] = useState('');
  const [selectedWalletId, setSelectedWalletId] = useState<string>(
    walletHolders[0]?.id ?? openAccounts[0]?.id ?? ''
  );

  const [showCustomerDisplay, setShowCustomerDisplay] = useState(false);
  const [accountsSubTab, setAccountsSubTab] = useState<'suppliers' | 'customers'>('suppliers');
  const [supplierPayTarget, setSupplierPayTarget] = useState<SupplierAccount | null>(null);
  const [supplierPayAmount, setSupplierPayAmount] = useState('');
  const [supplierPayMethod, setSupplierPayMethod] = useState<SupplierPaymentMethod>('Nakit');
  const [supplierPayNote, setSupplierPayNote] = useState('');

  const [topUpTarget, setTopUpTarget] = useState<OpenAccountDebt | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('2000');
  const [showNewWalletModal, setShowNewWalletModal] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [newWalletPhone, setNewWalletPhone] = useState('');
  const [newWalletBalance, setNewWalletBalance] = useState('2000');

  const supplierTotals = useMemo(
    () =>
      supplierAccounts.reduce(
        (acc, sa) => ({
          debt: acc.debt + sa.totalDebt,
          purchased: acc.purchased + sa.totalPurchased,
          paid: acc.paid + sa.totalPaid,
          debtorCount: acc.debtorCount + (sa.totalDebt > 0 ? 1 : 0),
        }),
        { debt: 0, purchased: 0, paid: 0, debtorCount: 0 }
      ),
    [supplierAccounts]
  );

  const [showEFaturaModal, setShowEFaturaModal] = useState(false);
  const [taxIdInput, setTaxIdInput] = useState('');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [receiptPreview, setReceiptPreview] = useState<{
    title: string;
    docNo: string;
    sourceName: string;
    total: number;
    items: { name: string; qty: number; total: number }[];
    serviceFee?: number;
    tipAmount?: number;
    walletCustomerName?: string;
    walletRemainingBalance?: number;
    taxId?: string;
    companyName?: string;
    note?: string;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDiscountValue('');
    setFullCompReason('');
    setCashInput('');
    setPosInput('');
    setQrInput('');
    setMealInput('');
    setOpenAccInput('');
    setWalletInput('');
    setTipInput('');
    setServiceFeeInput('');
    setCashTenderedInput('');
    setSelectedPayItemIds([]);
    setActiveAdjustment('none');
    setPayMode(initialSplitHint && initialSplitHint > 1 ? 'split' : 'quick');
    setError(null);
  }, [activeTable?.id, initialSplitHint]);

  const isPartialSelection = Boolean(
    activeTable &&
      selectedPayItemIds.length > 0 &&
      selectedPayItemIds.length < activeTable.items.length
  );

  const togglePayItemId = (itemId: string) => {
    setSelectedPayItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const parseNum = (s: string) => Math.max(0, parseFloat(s.replace(',', '.')) || 0);

  const financials = useMemo(() => {
    if (!activeTable) {
      return {
        rawSubtotal: 0,
        itemCompAmount: 0,
        discountAmount: 0,
        totalCompAmount: 0,
        serviceFee: 0,
        tipAmount: 0,
        payable: 0,
      };
    }
    const itemsScope = isPartialSelection
      ? activeTable.items.filter((i) => selectedPayItemIds.includes(i.id))
      : activeTable.items;

    const rawSubtotal = itemsScope.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const itemCompAmount = itemsScope.reduce(
      (s, i) => (i.complimentaryReason ? s + i.qty * i.unitPrice : s),
      0
    );
    const afterItemComp = Math.max(0, rawSubtotal - itemCompAmount);
    const parsedDisc = Math.max(0, parseFloat(discountValue.replace(',', '.')) || 0);
    const discountAmount = fullCompReason
      ? 0
      : discountType === 'percent'
      ? Math.round(afterItemComp * Math.min(100, parsedDisc) * 1) / 100
      : Math.min(afterItemComp, parsedDisc);
    const totalCompAmount = fullCompReason ? rawSubtotal : itemCompAmount;
    const serviceFee = parseNum(serviceFeeInput);
    const tipAmount = parseNum(tipInput);
    const basePayable = fullCompReason
      ? 0
      : Math.max(0, Math.round((afterItemComp - discountAmount) * 100) / 100);
    const payable = Math.round((basePayable + serviceFee + tipAmount) * 100) / 100;
    return {
      rawSubtotal,
      itemCompAmount,
      discountAmount,
      totalCompAmount,
      serviceFee,
      tipAmount,
      payable,
    };
  }, [
    activeTable,
    isPartialSelection,
    selectedPayItemIds,
    discountType,
    discountValue,
    fullCompReason,
    serviceFeeInput,
    tipInput,
  ]);

  const cash = parseNum(cashInput);
  const pos = parseNum(posInput);
  const qrAmt = parseNum(qrInput);
  const meal = parseNum(mealInput);
  const openAcc = parseNum(openAccInput);
  const walletAmt = parseNum(walletInput);
  const selectedWallet = openAccounts.find((a) => a.id === selectedWalletId) ?? openAccounts[0];

  const allocated = Math.round((cash + pos + qrAmt + meal + openAcc + walletAmt) * 100) / 100;
  const remaining = Math.round((financials.payable - allocated) * 100) / 100;

  const cashTendered = parseNum(cashTenderedInput);
  const cashChangeDue = cashTendered > financials.payable ? cashTendered - financials.payable : 0;

  const resetInputsAfterClose = () => {
    setSelectedPayItemIds([]);
    setTipInput('');
    setServiceFeeInput('');
    setCashInput('');
    setPosInput('');
    setQrInput('');
    setMealInput('');
    setOpenAccInput('');
    setWalletInput('');
    setCashTenderedInput('');
    setDiscountValue('');
    setFullCompReason('');
    setActiveAdjustment('none');
    setError(null);
  };

  const setSingleChannel = (channel: PayChannel) => {
    const val = financials.payable > 0 ? String(financials.payable) : '';
    setCashInput(channel === 'cash' ? val : '');
    setPosInput(channel === 'pos' ? val : '');
    setQrInput(channel === 'qr' ? val : '');
    setMealInput(channel === 'meal' ? val : '');
    setOpenAccInput(channel === 'openAcc' ? val : '');
    setWalletInput(channel === 'wallet' ? val : '');
    setError(null);
  };

  const handleAssignRemaining = (channel: PayChannel) => {
    const current =
      channel === 'cash'
        ? cash
        : channel === 'pos'
        ? pos
        : channel === 'qr'
        ? qrAmt
        : channel === 'meal'
        ? meal
        : channel === 'openAcc'
        ? openAcc
        : walletAmt;
    const nextVal = Math.max(0, Math.round((remaining + current) * 100) / 100);
    const str = nextVal > 0 ? String(nextVal) : '';
    if (channel === 'cash') setCashInput(str);
    if (channel === 'pos') setPosInput(str);
    if (channel === 'qr') setQrInput(str);
    if (channel === 'meal') setMealInput(str);
    if (channel === 'openAcc') setOpenAccInput(str);
    if (channel === 'wallet') setWalletInput(str);
    setError(null);
  };

  const handleCloseCheck = (eDocType?: 'e-Adisyon') => {
    if (!activeTable) return;

    let finalCash = cash;
    let finalPos = pos;
    let finalQr = qrAmt;
    let finalMeal = meal;
    let finalOpenAcc = openAcc;
    let finalWalletAmt = walletAmt;

    if (payMode === 'quick') {
      const amt = financials.payable;
      finalCash = quickChannel === 'cash' ? amt : 0;
      finalPos = quickChannel === 'pos' ? amt : 0;
      finalQr = quickChannel === 'qr' ? amt : 0;
      finalMeal = quickChannel === 'meal' ? amt : 0;
      finalOpenAcc = quickChannel === 'openAcc' ? amt : 0;
      finalWalletAmt = quickChannel === 'wallet' ? amt : 0;
    } else if (financials.payable > 0 && Math.abs(remaining) > 0.5) {
      setError(
        remaining > 0
          ? `Eksik ödeme: ${formatTL(remaining)} daha dağıtmalısınız.`
          : `Fazla ödeme: ${formatTL(Math.abs(remaining))} azaltmalısınız.`
      );
      return;
    }

    if (finalWalletAmt > 0) {
      const avail = selectedWallet?.walletBalance ?? 0;
      if (!selectedWallet || finalWalletAmt > avail) {
        setError(
          `Seçili cüzdan kartında yetersiz bakiye! Mevcut: ${formatTL(avail)}.`
        );
        return;
      }
    }

    const scopeItems = isPartialSelection
      ? activeTable.items.filter((i) => selectedPayItemIds.includes(i.id))
      : activeTable.items;

    const lineSnapshot = scopeItems
      .filter((i) => !i.complimentaryReason)
      .map((i) => ({ name: i.name, qty: i.qty, total: i.qty * i.unitPrice }));

    const nextWalletRemaining =
      finalWalletAmt > 0 && selectedWallet
        ? Math.max(0, Math.round(((selectedWallet.walletBalance ?? 0) - finalWalletAmt) * 100) / 100)
        : undefined;

    const closed = onCloseTableCheck({
      tableId: activeTable.id,
      discountAmount: financials.discountAmount,
      complimentaryAmount: financials.totalCompAmount,
      complimentaryReason: fullCompReason || undefined,
      eDocumentType: eDocType,
      tipAmount: financials.tipAmount,
      serviceFee: financials.serviceFee,
      paidItemIds: isPartialSelection ? selectedPayItemIds : undefined,
      qrSourceLabel:
        payMode === 'quick' && quickChannel === 'qr'
          ? `${activeTable.name} · Masada QR Ödeme`
          : undefined,
      payments: {
        cash: finalCash,
        pos: finalPos,
        qrAmount: finalQr > 0 ? finalQr : undefined,
        mealCard: finalMeal,
        mealCardBrand: mealBrand,
        openAccount: finalOpenAcc,
        openAccountName: finalOpenAcc > 0 ? openAccName.trim() || 'Ahmet Bey - Yan Esnaf' : undefined,
        walletAmount: finalWalletAmt > 0 ? finalWalletAmt : undefined,
        walletCustomerId: finalWalletAmt > 0 ? selectedWallet?.id : undefined,
        walletCustomerName: finalWalletAmt > 0 ? selectedWallet?.customerName : undefined,
        walletRemainingBalance: nextWalletRemaining,
      },
    });

    resetInputsAfterClose();

    if (closed && (finalWalletAmt > 0 || finalQr > 0 || eDocType)) {
      setReceiptPreview({
        title: eDocType
          ? 'e-Adisyon Bilgilendirme Fişi'
          : finalQr > 0
          ? 'QR Kod Temassız Tahsilat Fişi'
          : 'Cüzdan Kartı Tahsilat Fişi',
        docNo: closed.eDocumentNo || closed.checkNo,
        sourceName: closed.sourceName,
        total: closed.total,
        items: lineSnapshot,
        serviceFee: closed.serviceFee,
        tipAmount: closed.tipAmount,
        walletCustomerName: closed.payments.walletCustomerName,
        walletRemainingBalance: closed.payments.walletRemainingBalance,
        note: closed.payments.walletAmount
          ? `Ön ödemeli cüzdan kartından ${formatTL(closed.payments.walletAmount)} düşüldü.`
          : finalQr > 0
          ? 'Masadaki QR kod üzerinden temassız tahsil edildi ve Z Raporuna aktarıldı.'
          : 'Mali değeri olan dijital e-Adisyon muhasebe havuzuna eklendi.',
      });
    }
  };

  const handleQuickEAdisyon = () => {
    if (!activeTable || !onIssueEDocumentForTable) return;
    const res = onIssueEDocumentForTable({
      tableId: activeTable.id,
      docType: 'e-Adisyon',
      discountAmount: financials.discountAmount,
      complimentaryAmount: financials.totalCompAmount,
      serviceFee: financials.serviceFee,
    });
    if (res) {
      setReceiptPreview({
        title: 'e-Adisyon Oluşturuldu',
        docNo: res.docNo,
        sourceName: activeTable.name,
        total: res.total,
        items: res.items,
        serviceFee: financials.serviceFee > 0 ? financials.serviceFee : undefined,
        note: 'GİB standartlarında dijital e-Adisyon belgesi düzenlenip muhasebe havuzuna kaydedildi.',
      });
    }
  };

  const handleSubmitEFatura = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTable || !onIssueEDocumentForTable) return;
    const cleanTax = taxIdInput.trim();
    const cleanComp = companyNameInput.trim();
    if (cleanTax.length < 10 || !cleanComp) return;

    const res = onIssueEDocumentForTable({
      tableId: activeTable.id,
      docType: 'e-Fatura Taslağı',
      discountAmount: financials.discountAmount,
      complimentaryAmount: financials.totalCompAmount,
      serviceFee: financials.serviceFee,
      taxId: cleanTax,
      companyName: cleanComp,
    });
    setShowEFaturaModal(false);
    setTaxIdInput('');
    setCompanyNameInput('');
    if (res) {
      setReceiptPreview({
        title: 'Kurumsal e-Fatura Taslağı Hazır',
        docNo: res.docNo,
        sourceName: activeTable.name,
        total: res.total,
        items: res.items,
        taxId: cleanTax,
        companyName: cleanComp,
        note: 'Z Raporu & Muhasebe Köprüsü ekranından Logo/Mikro/Zirve/Paraşüt olarak indirebilirsiniz.',
      });
    }
  };

  const quickMethodCards: {
    id: PayChannel;
    label: string;
    sub: string;
    icon: React.ReactNode;
    accentCls: string;
  }[] = [
    {
      id: 'pos',
      label: 'Kredi Kartı',
      sub: 'POS Temassız / Çip',
      icon: <CreditCard size={20} />,
      accentCls: 'border-blue-500 bg-blue-600/15 text-blue-300',
    },
    {
      id: 'cash',
      label: 'Nakit',
      sub: 'Kasa Para Üstü Hesaplı',
      icon: <Banknote size={20} />,
      accentCls: 'border-emerald-500 bg-emerald-600/15 text-emerald-300',
    },
    {
      id: 'qr',
      label: 'Masada QR Öde',
      sub: 'Dinamik QR / Cüzdan',
      icon: <QrCode size={20} />,
      accentCls: 'border-indigo-500 bg-indigo-600/15 text-indigo-300',
    },
    {
      id: 'meal',
      label: 'Yemek Kartı',
      sub: mealBrand,
      icon: <Wallet size={20} />,
      accentCls: 'border-orange-500 bg-orange-600/15 text-orange-300',
    },
    {
      id: 'wallet',
      label: 'Müşteri Cüzdan',
      sub: selectedWallet ? formatTL(selectedWallet.walletBalance ?? 0, 0) : 'Ön Ödemeli',
      icon: <Sparkles size={20} />,
      accentCls: 'border-teal-500 bg-teal-600/15 text-teal-300',
    },
    {
      id: 'openAcc',
      label: 'Açık Hesap',
      sub: 'Cari / Veresiye',
      icon: <BookOpen size={20} />,
      accentCls: 'border-purple-500 bg-purple-600/15 text-purple-300',
    },
  ];

  const activeTipPct =
    financials.rawSubtotal > 0 && financials.tipAmount > 0
      ? Math.round((financials.tipAmount / financials.rawSubtotal) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Segmented Sub-Views + Customer Display */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">Kasa &amp; Tahsilat</h2>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewTab('checkout')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                viewTab === 'checkout'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Tahsilat ({openTables.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('accounts')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                viewTab === 'accounts'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cari &amp; Tedarikçi ({supplierTotals.debtorCount + openAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('closed')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                viewTab === 'closed'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Kapanan Fişler ({closedChecks.length})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomerDisplay(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold whitespace-nowrap min-h-[42px]"
        >
          <MonitorSmartphone size={16} className="text-orange-400" /> Müşteri Ekranı &amp; QR
        </button>
      </div>

      {/* Urgent Table Alert Strip (Compact single-line) */}
      {urgentQrTables.length > 0 && viewTab === 'checkout' && (
        <div className="px-4 py-2.5 rounded-xl bg-orange-950/50 border border-orange-500/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-orange-100">
            <BellRing size={15} className="text-orange-400 shrink-0" />
            <span className="font-semibold">
              Öncelikli Masa:{' '}
              {urgentQrTables
                .map(
                  (ut) =>
                    `${ut.name} (${ut.status === 'bill_requested' ? 'Hesap İstendi' : 'Garson Çağrısı'})`
                )
                .join(' · ')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {urgentQrTables.slice(0, 3).map((ut) => (
              <button
                key={`jump-${ut.id}`}
                type="button"
                onClick={() => onSelectTable(ut.id)}
                className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-[11px] font-bold whitespace-nowrap"
              >
                {ut.name} Seç
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: CLEAN 2-COLUMN CHECKOUT WORKSPACE */}
      {viewTab === 'checkout' && (
        <div className="space-y-4">
          {/* Compact Horizontal Open Tables Strip */}
          {openTables.length === 0 ? (
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <CheckCircle2 size={36} className="text-emerald-400 mx-auto" />
              <p className="text-base font-bold text-white">Tahsilat bekleyen açık masa yok</p>
              <p className="text-xs text-slate-400">
                Salon &amp; Masalar ekranından yeni sipariş açıldığında burada görünür.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {openTables.map((tbl) => {
                  const sum = tbl.items.reduce(
                    (s, i) => (i.complimentaryReason ? s : s + i.qty * i.unitPrice),
                    0
                  );
                  const selected = activeTable?.id === tbl.id;
                  const isAlert = tbl.status === 'bill_requested' || Boolean(tbl.waiterCallActive);
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      onClick={() => onSelectTable(tbl.id)}
                      className={`shrink-0 px-4 py-2.5 rounded-xl border text-left transition-colors min-w-[140px] ${
                        selected
                          ? 'bg-orange-500 text-white border-orange-400 shadow-sm'
                          : isAlert
                          ? 'bg-orange-950/60 border-orange-500/70 text-orange-100 hover:bg-orange-950'
                          : 'bg-[#111827] border-slate-800 text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold truncate">{tbl.name}</span>
                        <span className={selected ? 'text-orange-100' : 'text-slate-400'}>
                          {tbl.zone}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span
                          className={`font-mono font-extrabold text-sm tabular-nums ${
                            selected ? 'text-white' : 'text-orange-400'
                          }`}
                        >
                          {formatTL(sum, 0)}
                        </span>
                        {isAlert && (
                          <span
                            className={`text-[10px] font-bold ${
                              selected ? 'text-white' : 'text-orange-300'
                            }`}
                          >
                            {tbl.status === 'bill_requested' ? 'Hesap' : 'Çağrı'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeTable && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* LEFT (5 cols): ADİSYON LEDGER & ADJUSTMENTS */}
                  <div className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                    {/* Adisyon Header */}
                    <div className="p-4 border-b border-slate-800 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-extrabold text-white truncate">
                          {activeTable.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {activeTable.zone} · Garson: {activeTable.waiter} ·{' '}
                          {activeTable.items.length} kalem
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleQuickEAdisyon}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <FileCheck2 size={13} className="text-blue-400" /> e-Adisyon
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowEFaturaModal(true)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <FileText size={13} /> e-Fatura
                        </button>
                      </div>
                    </div>

                    {activeTable.waiterCallActive && onDismissWaiterCall && (
                      <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-orange-950/60 border border-orange-500/70 flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-orange-100 font-semibold truncate">
                          <BellRing size={14} className="text-orange-400 shrink-0" />
                          {activeTable.waiterCallReason || 'Garson Çağrısı'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDismissWaiterCall(activeTable.id)}
                          className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-[11px] font-bold shrink-0"
                        >
                          İlgilenildi
                        </button>
                      </div>
                    )}

                    {activeTable.issuedEDocumentNo && (
                      <div className="mx-4 mt-3 px-3 py-1.5 rounded-lg bg-blue-950/45 border border-blue-500/35 text-[11px] text-blue-200 font-medium">
                        {activeTable.issuedEDocumentType} ({activeTable.issuedEDocumentNo}) kesildi
                      </div>
                    )}

                    {initialSplitHint && initialSplitHint > 1 && (
                      <div className="mx-4 mt-3 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-orange-300 font-mono">
                        Alman Usulü ({initialSplitHint} kişi): Kişi başı ~
                        {formatTL(financials.payable / initialSplitHint)}
                      </div>
                    )}

                    {/* Partial Selection Hint */}
                    <div className="px-4 pt-3 pb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {isPartialSelection
                          ? `Kısmi Seçim: ${selectedPayItemIds.length} / ${activeTable.items.length} kalem`
                          : 'Kısmi ödeme için ürün işaretleyebilirsiniz'}
                      </span>
                      {selectedPayItemIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedPayItemIds([])}
                          className="text-orange-400 hover:text-orange-300 font-bold"
                        >
                          Seçimi Temizle
                        </button>
                      )}
                    </div>

                    {/* Clean Item Rows */}
                    <div className="px-4 divide-y divide-slate-800/80 max-h-60 overflow-y-auto">
                      {activeTable.items.map((item) => {
                        const picked = selectedPayItemIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`py-2.5 flex items-center justify-between gap-2 text-xs ${
                              picked ? 'bg-emerald-950/20 -mx-2 px-2 rounded-lg' : ''
                            }`}
                          >
                            <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={picked}
                                onChange={() => togglePayItemId(item.id)}
                                className="accent-emerald-500 w-4 h-4 shrink-0"
                              />
                              <div className="min-w-0">
                                <p
                                  className={
                                    item.complimentaryReason
                                      ? 'line-through text-slate-500 truncate'
                                      : 'text-white font-semibold truncate'
                                  }
                                >
                                  {item.qty}x {item.name}
                                </p>
                                {(item.options.length > 0 || item.complimentaryReason) && (
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {item.complimentaryReason
                                      ? `İkram: ${item.complimentaryReason}`
                                      : item.options.join(', ')}
                                  </p>
                                )}
                              </div>
                            </label>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-slate-200 tabular-nums">
                                {item.complimentaryReason
                                  ? '0 ₺'
                                  : formatTL(item.qty * item.unitPrice, 0)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onSetItemComplimentary(
                                    activeTable.id,
                                    item.id,
                                    item.complimentaryReason ? undefined : compReasonPicker
                                  )
                                }
                                className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                                  item.complimentaryReason
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                }`}
                              >
                                {item.complimentaryReason ? 'Geri Al' : 'İkram'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Compact Adjustment Triggers (Accordion Tabs — Zero Clutter) */}
                    <div className="p-4 border-t border-slate-800 bg-slate-900/40 space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveAdjustment((p) => (p === 'discount' ? 'none' : 'discount'))
                          }
                          className={`py-2 px-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors ${
                            activeAdjustment === 'discount' || financials.discountAmount > 0
                              ? 'bg-orange-500/15 border-orange-500/60 text-orange-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <Percent size={13} />
                          <span>İskonto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveAdjustment((p) => (p === 'extras' ? 'none' : 'extras'))
                          }
                          className={`py-2 px-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors ${
                            activeAdjustment === 'extras' ||
                            financials.tipAmount > 0 ||
                            financials.serviceFee > 0
                              ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <Plus size={13} />
                          <span>Bahşiş / Kuver</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveAdjustment((p) => (p === 'comp' ? 'none' : 'comp'))
                          }
                          className={`py-2 px-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors ${
                            activeAdjustment === 'comp' || fullCompReason
                              ? 'bg-purple-500/20 border-purple-500/60 text-purple-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <Gift size={13} />
                          <span>İkram</span>
                        </button>
                      </div>

                      {activeAdjustment === 'discount' && (
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-200">İskonto Tutarı</span>
                            <div className="inline-flex rounded-lg overflow-hidden border border-slate-700">
                              <button
                                type="button"
                                onClick={() => setDiscountType('percent')}
                                className={`px-2.5 py-1 text-[11px] font-bold ${
                                  discountType === 'percent'
                                    ? 'bg-orange-500 text-white'
                                    : 'bg-slate-900 text-slate-400'
                                }`}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                onClick={() => setDiscountType('amount')}
                                className={`px-2.5 py-1 text-[11px] font-bold ${
                                  discountType === 'amount'
                                    ? 'bg-orange-500 text-white'
                                    : 'bg-slate-900 text-slate-400'
                                }`}
                              >
                                ₺
                              </button>
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            {discountType === 'percent' &&
                              ['5', '10', '15', '20'].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => setDiscountValue(pct)}
                                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-mono font-bold border ${
                                    discountValue === pct
                                      ? 'bg-orange-500 border-orange-400 text-white'
                                      : 'bg-slate-900 border-slate-800 text-slate-300'
                                  }`}
                                >
                                  %{pct}
                                </button>
                              ))}
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={discountValue}
                              onChange={(e) => setDiscountValue(e.target.value)}
                              placeholder={discountType === 'percent' ? '%' : '₺'}
                              className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                            />
                          </div>
                        </div>
                      )}

                      {activeAdjustment === 'extras' && (
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                          <div className="space-y-1.5">
                            <span className="text-xs font-bold text-emerald-300 block">
                              Bahşiş (Tip)
                            </span>
                            <div className="flex gap-1.5">
                              {[5, 10, 15].map((pct) => {
                                const val = Math.round((financials.rawSubtotal * pct) / 100);
                                return (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setTipInput(String(val))}
                                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border ${
                                      activeTipPct === pct
                                        ? 'bg-emerald-600 border-emerald-400 text-white'
                                        : 'bg-slate-900 border-slate-800 text-slate-300'
                                    }`}
                                  >
                                    %{pct} ({formatTL(val, 0)})
                                  </button>
                                );
                              })}
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={tipInput}
                                onChange={(e) => setTipInput(e.target.value)}
                                placeholder="₺"
                                className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                            <span className="text-xs font-bold text-slate-300 whitespace-nowrap">
                              Kuver / Servis (₺)
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={serviceFeeInput}
                              onChange={(e) => setServiceFeeInput(e.target.value)}
                              placeholder="0 ₺"
                              className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white text-right"
                            />
                          </div>
                        </div>
                      )}

                      {activeAdjustment === 'comp' && (
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                          <select
                            value={compReasonPicker}
                            onChange={(e) =>
                              setCompReasonPicker(e.target.value as ComplimentaryReason)
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          >
                            {COMPLIMENTARY_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setFullCompReason((prev) => (prev ? '' : compReasonPicker))
                            }
                            className={`w-full py-2 rounded-lg text-xs font-bold border transition-colors ${
                              fullCompReason
                                ? 'bg-purple-600 border-purple-400 text-white'
                                : 'bg-purple-500/15 border-purple-500/40 text-purple-300 hover:bg-purple-500/25'
                            }`}
                          >
                            {fullCompReason
                              ? `Tam İkram Aktif (${fullCompReason}) — İptal Et`
                              : 'Tüm Hesabı İkram Olarak Kapat'}
                          </button>
                        </div>
                      )}

                      {/* Totals Summary */}
                      <div className="space-y-1 text-xs font-mono tabular-nums pt-1">
                        <div className="flex justify-between text-slate-400">
                          <span className="font-sans">Ara Toplam</span>
                          <span>{formatTL(financials.rawSubtotal)}</span>
                        </div>
                        {financials.totalCompAmount > 0 && (
                          <div className="flex justify-between text-purple-300">
                            <span className="font-sans">İkram</span>
                            <span>-{formatTL(financials.totalCompAmount)}</span>
                          </div>
                        )}
                        {financials.discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-400">
                            <span className="font-sans">İskonto</span>
                            <span>-{formatTL(financials.discountAmount)}</span>
                          </div>
                        )}
                        {financials.serviceFee > 0 && (
                          <div className="flex justify-between text-sky-300">
                            <span className="font-sans">Kuver / Servis</span>
                            <span>+{formatTL(financials.serviceFee)}</span>
                          </div>
                        )}
                        {financials.tipAmount > 0 && (
                          <div className="flex justify-between text-emerald-300">
                            <span className="font-sans">Bahşiş</span>
                            <span>+{formatTL(financials.tipAmount)}</span>
                          </div>
                        )}
                        <div className="flex items-end justify-between pt-2.5 border-t border-slate-800">
                          <span className="font-sans text-sm font-extrabold text-white">
                            Ödenecek Tutar
                          </span>
                          <span className="text-3xl font-extrabold text-orange-400 leading-none">
                            {formatTL(financials.payable)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT (7 cols): CLEAN PAYMENT COLLECTOR */}
                  <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-5">
                    {/* Mode Switcher: Hızlı Tek Ödeme vs Parçalı Ödeme */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                      <div>
                        <h3 className="text-base font-extrabold text-white">Ödeme Yöntemi</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {payMode === 'quick'
                            ? 'Tek kanalla anında tahsil edin'
                            : 'Tutarı birden fazla ödeme kanalına bölün'}
                        </p>
                      </div>

                      <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            setPayMode('quick');
                            setError(null);
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            payMode === 'quick'
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Tek Ödeme
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPayMode('split');
                            setError(null);
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                            payMode === 'split'
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Split size={13} /> Parçalı Ödeme
                        </button>
                      </div>
                    </div>

                    {fullCompReason && financials.payable === 0 ? (
                      <div className="p-5 rounded-2xl bg-purple-950/30 border border-purple-500/40 text-center space-y-1.5">
                        <Gift size={28} className="text-purple-300 mx-auto" />
                        <p className="text-sm font-extrabold text-white">
                          Tam İkram Seçili ({fullCompReason})
                        </p>
                        <p className="text-xs text-slate-400">
                          Aşağıdaki butona basarak hesabı 0,00 ₺ ile kapatabilirsiniz.
                        </p>
                      </div>
                    ) : payMode === 'quick' ? (
                      <div className="space-y-4">
                        {/* 6 Crisp Touch Method Tiles */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {quickMethodCards.map((mc) => {
                            const active = quickChannel === mc.id;
                            return (
                              <button
                                key={mc.id}
                                type="button"
                                onClick={() => {
                                  setQuickChannel(mc.id);
                                  setError(null);
                                }}
                                className={`p-3.5 rounded-xl border text-left transition-colors min-h-[78px] flex flex-col justify-between ${
                                  active
                                    ? mc.accentCls
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  {mc.icon}
                                  {active && <CheckCircle2 size={15} />}
                                </div>
                                <div className="mt-2">
                                  <p className="text-xs font-extrabold text-white">{mc.label}</p>
                                  <p className="text-[11px] opacity-80 truncate">{mc.sub}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Contextual Details ONLY for selected method */}
                        {quickChannel === 'cash' && (
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-emerald-300">
                                Alınan Nakit (Para Üstü Hesaplayıcı)
                              </span>
                              <span className="text-xs font-mono text-slate-400 tabular-nums">
                                Hesap: {formatTL(financials.payable)}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {[
                                financials.payable,
                                Math.ceil(financials.payable / 100) * 100,
                                500,
                                1000,
                                2000,
                              ]
                                .filter((v, idx, arr) => v > 0 && arr.indexOf(v) === idx)
                                .slice(0, 4)
                                .map((preset) => (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setCashTenderedInput(String(preset))}
                                    className={`px-3 py-2 rounded-lg text-xs font-mono font-bold border ${
                                      cashTendered === preset
                                        ? 'bg-emerald-600 border-emerald-400 text-white'
                                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                                    }`}
                                  >
                                    {formatTL(preset, 0)}
                                  </button>
                                ))}
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={cashTenderedInput}
                                onChange={(e) => setCashTenderedInput(e.target.value)}
                                placeholder="Diğer ₺"
                                className="w-28 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white"
                              />
                            </div>
                            {cashChangeDue > 0 && (
                              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                                <span className="text-slate-300 font-semibold">Müşteriye Para Üstü:</span>
                                <span className="text-base font-mono font-extrabold text-emerald-400 tabular-nums">
                                  {formatTL(cashChangeDue)}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {quickChannel === 'qr' && (
                          <div className="p-4 rounded-xl bg-indigo-950/25 border border-indigo-500/40 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <div className="bg-white p-2.5 rounded-xl shrink-0">
                                <QRCodeSVG
                                  value={`https://pay.chefos.tr/masa/${activeTable.id}?tutar=${financials.payable.toFixed(2)}`}
                                  size={88}
                                  level="M"
                                  fgColor="#0F172A"
                                  bgColor="#FFFFFF"
                                />
                              </div>
                              <div className="space-y-1">
                                <p className="text-sm font-extrabold text-white">
                                  Masada Temassız QR Ödeme
                                </p>
                                <p className="text-xs text-slate-300">
                                  Misafir masadaki kodu veya müşteri ekranını okutarak{' '}
                                  <strong className="font-mono text-indigo-300">
                                    {formatTL(financials.payable)}
                                  </strong>{' '}
                                  ödeyebilir.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setShowCustomerDisplay(true)}
                                  className="text-xs font-bold text-indigo-300 hover:text-indigo-200 underline underline-offset-2"
                                >
                                  Tam Ekran Müşteri QR Kodunu Aç
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {quickChannel === 'meal' && (
                          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs font-bold text-orange-300">
                              Yemek Kartı Markası Seçin
                            </span>
                            <div className="flex gap-2">
                              {(['Multinet', 'Sodexo', 'Ticket'] as MealCardBrand[]).map((b) => (
                                <button
                                  key={b}
                                  type="button"
                                  onClick={() => setMealBrand(b)}
                                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border ${
                                    mealBrand === b
                                      ? 'bg-orange-500 border-orange-400 text-white'
                                      : 'bg-slate-950 border-slate-800 text-slate-300'
                                  }`}
                                >
                                  {b}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {quickChannel === 'wallet' && (
                          <div className="p-4 rounded-xl bg-teal-950/20 border border-teal-500/40 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-teal-300">Ön Ödemeli Müşteri Seçimi</span>
                              {selectedWallet && (
                                <span className="font-mono text-slate-300 tabular-nums">
                                  İşlem Sonrası:{' '}
                                  <strong>
                                    {formatTL(
                                      Math.max(
                                        0,
                                        (selectedWallet.walletBalance ?? 0) - financials.payable
                                      )
                                    )}
                                  </strong>
                                </span>
                              )}
                            </div>
                            <select
                              value={selectedWallet?.id ?? ''}
                              onChange={(e) => setSelectedWalletId(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                            >
                              {openAccounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.customerName} — Bakiye: {formatTL(acc.walletBalance ?? 0, 0)}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {quickChannel === 'openAcc' && (
                          <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/40 space-y-2">
                            <label className="text-xs font-bold text-purple-300 block">
                              Cari / Veresiye Müşteri Adı
                            </label>
                            <input
                              type="text"
                              value={openAccName}
                              onChange={(e) => setOpenAccName(e.target.value)}
                              placeholder="Örn: Ahmet Bey - Yan Esnaf"
                              className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      /* PARÇALI / ÇOKLU ÖDEME LİSTESİ (Temiz Tek Satır Girişler) */
                      <div className="space-y-3">
                        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                          <span className="text-slate-300 font-semibold">Dağıtılacak Kalan Tutar</span>
                          <span
                            className={`font-mono font-extrabold text-sm tabular-nums ${
                              Math.abs(remaining) <= 0.5
                                ? 'text-emerald-400'
                                : remaining < 0
                                ? 'text-red-400'
                                : 'text-orange-400'
                            }`}
                          >
                            {Math.abs(remaining) <= 0.5
                              ? 'Tamamı Dağıtıldı'
                              : remaining < 0
                              ? `Fazla: ${formatTL(Math.abs(remaining))}`
                              : formatTL(remaining)}
                          </span>
                        </div>

                        <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-900/50 overflow-hidden">
                          {/* Nakit */}
                          <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-400 flex items-center gap-2 min-w-[140px]">
                              <Banknote size={15} /> Nakit
                            </span>
                            <div className="flex items-center gap-1.5 flex-1 justify-end">
                              <button type="button" onClick={() => setSingleChannel('cash')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                              {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('cash')} className="px-2 py-1 rounded bg-orange-500/20 text-[11px] text-orange-300">Kalanı</button>}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={cashInput}
                                onChange={(e) => setCashInput(e.target.value)}
                                placeholder="0.00 ₺"
                                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white text-right tabular-nums"
                              />
                            </div>
                          </div>

                          {/* POS */}
                          <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-blue-400 flex items-center gap-2 min-w-[140px]">
                              <CreditCard size={15} /> Kredi Kartı (POS)
                            </span>
                            <div className="flex items-center gap-1.5 flex-1 justify-end">
                              <button type="button" onClick={() => setSingleChannel('pos')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                              {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('pos')} className="px-2 py-1 rounded bg-orange-500/20 text-[11px] text-orange-300">Kalanı</button>}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={posInput}
                                onChange={(e) => setPosInput(e.target.value)}
                                placeholder="0.00 ₺"
                                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white text-right tabular-nums"
                              />
                            </div>
                          </div>

                          {/* QR */}
                          <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-300 flex items-center gap-2 min-w-[140px]">
                              <QrCode size={15} /> QR (Masada Ödeme)
                            </span>
                            <div className="flex items-center gap-1.5 flex-1 justify-end">
                              <button type="button" onClick={() => setShowCustomerDisplay(true)} className="px-2 py-1 rounded bg-indigo-600/30 text-[11px] text-indigo-200 font-semibold">QR</button>
                              <button type="button" onClick={() => setSingleChannel('qr')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                              {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('qr')} className="px-2 py-1 rounded bg-indigo-500/25 text-[11px] text-indigo-200">Kalanı</button>}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={qrInput}
                                onChange={(e) => setQrInput(e.target.value)}
                                placeholder="0.00 ₺"
                                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-indigo-200 text-right tabular-nums"
                              />
                            </div>
                          </div>

                          {/* Yemek Kartı */}
                          <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-[140px]">
                              <span className="text-xs font-bold text-orange-400 flex items-center gap-1.5">
                                <Wallet size={15} /> Yemek
                              </span>
                              <select
                                value={mealBrand}
                                onChange={(e) => setMealBrand(e.target.value as MealCardBrand)}
                                className="px-1.5 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-white"
                              >
                                <option value="Multinet">Multinet</option>
                                <option value="Sodexo">Sodexo</option>
                                <option value="Ticket">Ticket</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-1.5 flex-1 justify-end">
                              <button type="button" onClick={() => setSingleChannel('meal')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                              {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('meal')} className="px-2 py-1 rounded bg-orange-500/20 text-[11px] text-orange-300">Kalanı</button>}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={mealInput}
                                onChange={(e) => setMealInput(e.target.value)}
                                placeholder="0.00 ₺"
                                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white text-right tabular-nums"
                              />
                            </div>
                          </div>

                          {/* Cüzdan */}
                          <div className="p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-teal-300 flex items-center gap-2">
                                <Sparkles size={15} /> Müşteri Cüzdanı
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button type="button" onClick={() => setSingleChannel('wallet')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                                {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('wallet')} className="px-2 py-1 rounded bg-teal-500/20 text-[11px] text-teal-200">Kalanı</button>}
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={walletInput}
                                  onChange={(e) => setWalletInput(e.target.value)}
                                  placeholder="0.00 ₺"
                                  className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-teal-300 text-right tabular-nums"
                                />
                              </div>
                            </div>
                            <select
                              value={selectedWallet?.id ?? ''}
                              onChange={(e) => setSelectedWalletId(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-200"
                            >
                              {openAccounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.customerName} — Bakiye: {formatTL(acc.walletBalance ?? 0, 0)}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Veresiye */}
                          <div className="p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-purple-300 flex items-center gap-2">
                                <BookOpen size={15} /> Açık Hesap (Veresiye)
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button type="button" onClick={() => setSingleChannel('openAcc')} className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white">Tamamı</button>
                                {remaining > 0 && <button type="button" onClick={() => handleAssignRemaining('openAcc')} className="px-2 py-1 rounded bg-purple-500/20 text-[11px] text-purple-200">Kalanı</button>}
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={openAccInput}
                                  onChange={(e) => setOpenAccInput(e.target.value)}
                                  placeholder="0.00 ₺"
                                  className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white text-right tabular-nums"
                                />
                              </div>
                            </div>
                            {openAcc > 0 && (
                              <input
                                type="text"
                                value={openAccName}
                                onChange={(e) => setOpenAccName(e.target.value)}
                                placeholder="Müşteri / Firma Adı"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-purple-500/40 text-[11px] text-white"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {error && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-xs font-semibold text-red-300">
                        {error}
                      </div>
                    )}

                    {/* Dominant Primary Action */}
                    <button
                      type="button"
                      disabled={activeTable.items.length === 0}
                      onClick={() => handleCloseCheck()}
                      className="w-full py-4 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-extrabold text-base transition-colors flex items-center justify-center gap-2 min-h-[56px] shadow-lg shadow-emerald-950/40"
                    >
                      <CheckCircle2 size={20} />
                      {isOffline
                        ? `Çevrimdışı Tahsil Et (${formatTL(financials.payable)})`
                        : isPartialSelection
                        ? `Seçili ${selectedPayItemIds.length} Ürünü Tahsil Et · ${formatTL(financials.payable)}`
                        : `Tahsilatı Tamamla ve Hesabı Kapat · ${formatTL(financials.payable)}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: TEDARİKÇİ CARİSİ & MÜŞTERİ CARİ / CÜZDAN */}
      {viewTab === 'accounts' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setAccountsSubTab('suppliers')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  accountsSubTab === 'suppliers'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tedarikçi Carisi ({supplierTotals.debtorCount} borçlu)
              </button>
              <button
                type="button"
                onClick={() => setAccountsSubTab('customers')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  accountsSubTab === 'customers'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Müşteri Cari &amp; Cüzdan ({openAccounts.length})
              </button>
            </div>

            {accountsSubTab === 'customers' && (
              <button
                type="button"
                onClick={() => setShowNewWalletModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold whitespace-nowrap min-h-[42px]"
              >
                <Plus size={15} /> Yeni Cüzdan Kartı
              </button>
            )}
          </div>

          {accountsSubTab === 'suppliers' ? (
            <div className="space-y-5">
              {/* Hairline Metric Strip */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
                <div className="p-4">
                  <span className="text-xs font-semibold text-slate-400 block">
                    Toplam Tedarikçi Borcumuz
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-amber-400 tabular-nums mt-1 block">
                    {formatTL(supplierTotals.debt)}
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-xs font-semibold text-slate-400 block">
                    Toplam Stok Mal Alımı
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-white tabular-nums mt-1 block">
                    {formatTL(supplierTotals.purchased)}
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-xs font-semibold text-slate-400 block">
                    Kasadan Ödenen
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums mt-1 block">
                    {formatTL(supplierTotals.paid)}
                  </span>
                </div>
              </div>

              {/* Supplier Accounts Grid */}
              {supplierAccounts.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Henüz kayıtlı tedarikçi cari hesabı yok. Stok &amp; Reçete ekranından mal alımı girildiğinde otomatik oluşur.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {supplierAccounts.map((sa) => (
                    <div
                      key={sa.id}
                      className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Building2 size={14} className="text-orange-400 shrink-0" />
                            <p className="text-sm font-extrabold text-white truncate">
                              {sa.supplierName}
                            </p>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate mt-1">
                            {sa.phone ? `${sa.phone} · ` : ''}
                            Son işlem: {sa.lastActivity}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <span className="text-[10px] text-slate-400 block">Cari Borç</span>
                          <p
                            className={`text-sm font-extrabold ${
                              sa.totalDebt > 0 ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          >
                            {sa.totalDebt > 0 ? formatTL(sa.totalDebt) : 'Borç Yok'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono tabular-nums">
                        <div>
                          <span className="text-slate-500 block font-sans">Toplam Alım</span>
                          <span className="text-slate-200 font-bold">
                            {formatTL(sa.totalPurchased, 0)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block font-sans">Ödenen</span>
                          <span className="text-emerald-400 font-bold">
                            {formatTL(sa.totalPaid, 0)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={sa.totalDebt <= 0 || !onPaySupplierDebt}
                        onClick={() => {
                          setSupplierPayTarget(sa);
                          setSupplierPayAmount(String(sa.totalDebt));
                          setSupplierPayMethod('Nakit');
                          setSupplierPayNote('');
                        }}
                        className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-extrabold transition-colors"
                      >
                        {sa.totalDebt > 0 ? 'Kasadan Ödeme Yap' : 'Borç Kapatıldı'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Supplier Ledger History */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-white">
                    Son Tedarikçi Alım &amp; Kasa Ödeme Hareketleri
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400">
                    {supplierLedger.length} kayıt
                  </span>
                </div>
                {supplierLedger.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    Henüz tedarikçi cari hareketi bulunmuyor.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/80 text-xs max-h-72 overflow-y-auto">
                    {supplierLedger.slice(0, 15).map((entry) => {
                      const isPayment = entry.type === 'Kasa Ödemesi';
                      return (
                        <div
                          key={entry.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-bold ${
                                  isPayment ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {entry.type}
                              </span>
                              <span className="text-white font-semibold truncate">
                                {entry.supplierName}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500">
                                {entry.docNo}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {entry.date} · {entry.description}
                              {entry.paymentChannel ? ` · ${entry.paymentChannel}` : ''}
                            </p>
                          </div>
                          <span
                            className={`font-mono font-extrabold tabular-nums shrink-0 ${
                              isPayment ? 'text-emerald-400' : 'text-amber-300'
                            }`}
                          >
                            {isPayment ? '-' : '+'}
                            {formatTL(entry.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {openAccounts.map((oa) => (
                <div
                  key={oa.id}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">{oa.customerName}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {oa.cardCode ? `${oa.cardCode} · ` : ''}
                        {oa.note}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      {(oa.walletBalance ?? 0) > 0 && (
                        <p className="text-sm font-extrabold text-teal-300">
                          {formatTL(oa.walletBalance ?? 0, 0)}
                        </p>
                      )}
                      {oa.totalDebt > 0 && (
                        <p className="text-xs font-bold text-purple-300">
                          Borç: {formatTL(oa.totalDebt, 0)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setTopUpTarget(oa);
                        setTopUpAmount('2000');
                      }}
                      className="flex-1 py-2 rounded-lg bg-teal-600/20 hover:bg-teal-600/35 border border-teal-500/40 text-teal-300 text-xs font-bold"
                    >
                      + Bakiye Yükle
                    </button>
                    {oa.totalDebt > 0 && (
                      <button
                        type="button"
                        onClick={() => onCollectOpenAccount(oa.id, oa.totalDebt, 'Nakit')}
                        className="flex-1 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
                      >
                        Borcu Tahsil Et
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KAPANAN SON HESAPLAR */}
      {viewTab === 'closed' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-base font-extrabold text-white">
              Kapanan Hesaplar ({closedChecks.length})
            </h3>
            <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
              Toplam: {formatTL(closedChecks.reduce((s, c) => s + c.total, 0), 0)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">Fiş No</th>
                  <th className="py-2.5 pr-3 font-semibold">Kaynak</th>
                  <th className="py-2.5 pr-3 font-semibold">Saat</th>
                  <th className="py-2.5 pr-3 font-semibold">Ödeme Dağılımı</th>
                  <th className="py-2.5 pr-3 font-semibold">Belge</th>
                  <th className="py-2.5 text-right font-semibold">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {closedChecks.map((cc) => {
                  const channels = [
                    cc.payments.cash > 0 ? `Nakit ${formatTL(cc.payments.cash, 0)}` : '',
                    cc.payments.pos > 0 ? `POS ${formatTL(cc.payments.pos, 0)}` : '',
                    (cc.payments.qrAmount ?? 0) > 0
                      ? `QR ${formatTL(cc.payments.qrAmount ?? 0, 0)}`
                      : '',
                    cc.payments.mealCard > 0
                      ? `${cc.payments.mealCardBrand} ${formatTL(cc.payments.mealCard, 0)}`
                      : '',
                    (cc.payments.walletAmount ?? 0) > 0
                      ? `Cüzdan ${formatTL(cc.payments.walletAmount ?? 0, 0)}`
                      : '',
                    cc.payments.openAccount > 0
                      ? `Veresiye ${formatTL(cc.payments.openAccount, 0)}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr key={cc.id} className="hover:bg-slate-900/50">
                      <td className="py-3 pr-3 font-mono text-orange-400 font-bold whitespace-nowrap">
                        {cc.checkNo}
                      </td>
                      <td className="py-3 pr-3 font-bold text-white whitespace-nowrap">
                        {cc.sourceName}
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-400 whitespace-nowrap">
                        {cc.closedAt}
                      </td>
                      <td className="py-3 pr-3 text-slate-300">{channels || 'İkram'}</td>
                      <td className="py-3 pr-3 text-blue-300 whitespace-nowrap">
                        {cc.eDocumentType ?? '—'}
                      </td>
                      <td className="py-3 text-right font-mono font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatTL(cc.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 1. CUSTOMER DISPLAY (ÇİFT EKRAN SİMÜLASYONU) */}
      {showCustomerDisplay && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-[#0B1120] border-2 border-orange-500/60 rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-orange-400">
                  Müşteri Bilgi Ekranı · Canlı Çift Ekran Önizleme
                </p>
                <h3 className="text-lg font-extrabold text-white">
                  ChefOS Ocakbaşı — {branchLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomerDisplay(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
              >
                <X size={15} /> Kapat
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
              <div className="md:col-span-7 p-6 space-y-4 border-b md:border-b-0 md:border-r border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-white">
                    {activeTable ? `${activeTable.name} Adisyonu` : 'Sipariş Bekleniyor'}
                  </span>
                  <span className="text-xs text-emerald-400 font-semibold">Canlı Senkronize</span>
                </div>

                {activeTable && activeTable.items.length > 0 ? (
                  <>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {activeTable.items.map((item) => (
                        <div
                          key={item.id}
                          className="py-2.5 border-b border-slate-800/80 flex items-center justify-between gap-3 text-sm"
                        >
                          <div>
                            <p
                              className={
                                item.complimentaryReason
                                  ? 'line-through text-slate-500'
                                  : 'font-bold text-white'
                              }
                            >
                              {item.qty}x {item.name}
                            </p>
                            {item.options.length > 0 && (
                              <p className="text-[11px] text-orange-300">
                                {item.options.join(', ')}
                              </p>
                            )}
                          </div>
                          <span className="font-mono font-bold text-slate-200 tabular-nums shrink-0">
                            {item.complimentaryReason
                              ? 'İkram'
                              : formatTL(item.qty * item.unitPrice, 0)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 space-y-1.5 text-sm font-mono tabular-nums">
                      <div className="flex justify-between text-slate-400 text-xs">
                        <span className="font-sans">Ara Toplam</span>
                        <span>{formatTL(financials.rawSubtotal)}</span>
                      </div>
                      {financials.totalCompAmount > 0 && (
                        <div className="flex justify-between text-purple-300 text-xs">
                          <span className="font-sans">İkram</span>
                          <span>-{formatTL(financials.totalCompAmount)}</span>
                        </div>
                      )}
                      {financials.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-400 text-xs">
                          <span className="font-sans">Uygulanan İskonto</span>
                          <span>-{formatTL(financials.discountAmount)}</span>
                        </div>
                      )}
                      {financials.serviceFee > 0 && (
                        <div className="flex justify-between text-sky-300 text-xs">
                          <span className="font-sans">Kuver / Servis Ücreti</span>
                          <span>+{formatTL(financials.serviceFee)}</span>
                        </div>
                      )}
                      {financials.tipAmount > 0 && (
                        <div className="flex justify-between text-emerald-300 text-xs">
                          <span className="font-sans">Bahşiş (Tip)</span>
                          <span>+{formatTL(financials.tipAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-end pt-2 border-t border-slate-700">
                        <span className="font-sans text-base font-extrabold text-white">
                          Ödenecek Toplam
                        </span>
                        <span className="text-3xl font-extrabold text-orange-400">
                          {formatTL(financials.payable)}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-400 py-14 text-center">
                    Hoş geldiniz! Kasiyer ürün girdikçe bu ekranda anlık görüntülenecektir.
                  </p>
                )}
              </div>

              <div className="md:col-span-5 p-6 bg-slate-950/60 flex flex-col justify-between gap-5">
                <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                  <div className="relative h-32">
                    <img
                      src={getMenuItemImage('mn-kunefe')}
                      alt="Kampanya: Hatay Künefe"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3">
                      <p className="text-[10px] font-bold text-orange-300">Günün Kampanyası</p>
                      <p className="text-xs font-extrabold text-white leading-snug">
                        İskender veya Şef Burger yanında Hatay Künefe %20 indirimli!
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 flex flex-col items-center text-center text-slate-900 space-y-2">
                  <QRCodeSVG
                    value={`https://pay.chefos.tr/odeme/${activeTable?.id ?? 'kasa'}?tutar=${financials.payable.toFixed(2)}`}
                    size={132}
                    level="M"
                    fgColor="#0F172A"
                    bgColor="#FFFFFF"
                  />
                  <p className="text-xs font-extrabold text-slate-900">QR ile Temassız Ödeme</p>
                  <p className="text-[11px] font-mono font-bold text-orange-600 tabular-nums">
                    {formatTL(financials.payable)}
                  </p>
                  {activeTable && financials.payable > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const scopeItems = isPartialSelection
                          ? activeTable.items.filter((i) => selectedPayItemIds.includes(i.id))
                          : activeTable.items;
                        const lineSnapshot = scopeItems
                          .filter((i) => !i.complimentaryReason)
                          .map((i) => ({ name: i.name, qty: i.qty, total: i.qty * i.unitPrice }));
                        const closed = onCloseTableCheck({
                          tableId: activeTable.id,
                          discountAmount: financials.discountAmount,
                          complimentaryAmount: financials.totalCompAmount,
                          complimentaryReason: fullCompReason || undefined,
                          tipAmount: financials.tipAmount,
                          serviceFee: financials.serviceFee,
                          paidItemIds: isPartialSelection ? selectedPayItemIds : undefined,
                          qrSourceLabel: `${activeTable.name} · Müşteri QR Ekranı`,
                          payments: {
                            cash: 0,
                            pos: 0,
                            qrAmount: financials.payable,
                            mealCard: 0,
                            mealCardBrand: mealBrand,
                            openAccount: 0,
                          },
                        });
                        setShowCustomerDisplay(false);
                        resetInputsAfterClose();
                        if (closed) {
                          setReceiptPreview({
                            title: 'QR Temassız Ödeme Fişi',
                            docNo: closed.checkNo,
                            sourceName: closed.sourceName,
                            total: closed.total,
                            items: lineSnapshot,
                            serviceFee: closed.serviceFee,
                            tipAmount: closed.tipAmount,
                            note: 'Müşteri ekranındaki QR kod üzerinden temassız tahsil edildi ve Z Raporuna aktarıldı.',
                          });
                        }
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors"
                    >
                      QR Ödemeyi Tamamla ({formatTL(financials.payable, 0)})
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. WALLET TOP-UP MODAL */}
      {topUpTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Cüzdana Bakiye Yükle</h3>
              <button
                type="button"
                onClick={() => setTopUpTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-white">{topUpTarget.customerName}</p>
              <p className="text-teal-300 font-mono">
                Mevcut Bakiye: {formatTL(topUpTarget.walletBalance ?? 0, 0)}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['500', '1000', '2000'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTopUpAmount(preset)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold border ${
                    topUpAmount === preset
                      ? 'bg-teal-600 border-teal-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300'
                  }`}
                >
                  +{preset} ₺
                </button>
              ))}
            </div>
            <input
              type="number"
              min="50"
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono font-bold text-teal-300"
            />
            <button
              type="button"
              onClick={() => {
                const amt = Number(topUpAmount);
                if (amt > 0) {
                  onTopUpWallet(topUpTarget.id, amt);
                  setTopUpTarget(null);
                }
              }}
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold"
            >
              Bakiyeyi Yükle ve Muhasebeye İşle
            </button>
          </div>
        </div>
      )}

      {/* 3. NEW WALLET CARD MODAL */}
      {showNewWalletModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newWalletName.trim()) return;
              onCreateWalletCustomer(
                newWalletName.trim(),
                newWalletPhone.trim(),
                Math.max(0, Number(newWalletBalance) || 0)
              );
              setNewWalletName('');
              setNewWalletPhone('');
              setNewWalletBalance('2000');
              setShowNewWalletModal(false);
            }}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm p-5 space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Yeni Ön Ödemeli Cüzdan Kartı</h3>
              <button
                type="button"
                onClick={() => setShowNewWalletModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Müşteri / Firma Adı *
              </label>
              <input
                required
                value={newWalletName}
                onChange={(e) => setNewWalletName(e.target.value)}
                placeholder="Örn: Deniz Kaya - Vadi Plaza"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Telefon</label>
              <input
                value={newWalletPhone}
                onChange={(e) => setNewWalletPhone(e.target.value)}
                placeholder="0532 ..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">İlk Bakiye (₺)</label>
              <input
                type="number"
                min="0"
                value={newWalletBalance}
                onChange={(e) => setNewWalletBalance(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-teal-300 font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold"
            >
              Cüzdan Kartı Oluştur
            </button>
          </form>
        </div>
      )}

      {/* 3B. SUPPLIER CARI DEBT PAYMENT MODAL */}
      {supplierPayTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Math.max(0, Number(supplierPayAmount) || 0);
              if (!amt || !onPaySupplierDebt) return;
              onPaySupplierDebt(
                supplierPayTarget.id,
                amt,
                supplierPayMethod,
                supplierPayNote.trim() || undefined
              );
              setSupplierPayTarget(null);
            }}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-white">Tedarikçi Cari Ödemesi</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {supplierPayTarget.supplierName} · Güncel Borç:{' '}
                  <span className="font-mono font-bold text-amber-400">
                    {formatTL(supplierPayTarget.totalDebt)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSupplierPayTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-300 font-semibold">Ödenecek Tutar (₺)</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSupplierPayAmount(String(Math.round(supplierPayTarget.totalDebt * 50) / 100))
                    }
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                  >
                    %50
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupplierPayAmount(String(supplierPayTarget.totalDebt))}
                    className="px-2 py-1 rounded bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 font-bold"
                  >
                    Tamamı
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="1"
                step="0.01"
                max={supplierPayTarget.totalDebt}
                required
                value={supplierPayAmount}
                onChange={(e) => setSupplierPayAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-base font-extrabold text-amber-300"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Ödeme Kanalı</label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                {(['Nakit', 'Banka / Havale', 'Kredi Kartı'] as SupplierPaymentMethod[]).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSupplierPayMethod(method)}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                        supplierPayMethod === method
                          ? 'bg-orange-500 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Açıklama / Makbuz Notu (Opsiyonel)
              </label>
              <input
                value={supplierPayNote}
                onChange={(e) => setSupplierPayNote(e.target.value)}
                placeholder="Örn: Haftalık et faturası kısmi ödeme"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold"
            >
              Kasadan Ödemeyi İşle
            </button>
          </form>
        </div>
      )}

      {/* 4. CORPORATE e-FATURA DRAFT MODAL */}
      {showEFaturaModal && activeTable && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitEFatura}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">e-Fatura Taslağına Çevir</h3>
              <button
                type="button"
                onClick={() => setShowEFaturaModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-slate-400">
              {activeTable.name} ({formatTL(financials.payable)}) adisyonu kurumsal e-Fatura
              taslağı olarak Muhasebe Köprüsüne aktarılacak.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_COMPANIES.map((sc) => (
                <button
                  key={sc.taxId}
                  type="button"
                  onClick={() => {
                    setCompanyNameInput(sc.name);
                    setTaxIdInput(sc.taxId);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-blue-300 font-semibold"
                >
                  Hızlı Doldur: {sc.name.split(' ')[0]}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                VKN / TCKN (10-11 hane) *
              </label>
              <input
                required
                minLength={10}
                maxLength={11}
                value={taxIdInput}
                onChange={(e) => setTaxIdInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Örn: 9820415512"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Firma / Müşteri Ünvanı *
              </label>
              <input
                required
                value={companyNameInput}
                onChange={(e) => setCompanyNameInput(e.target.value)}
                placeholder="Örn: Yılmaz Makina Sanayi Ltd."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold"
            >
              e-Fatura Taslağı Oluştur &amp; Muhasebeye Gönder
            </button>
          </form>
        </div>
      )}

      {/* 5. RECEIPT / e-DOCUMENT PREVIEW MODAL */}
      {receiptPreview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <p className="text-lg font-extrabold text-orange-600">ChefOS</p>
              <p className="text-xs font-bold text-slate-900 mt-0.5">{receiptPreview.title}</p>
              <p className="text-[11px] font-mono text-slate-500">
                {receiptPreview.docNo} · {receiptPreview.sourceName}
              </p>
            </div>

            {receiptPreview.companyName && (
              <div className="p-2.5 rounded-lg bg-slate-100 text-[11px] space-y-0.5">
                <p className="font-bold text-slate-900">{receiptPreview.companyName}</p>
                <p className="font-mono text-slate-600">VKN/TCKN: {receiptPreview.taxId}</p>
              </div>
            )}

            <div className="space-y-1.5 text-xs border-b border-dashed border-slate-300 pb-3">
              {receiptPreview.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {it.qty}x {it.name}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatTL(it.total)}
                  </span>
                </div>
              ))}
              {(receiptPreview.serviceFee ?? 0) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Kuver / Servis Ücreti</span>
                  <span className="font-mono font-semibold tabular-nums">
                    +{formatTL(receiptPreview.serviceFee ?? 0)}
                  </span>
                </div>
              )}
              {(receiptPreview.tipAmount ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Bahşiş (Tip)</span>
                  <span className="font-mono font-semibold tabular-nums">
                    +{formatTL(receiptPreview.tipAmount ?? 0)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center text-sm font-extrabold">
              <span>GENEL TOPLAM</span>
              <span className="font-mono text-orange-600 tabular-nums">
                {formatTL(receiptPreview.total)}
              </span>
            </div>

            {receiptPreview.walletCustomerName && (
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs space-y-0.5">
                <p className="font-bold text-teal-900">
                  Cüzdan Kartı: {receiptPreview.walletCustomerName}
                </p>
                <p className="font-mono font-extrabold text-teal-700 tabular-nums">
                  Kalan Bakiye: {formatTL(receiptPreview.walletRemainingBalance ?? 0)}
                </p>
              </div>
            )}

            <div className="flex justify-center pt-1">
              <QRCodeSVG
                value={`https://earsiv.chefos.tr/belge/${receiptPreview.docNo}`}
                size={96}
                level="M"
                fgColor="#0F172A"
                bgColor="#FFFFFF"
              />
            </div>

            {receiptPreview.note && (
              <p className="text-[11px] text-slate-500 text-center leading-snug">
                {receiptPreview.note}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Printer size={14} /> Yazdır
              </button>
              <button
                type="button"
                onClick={() => setReceiptPreview(null)}
                className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
