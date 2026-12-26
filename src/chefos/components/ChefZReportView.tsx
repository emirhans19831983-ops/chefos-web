/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Printer,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AccountingEntry,
  CancellationLogEntry,
  ClosedCheck,
  DeliveryChannel,
  SupplierAccount,
  WasteLogEntry,
} from '../types/chefos';
import {
  escapeCsvCell,
  escapeXml,
  formatTL,
  nowTimestamp,
  triggerFileDownload,
} from '../utils/formatters';

type AccountingSoftwareTarget = 'Logo' | 'Mikro' | 'Zirve' | 'Paraşüt' | 'Genel';

const SOFTWARE_LABELS: Record<AccountingSoftwareTarget, string> = {
  Logo: 'Logo Tiger / Go',
  Mikro: 'Mikro Fly / Run',
  Zirve: 'Zirve Müşavir',
  Paraşüt: 'Paraşüt',
  Genel: 'Genel Gün Sonu Z Raporu',
};

interface ChefZReportViewProps {
  closedChecks: ClosedCheck[];
  accountingEntries: AccountingEntry[];
  cancellationLogs: CancellationLogEntry[];
  wasteLogs: WasteLogEntry[];
  supplierAccounts?: SupplierAccount[];
  branchLabel?: string;
  onExportAccounting: (
    software: AccountingSoftwareTarget,
    format: 'preview' | 'html' | 'csv' | 'xml'
  ) => void;
}

type ZReportTab = 'summary' | 'vouchers' | 'audit';

export const ChefZReportView: React.FC<ChefZReportViewProps> = ({
  closedChecks,
  accountingEntries,
  cancellationLogs,
  wasteLogs,
  supplierAccounts = [],
  branchLabel = 'Merkez Şube',
  onExportAccounting,
}) => {
  const [activeTab, setActiveTab] = useState<ZReportTab>('summary');
  const [filter, setFilter] = useState<'all' | 'Bekliyor' | 'Muhasebeye Aktarıldı'>('all');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [zReportTarget, setZReportTarget] = useState<AccountingSoftwareTarget | null>(null);

  const summary = useMemo(() => {
    let totalGross = 0;
    let totalDiscount = 0;
    let totalComp = 0;
    let cash = 0;
    let pos = 0;
    let qrPay = 0;
    let multinet = 0;
    let sodexo = 0;
    let ticket = 0;
    let openAcc = 0;
    let wallet = 0;
    let tipTotal = 0;
    let serviceFeeTotal = 0;

    const vatMap: Record<1 | 10 | 20, { net: number; vat: number }> = {
      1: { net: 0, vat: 0 },
      10: { net: 0, vat: 0 },
      20: { net: 0, vat: 0 },
    };

    const platformMap: Record<Exclude<DeliveryChannel, 'Telefon Siparişi'>, { gross: number; commission: number }> = {
      'Trendyol Yemek': { gross: 0, commission: 0 },
      Getir: { gross: 0, commission: 0 },
      Yemeksepeti: { gross: 0, commission: 0 },
    };

    const waiterMap = new Map<string, { orders: number; revenue: number; tips: number }>();
    const topItemsMap = new Map<string, { name: string; qty: number; revenue: number }>();

    closedChecks.forEach((cc) => {
      totalGross += cc.total;
      totalDiscount += cc.discountAmount;
      totalComp += cc.complimentaryAmount;
      cash += cc.payments.cash;
      pos += cc.payments.pos;
      qrPay += cc.payments.qrAmount ?? 0;
      wallet += cc.payments.walletAmount ?? 0;
      tipTotal += cc.tipAmount ?? 0;
      serviceFeeTotal += cc.serviceFee ?? 0;

      if (cc.payments.mealCard > 0) {
        if (cc.payments.mealCardBrand === 'Multinet') multinet += cc.payments.mealCard;
        if (cc.payments.mealCardBrand === 'Sodexo') sodexo += cc.payments.mealCard;
        if (cc.payments.mealCardBrand === 'Ticket') ticket += cc.payments.mealCard;
      }
      openAcc += cc.payments.openAccount;

      cc.vatBreakdown.forEach((vb) => {
        vatMap[vb.rate].net += vb.net;
        vatMap[vb.rate].vat += vb.vat;
      });

      if (cc.channel === 'Trendyol Yemek' || cc.channel === 'Getir' || cc.channel === 'Yemeksepeti') {
        platformMap[cc.channel].gross += cc.total;
        platformMap[cc.channel].commission += cc.commissionAmount;
      }

      if (cc.waiterName) {
        const cur = waiterMap.get(cc.waiterName) ?? { orders: 0, revenue: 0, tips: 0 };
        cur.orders += 1;
        cur.revenue += cc.total;
        cur.tips += cc.tipAmount ?? 0;
        waiterMap.set(cc.waiterName, cur);
      }

      (cc.soldItemsSummary ?? []).forEach((it) => {
        const cur = topItemsMap.get(it.menuItemId) ?? { name: it.name, qty: 0, revenue: 0 };
        cur.qty += it.qty;
        cur.revenue += it.revenue;
        topItemsMap.set(it.menuItemId, cur);
      });
    });

    const totalVat = vatMap[1].vat + vatMap[10].vat + vatMap[20].vat;
    const totalCommission = Object.values(platformMap).reduce((s, p) => s + p.commission, 0);
    const waiterRows = Array.from(waiterMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
    const topItems = Array.from(topItemsMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      totalGross,
      totalDiscount,
      totalComp,
      cash,
      pos,
      qrPay,
      multinet,
      sodexo,
      ticket,
      openAcc,
      wallet,
      tipTotal,
      serviceFeeTotal,
      vatMap,
      totalVat,
      platformMap,
      totalCommission,
      waiterRows,
      topItems,
    };
  }, [closedChecks]);

  const cancelTotal = useMemo(
    () => cancellationLogs.reduce((s, c) => s + c.amount, 0),
    [cancellationLogs]
  );

  const wasteTotal = useMemo(
    () => wasteLogs.reduce((s, w) => s + w.estimatedLoss, 0),
    [wasteLogs]
  );

  const supplierSummary = useMemo(
    () =>
      supplierAccounts.reduce(
        (acc, sa) => ({
          totalDebt: acc.totalDebt + sa.totalDebt,
          totalPurchased: acc.totalPurchased + sa.totalPurchased,
          totalPaid: acc.totalPaid + sa.totalPaid,
        }),
        { totalDebt: 0, totalPurchased: 0, totalPaid: 0 }
      ),
    [supplierAccounts]
  );

  const filteredEntries = useMemo(
    () =>
      filter === 'all'
        ? accountingEntries
        : accountingEntries.filter((e) => e.status === filter),
    [accountingEntries, filter]
  );

  const pendingCount = useMemo(
    () => accountingEntries.filter((e) => e.status === 'Bekliyor').length,
    [accountingEntries]
  );

  const maxTopQty = Math.max(1, ...summary.topItems.map((t) => t.qty));

  const paymentRows = [
    { label: 'Nakit', value: summary.cash, tone: 'text-emerald-400' },
    { label: 'Kredi Kartı (POS)', value: summary.pos, tone: 'text-blue-400' },
    { label: 'QR Kod (Masada Ödeme)', value: summary.qrPay, tone: 'text-indigo-300' },
    { label: 'Multinet', value: summary.multinet, tone: 'text-orange-300' },
    { label: 'Sodexo', value: summary.sodexo, tone: 'text-orange-300' },
    { label: 'Ticket', value: summary.ticket, tone: 'text-orange-300' },
    { label: 'Müşteri Cüzdanı', value: summary.wallet, tone: 'text-cyan-300' },
    { label: 'Açık Hesap (Cari)', value: summary.openAcc, tone: 'text-purple-300' },
  ];

  const totalVoucherNet = useMemo(
    () => accountingEntries.reduce((s, e) => s + e.netAmount, 0),
    [accountingEntries]
  );
  const totalVoucherVat = useMemo(
    () => accountingEntries.reduce((s, e) => s + e.vatAmount, 0),
    [accountingEntries]
  );
  const totalVoucherGross = useMemo(
    () => accountingEntries.reduce((s, e) => s + e.grossAmount, 0),
    [accountingEntries]
  );

  const handleOpenSoftwareReport = (software: AccountingSoftwareTarget) => {
    setExportMenuOpen(false);
    onExportAccounting(software, 'preview');
    setZReportTarget(software);
  };

  const handlePrintZReport = () => {
    document.body.classList.add('printing-zreport');
    const cleanup = () => {
      document.body.classList.remove('printing-zreport');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  };

  const handleDownloadHtmlReport = (software: AccountingSoftwareTarget) => {
    const ts = nowTimestamp();
    const swLabel = SOFTWARE_LABELS[software];
    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>ChefOS Z Raporu - ${escapeXml(swLabel)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 24px; }
  .sheet { max-width: 960px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
  .title { font-size: 22px; font-weight: 800; margin: 0; }
  .subtitle { font-size: 13px; color: #475569; margin-top: 4px; }
  .badge { display: inline-block; background: #fff7ed; color: #c2410c; border: 1px solid #fdba74; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
  .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; background: #f8fafc; }
  .kpi-label { font-size: 11px; color: #64748b; font-weight: 600; display: block; }
  .kpi-val { font-size: 18px; font-weight: 800; margin-top: 4px; display: block; font-variant-numeric: tabular-nums; }
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; }
  .section { border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 16px; }
  .section-head { background: #f8fafc; padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 800; display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; text-align: left; }
  th { background: #f8fafc; color: #475569; font-weight: 700; }
  .num { text-align: right; font-variant-numeric: tabular-nums; font-family: ui-monospace, SFMono-Regular, monospace; }
  .tfoot td { font-weight: 800; background: #f8fafc; border-top: 2px solid #cbd5e1; }
  .print-btn { background: #f97316; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; padding: 0; } .no-print { display: none !important; } }
  @media (max-width: 700px) { .kpis, .grid-2 { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h1 class="title">Gün Sonu Z Raporu &amp; Muhasebe Özeti</h1>
        <div class="subtitle">${escapeXml(branchLabel)} · Rapor Tarihi: ${escapeXml(ts)} · Kapanan Adisyon: ${closedChecks.length}</div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="badge">Program: ${escapeXml(swLabel)}</span>
        <button class="print-btn no-print" onclick="window.print()">Yazdır / PDF</button>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi"><span class="kpi-label">Toplam Brüt Ciro</span><span class="kpi-val">${escapeXml(formatTL(summary.totalGross))}</span></div>
      <div class="kpi"><span class="kpi-label">Hesaplanan KDV</span><span class="kpi-val">${escapeXml(formatTL(summary.totalVat))}</span></div>
      <div class="kpi"><span class="kpi-label">Bahşiş &amp; Kuver</span><span class="kpi-val">${escapeXml(formatTL(summary.tipTotal + summary.serviceFeeTotal))}</span></div>
      <div class="kpi"><span class="kpi-label">Platform Komisyonu</span><span class="kpi-val">-${escapeXml(formatTL(summary.totalCommission))}</span></div>
    </div>

    <div class="grid-2">
      <div class="section">
        <div class="section-head"><span>Ödeme Kanalları Dağılımı</span><span>${escapeXml(formatTL(summary.totalGross))}</span></div>
        <table>
          <tbody>
            ${paymentRows
              .map(
                (r) =>
                  `<tr><td>${escapeXml(r.label)}</td><td class="num"><strong>${escapeXml(formatTL(r.value))}</strong></td></tr>`
              )
              .join('')}
            <tr><td>İskonto / İkram Toplamı</td><td class="num">${escapeXml(formatTL(summary.totalDiscount))} / ${escapeXml(formatTL(summary.totalComp))}</td></tr>
          </tbody>
        </table>
      </div>

      <div>
        <div class="section">
          <div class="section-head"><span>KDV Grupları</span><span>Matrah + KDV</span></div>
          <table>
            <thead><tr><th>Oran</th><th class="num">Matrah</th><th class="num">KDV</th><th class="num">Toplam</th></tr></thead>
            <tbody>
              ${([1, 10, 20] as (1 | 10 | 20)[])
                .map((rate) => {
                  const row = summary.vatMap[rate];
                  return `<tr><td>%${rate} KDV</td><td class="num">${escapeXml(formatTL(row.net))}</td><td class="num">${escapeXml(formatTL(row.vat))}</td><td class="num"><strong>${escapeXml(formatTL(row.net + row.vat))}</strong></td></tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="section">
          <div class="section-head"><span>Tedarikçi Carisi &amp; Kasa Çıkışı</span><span>${supplierAccounts.length} Tedarikçi</span></div>
          <table>
            <tbody>
              <tr><td>Toplam Stok Mal Alımı</td><td class="num">${escapeXml(formatTL(supplierSummary.totalPurchased))}</td></tr>
              <tr><td>Kasadan Ödenen</td><td class="num">-${escapeXml(formatTL(supplierSummary.totalPaid))}</td></tr>
              <tr><td><strong>Kalan Tedarikçi Borcu</strong></td><td class="num"><strong>${escapeXml(formatTL(supplierSummary.totalDebt))}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><span>Muhasebe Fiş Hareketleri</span><span>${accountingEntries.length} Fiş</span></div>
      <table>
        <thead>
          <tr>
            <th>Fiş No</th>
            <th>Tarih</th>
            <th>Fiş Türü</th>
            <th>Hesap</th>
            <th>Muhatap</th>
            <th>Ödeme Kanalı</th>
            <th class="num">Matrah</th>
            <th class="num">KDV</th>
            <th class="num">Toplam</th>
          </tr>
        </thead>
        <tbody>
          ${accountingEntries
            .map(
              (e) =>
                `<tr>
                  <td><strong>${escapeXml(e.voucherNo)}</strong></td>
                  <td>${escapeXml(e.date)}</td>
                  <td>${escapeXml(e.docType)}</td>
                  <td>${escapeXml(e.accountCode)}</td>
                  <td>${escapeXml(e.counterparty)}</td>
                  <td>${escapeXml(e.paymentChannel)}</td>
                  <td class="num">${escapeXml(formatTL(e.netAmount))}</td>
                  <td class="num">${escapeXml(formatTL(e.vatAmount))}</td>
                  <td class="num"><strong>${escapeXml(formatTL(e.grossAmount))}</strong></td>
                </tr>`
            )
            .join('')}
          <tr class="tfoot">
            <td colspan="6">GENEL FİŞ TOPLAMI</td>
            <td class="num">${escapeXml(formatTL(totalVoucherNet))}</td>
            <td class="num">${escapeXml(formatTL(totalVoucherVat))}</td>
            <td class="num">${escapeXml(formatTL(totalVoucherGross))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>`;

    triggerFileDownload(
      `chefos-z-raporu-${software.toLowerCase()}.html`,
      html,
      'text/html;charset=utf-8'
    );
    onExportAccounting(software, 'html');
  };

  const handleDownloadCsvReport = (software: AccountingSoftwareTarget) => {
    const ts = nowTimestamp();
    const swLabel = SOFTWARE_LABELS[software];
    const summaryLines = [
      ['CHEFOS GÜN SONU Z RAPORU', swLabel, branchLabel, ts].map(escapeCsvCell).join(';'),
      '',
      ['GÜN ÖZETİ', 'Tutar (TL)'].map(escapeCsvCell).join(';'),
      ...paymentRows.map((r) => [escapeCsvCell(r.label), escapeCsvCell(r.value.toFixed(2).replace('.', ','))].join(';')),
      ['Toplam Brüt Ciro', summary.totalGross.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Toplam KDV', summary.totalVat.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Bahşiş & Kuver', (summary.tipTotal + summary.serviceFeeTotal).toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Platform Komisyonu', summary.totalCommission.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Tedarikçi Mal Alımı', supplierSummary.totalPurchased.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Tedarikçiye Kasadan Ödenen', supplierSummary.totalPaid.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      ['Kalan Tedarikçi Borcu', supplierSummary.totalDebt.toFixed(2).replace('.', ',')].map(escapeCsvCell).join(';'),
      '',
      [
        'Fiş No',
        'Tarih',
        'Fiş Türü',
        'Hesap Kodu',
        'Muhatap',
        'Ödeme Kanalı',
        'Açıklama',
        'Matrah (TL)',
        'KDV (TL)',
        'Toplam (TL)',
      ]
        .map(escapeCsvCell)
        .join(';'),
      ...accountingEntries.map((e) =>
        [
          escapeCsvCell(e.voucherNo),
          escapeCsvCell(e.date),
          escapeCsvCell(e.docType),
          escapeCsvCell(e.accountCode),
          escapeCsvCell(e.counterparty),
          escapeCsvCell(e.paymentChannel),
          escapeCsvCell(e.description),
          escapeCsvCell(e.netAmount.toFixed(2).replace('.', ',')),
          escapeCsvCell(e.vatAmount.toFixed(2).replace('.', ',')),
          escapeCsvCell(e.grossAmount.toFixed(2).replace('.', ',')),
        ].join(';')
      ),
    ];

    const csv = '\uFEFF' + summaryLines.join('\r\n');
    triggerFileDownload(
      `chefos-z-raporu-${software.toLowerCase()}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
    onExportAccounting(software, 'csv');
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Segmented Sub-Views + Export Actions (Cashier-Matched) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            Muhasebe &amp; Z Raporu
          </h2>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'summary'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Gün Özeti ({closedChecks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vouchers')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'vouchers'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Fiş Havuzu ({pendingCount} bekleyen)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'audit'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Analiz &amp; Denetim
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => setZReportTarget('Genel')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold whitespace-nowrap min-h-[42px]"
          >
            <FileText size={15} className="text-orange-400" /> Z Raporu Al / Yazdır
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold whitespace-nowrap min-h-[42px]"
            >
              <Download size={15} />
              <span>Muhasebeye Aktar</span>
              <ChevronDown size={14} />
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#0F172A] border border-slate-700 shadow-2xl py-1.5 z-30 text-xs">
                <button
                  type="button"
                  onClick={() => handleOpenSoftwareReport('Logo')}
                  className="w-full px-3.5 py-2.5 text-left font-bold text-slate-100 hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText size={13} className="text-orange-400" /> Logo Tiger / Go
                  </span>
                  <span className="text-[10px] text-slate-400">Z Raporu</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSoftwareReport('Mikro')}
                  className="w-full px-3.5 py-2.5 text-left font-bold text-slate-100 hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileText size={13} className="text-orange-400" /> Mikro Fly / Run
                  </span>
                  <span className="text-[10px] text-slate-400">Z Raporu</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSoftwareReport('Zirve')}
                  className="w-full px-3.5 py-2.5 text-left font-bold text-slate-100 hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileSpreadsheet size={13} className="text-emerald-400" /> Zirve Müşavir
                  </span>
                  <span className="text-[10px] text-slate-400">Rapor &amp; Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSoftwareReport('Paraşüt')}
                  className="w-full px-3.5 py-2.5 text-left font-bold text-slate-100 hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <FileSpreadsheet size={13} className="text-emerald-400" /> Paraşüt
                  </span>
                  <span className="text-[10px] text-slate-400">Rapor &amp; Excel</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: GÜN ÖZETİ */}
      {activeTab === 'summary' && (
        <div className="space-y-5">
          {/* Clean 4-Metric Hairline Strip */}
          <div className="bg-[#111827] border border-slate-800 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            <div className="p-4">
              <span className="text-xs font-semibold text-slate-400 block">Toplam Brüt Ciro</span>
              <span className="font-mono text-2xl font-extrabold text-orange-400 tabular-nums mt-1 block">
                {formatTL(summary.totalGross)}
              </span>
            </div>
            <div className="p-4">
              <span className="text-xs font-semibold text-slate-400 block">Hesaplanan KDV</span>
              <span className="font-mono text-2xl font-extrabold text-white tabular-nums mt-1 block">
                {formatTL(summary.totalVat)}
              </span>
            </div>
            <div className="p-4">
              <span className="text-xs font-semibold text-slate-400 block">Platform Komisyonu</span>
              <span className="font-mono text-2xl font-extrabold text-red-400 tabular-nums mt-1 block">
                -{formatTL(summary.totalCommission)}
              </span>
            </div>
            <div className="p-4">
              <span className="text-xs font-semibold text-slate-400 block">Bahşiş &amp; Kuver</span>
              <span className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums mt-1 block">
                {formatTL(summary.tipTotal + summary.serviceFeeTotal)}
              </span>
            </div>
          </div>

          {/* 2-Column Clean Financial Ledgers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 7 cols: Payment Channel Ledger */}
            <div className="lg:col-span-7 bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">Ödeme Tipi Dağılımı</h3>
                <span className="font-mono text-sm font-extrabold text-orange-400 tabular-nums">
                  {formatTL(summary.totalGross)}
                </span>
              </div>
              <div className="divide-y divide-slate-800/80 px-5 text-xs">
                {paymentRows.map((row) => (
                  <div key={row.label} className="py-3 flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-300">{row.label}</span>
                    <span className={`font-mono font-bold tabular-nums ${row.tone}`}>
                      {formatTL(row.value)}
                    </span>
                  </div>
                ))}
                <div className="py-3 flex items-center justify-between gap-3 text-[11px] text-slate-400">
                  <span>Kuver · Bahşiş · İskonto · İkram</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {formatTL(summary.serviceFeeTotal, 0)} · {formatTL(summary.tipTotal, 0)} ·{' '}
                    {formatTL(summary.totalDiscount, 0)} · {formatTL(summary.totalComp, 0)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-3 text-[11px]">
                  <span className="font-semibold text-slate-300">
                    Tedarikçi Carisi (Alım · Kasadan Ödenen · Kalan Borç)
                  </span>
                  <span className="font-mono tabular-nums">
                    <span className="text-slate-300">{formatTL(supplierSummary.totalPurchased, 0)}</span>
                    {' · '}
                    <span className="text-emerald-400">-{formatTL(supplierSummary.totalPaid, 0)}</span>
                    {' · '}
                    <span className="text-amber-400 font-bold">
                      {formatTL(supplierSummary.totalDebt, 0)}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 cols: VAT & Platform Commission Ledger */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white">KDV Grupları</h3>
                  <span className="text-[11px] text-slate-400">%1 · %10 · %20</span>
                </div>
                <div className="divide-y divide-slate-800/80 px-5 text-xs font-mono tabular-nums">
                  {([1, 10, 20] as (1 | 10 | 20)[]).map((rate) => {
                    const row = summary.vatMap[rate];
                    return (
                      <div key={rate} className="py-3 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-sans font-bold text-white">%{rate} KDV</span>
                          <span className="block text-[11px] text-slate-400">
                            Matrah: {formatTL(row.net)} · KDV: {formatTL(row.vat)}
                          </span>
                        </div>
                        <span className="font-bold text-orange-400">
                          {formatTL(row.net + row.vat)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white">Platform Komisyonları</h3>
                  <span className="font-mono text-xs font-extrabold text-red-400 tabular-nums">
                    -{formatTL(summary.totalCommission)}
                  </span>
                </div>
                <div className="divide-y divide-slate-800/80 px-5 text-xs font-mono tabular-nums">
                  {(['Trendyol Yemek', 'Getir', 'Yemeksepeti'] as const).map((plat) => {
                    const row = summary.platformMap[plat];
                    return (
                      <div key={plat} className="py-3 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-sans font-bold text-white">{plat}</span>
                          <span className="block text-[11px] text-red-400">
                            Komisyon: -{formatTL(row.commission)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-200 block">{formatTL(row.gross)}</span>
                          <span className="text-[11px] text-emerald-400">
                            Net: {formatTL(row.gross - row.commission)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FİŞ HAVUZU */}
      {activeTab === 'vouchers' && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Muhasebe Köprüsü Fiş Havuzu
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {pendingCount} bekleyen · Toplam {accountingEntries.length} muhasebe fişi
              </p>
            </div>
            <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl">
              {(['all', 'Bekliyor', 'Muhasebeye Aktarıldı'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                    filter === st ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st === 'all' ? 'Tümü' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Fiş No / Tarih</th>
                  <th className="py-3 px-3 font-semibold">Fiş Türü</th>
                  <th className="py-3 px-3 font-semibold">Hesap / Muhatap</th>
                  <th className="py-3 px-3 font-semibold">Açıklama &amp; Kanal</th>
                  <th className="py-3 px-3 font-semibold text-right">Matrah + KDV</th>
                  <th className="py-3 px-3 font-semibold text-right">Toplam</th>
                  <th className="py-3 px-4 font-semibold text-right">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-orange-400">{entry.voucherNo}</div>
                      <div className="font-mono text-[10px] text-slate-500">{entry.date}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-white">{entry.docType}</td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-slate-300">{entry.accountCode}</div>
                      <div className="text-[11px] text-slate-400">{entry.counterparty}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      <div>{entry.description}</div>
                      <div className="text-[10px] text-slate-500">{entry.paymentChannel}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                      {formatTL(entry.netAmount)} + {formatTL(entry.vatAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-white tabular-nums whitespace-nowrap">
                      {formatTL(entry.grossAmount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {entry.status === 'Muhasebeye Aktarıldı' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                          <CheckCircle2 size={13} /> Aktarıldı
                        </span>
                      ) : (
                        <span className="text-orange-400 font-bold">Bekliyor</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ANALİZ & DENETİM */}
      {activeTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Waiter Performance */}
          <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
              <Award size={15} className="text-orange-400" />
              <h3 className="text-sm font-extrabold text-white">Garson Performansı</h3>
            </div>
            {summary.waiterRows.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 px-5 text-center">
                Henüz garson bazlı kapalı adisyon yok.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80 px-5 text-xs">
                {summary.waiterRows.map((w) => (
                  <div key={w.name} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-white">{w.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {w.orders} hesap · Bahşiş: {formatTL(w.tips)}
                      </p>
                    </div>
                    <span className="font-mono font-extrabold text-orange-400 tabular-nums">
                      {formatTL(w.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Selling Products */}
          <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
              <TrendingUp size={15} className="text-emerald-400" />
              <h3 className="text-sm font-extrabold text-white">En Çok Satanlar</h3>
            </div>
            {summary.topItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 px-5 text-center">
                Adisyon kapandıkça ürün sıralaması burada oluşur.
              </p>
            ) : (
              <div className="p-5 space-y-3 text-xs">
                {summary.topItems.map((it) => {
                  const pct = Math.max(8, Math.round((it.qty / maxTopQty) * 100));
                  return (
                    <div key={it.name} className="space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="font-bold text-white truncate">{it.name}</span>
                        <span className="font-mono text-slate-300 shrink-0 tabular-nums">
                          {it.qty} ad · {formatTL(it.revenue, 0)}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cancellation & Waste Audit Summary */}
          <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-extrabold text-white">
                <AlertTriangle size={15} className="text-red-400" /> İptal &amp; Fire
              </span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {formatTL(cancelTotal + wasteTotal, 0)}
              </span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-800 border-b border-slate-800 text-xs">
              <div className="p-3.5">
                <span className="text-[11px] text-slate-400 block">İptal ({cancellationLogs.length})</span>
                <span className="font-mono text-base font-extrabold text-red-400 tabular-nums">
                  {formatTL(cancelTotal)}
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] text-slate-400 block">Fire ({wasteLogs.length})</span>
                <span className="font-mono text-base font-extrabold text-orange-400 tabular-nums">
                  {formatTL(wasteTotal)}
                </span>
              </div>
            </div>
            <div className="divide-y divide-slate-800/80 px-5 text-[11px] max-h-60 overflow-y-auto">
              {cancellationLogs.slice(0, 4).map((c) => (
                <div key={c.id} className="py-2.5 flex justify-between gap-2 text-slate-300">
                  <span className="truncate">
                    <strong className="text-red-400">İptal:</strong> {c.qty}x {c.itemName} ({c.approvedBy})
                  </span>
                  <span className="font-mono text-red-300 shrink-0 tabular-nums">
                    {formatTL(c.amount, 0)}
                  </span>
                </div>
              ))}
              {wasteLogs.slice(0, 4).map((w) => (
                <div key={w.id} className="py-2.5 flex justify-between gap-2 text-slate-300">
                  <span className="truncate">
                    <strong className="text-orange-400">Fire:</strong> {w.ingredientName} ({w.reason})
                  </span>
                  <span className="font-mono text-orange-300 shrink-0 tabular-nums">
                    {formatTL(w.estimatedLoss, 0)}
                  </span>
                </div>
              ))}
              {cancellationLogs.length === 0 && wasteLogs.length === 0 && (
                <p className="text-slate-500 text-center py-6">Kayıtlı iptal veya fire yok.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANLAŞILIR Z RAPORU & MUHASEBE AKTARIM ÖN İZLEMESİ MODALI */}
      {zReportTarget && (
        <div className="zreport-print-backdrop fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="zreport-print-sheet bg-white text-slate-900 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Modal Action Header (hidden when printing) */}
            <div className="no-print sticky top-0 z-10 bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText size={18} className="text-orange-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate">
                    Z Raporu · {SOFTWARE_LABELS[zReportTarget]}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Okunaklı Gün Sonu Raporu &amp; Muhasebe Dökümü
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintZReport}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                >
                  <Printer size={14} /> Yazdır / PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadHtmlReport(zReportTarget)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold"
                >
                  <Download size={14} /> Rapor İndir (HTML)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCsvReport(zReportTarget)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <FileSpreadsheet size={14} /> Excel (CSV)
                </button>
                {(zReportTarget === 'Logo' || zReportTarget === 'Mikro') && (
                  <button
                    type="button"
                    onClick={() => onExportAccounting(zReportTarget, 'xml')}
                    title="Muhasebe programına doğrudan içe aktarım için ham XML dosyası"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold"
                  >
                    <FileCode2 size={13} /> ERP XML
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setZReportTarget(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  aria-label="Kapat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Clean White-Paper Printable Z-Report Sheet */}
            <div className="p-6 sm:p-8 space-y-6 text-xs">
              {/* Report Title Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    GÜN SONU Z RAPORU &amp; MUHASEBE ÖZETİ
                  </h2>
                  <p className="text-slate-600 mt-1">
                    {branchLabel} · Kapanan Adisyon: <strong>{closedChecks.length}</strong> · Rapor
                    Tarihi: <span className="font-mono">{nowTimestamp()}</span>
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-800 font-bold">
                  Hedef Program: {SOFTWARE_LABELS[zReportTarget]}
                </div>
              </div>

              {/* 4 Main KPI Summary Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Toplam Brüt Ciro
                  </span>
                  <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5 block">
                    {formatTL(summary.totalGross)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Hesaplanan KDV
                  </span>
                  <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5 block">
                    {formatTL(summary.totalVat)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Bahşiş &amp; Kuver
                  </span>
                  <span className="font-mono text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5 block">
                    {formatTL(summary.tipTotal + summary.serviceFeeTotal)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Platform Komisyonu
                  </span>
                  <span className="font-mono text-lg font-extrabold text-red-600 tabular-nums mt-0.5 block">
                    -{formatTL(summary.totalCommission)}
                  </span>
                </div>
              </div>

              {/* Payment Channels & VAT + Suppliers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex justify-between font-extrabold text-slate-800">
                    <span>Ödeme Kanalları Dağılımı</span>
                    <span className="font-mono tabular-nums">{formatTL(summary.totalGross)}</span>
                  </div>
                  <div className="divide-y divide-slate-100 px-4">
                    {paymentRows.map((row) => (
                      <div key={row.label} className="py-2 flex justify-between gap-2">
                        <span className="text-slate-700 font-medium">{row.label}</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatTL(row.value)}
                        </span>
                      </div>
                    ))}
                    <div className="py-2 flex justify-between gap-2 text-slate-600">
                      <span>İskonto / İkram Toplamı</span>
                      <span className="font-mono tabular-nums">
                        {formatTL(summary.totalDiscount)} / {formatTL(summary.totalComp)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-extrabold text-slate-800">
                      KDV Grupları (%1 · %10 · %20)
                    </div>
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/60 text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">Oran</th>
                          <th className="py-2 px-3 text-right">Matrah</th>
                          <th className="py-2 px-3 text-right">KDV</th>
                          <th className="py-2 px-3 text-right">Toplam</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {([1, 10, 20] as (1 | 10 | 20)[]).map((rate) => {
                          const row = summary.vatMap[rate];
                          return (
                            <tr key={rate}>
                              <td className="py-2 px-3 font-sans font-bold text-slate-800">
                                %{rate} KDV
                              </td>
                              <td className="py-2 px-3 text-right">{formatTL(row.net)}</td>
                              <td className="py-2 px-3 text-right">{formatTL(row.vat)}</td>
                              <td className="py-2 px-3 text-right font-bold">
                                {formatTL(row.net + row.vat)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-extrabold text-slate-800">
                      Tedarikçi Carisi &amp; Kasa Ödemeleri
                    </div>
                    <div className="divide-y divide-slate-100 px-4">
                      <div className="py-2 flex justify-between">
                        <span className="text-slate-600">Toplam Stok Mal Alımı</span>
                        <span className="font-mono font-bold tabular-nums">
                          {formatTL(supplierSummary.totalPurchased)}
                        </span>
                      </div>
                      <div className="py-2 flex justify-between">
                        <span className="text-slate-600">Kasadan Ödenen</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          -{formatTL(supplierSummary.totalPaid)}
                        </span>
                      </div>
                      <div className="py-2 flex justify-between font-bold">
                        <span className="text-slate-900">Kalan Tedarikçi Borcu</span>
                        <span className="font-mono text-amber-700 tabular-nums">
                          {formatTL(supplierSummary.totalDebt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Accounting Voucher Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="font-extrabold text-slate-800">
                    Muhasebe Fiş Hareketleri ({accountingEntries.length} Fiş)
                  </span>
                  <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                    Toplam: {formatTL(totalVoucherGross)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Fiş No</th>
                        <th className="py-2 px-2">Tarih</th>
                        <th className="py-2 px-2">Fiş Türü</th>
                        <th className="py-2 px-2">Hesap</th>
                        <th className="py-2 px-2">Muhatap</th>
                        <th className="py-2 px-2">Kanal</th>
                        <th className="py-2 px-2 text-right">Matrah</th>
                        <th className="py-2 px-2 text-right">KDV</th>
                        <th className="py-2 px-3 text-right">Toplam</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {accountingEntries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                            {entry.voucherNo}
                          </td>
                          <td className="py-2 px-2 font-mono text-slate-600 whitespace-nowrap">
                            {entry.date}
                          </td>
                          <td className="py-2 px-2 font-semibold text-slate-800">{entry.docType}</td>
                          <td className="py-2 px-2 font-mono text-slate-600">{entry.accountCode}</td>
                          <td className="py-2 px-2 text-slate-700">{entry.counterparty}</td>
                          <td className="py-2 px-2 text-slate-600">{entry.paymentChannel}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {formatTL(entry.netAmount)}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {formatTL(entry.vatAmount)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatTL(entry.grossAmount)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-extrabold border-t-2 border-slate-300">
                        <td colSpan={6} className="py-2.5 px-3 text-slate-900">
                          GENEL FİŞ TOPLAMI
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {formatTL(totalVoucherNet)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {formatTL(totalVoucherVat)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-orange-700 tabular-nums">
                          {formatTL(totalVoucherGross)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
