import React, { useState, useMemo } from 'react';
import { Transaction, StoreSettings, Product } from '../types';
import {
  formatRupiah,
  formatDateIndonesian,
  formatShortDate,
} from '../utils/format';
import {
  exportBackupDataJSON,
  importBackupDataJSON,
  clearAllStoreData,
} from '../utils/storage';
import {
  exportRecapToExcel,
  exportReportToPDF,
} from '../utils/exporter';
import {
  Download,
  Upload,
  Database,
  TrendingUp,
  DollarSign,
  QrCode,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Trash2,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Archive,
  Eye,
  X,
  ShoppingBag,
  Printer,
} from 'lucide-react';

interface BackupRekapTabProps {
  transactions: Transaction[];
  products?: Product[];
  settings: StoreSettings;
  onDataRestored: () => void;
}

export const BackupRekapTab: React.FC<BackupRekapTabProps> = ({
  transactions,
  products = [],
  settings,
  onDataRestored,
}) => {
  // Custom Date Range State for Rekap PDF/Excel Export
  const [startDate, setStartDate] = useState<string>(
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // File import state & Clear modal
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState<boolean>(false);
  const [actionAlertMsg, setActionAlertMsg] = useState<string | null>(null);
  const [selectedDetailDate, setSelectedDetailDate] = useState<string | null>(null);

  // Detail Data Transaksi untuk Tanggal yang dipilih
  const detailTxs = useMemo(() => {
    if (!selectedDetailDate) return [];
    return transactions.filter((t) => t.date === selectedDetailDate);
  }, [transactions, selectedDetailDate]);

  const detailSummary = useMemo(() => {
    let cash = 0, qris = 0, kasbon = 0, grand = 0;
    const soldMap = new Map<string, { qty: number; revenue: number; category: string }>();

    detailTxs.forEach((t) => {
      grand += t.totalAmount;
      if (t.paymentMethod === 'Cash') cash += t.totalAmount;
      else if (t.paymentMethod === 'QRIS') qris += t.totalAmount;
      else if (t.paymentMethod === 'Kasbon') kasbon += t.totalAmount;

      (t.items || []).forEach((i) => {
        if (!i || !i.product) return;
        const name = i.product.name || 'Barang';
        const existing = soldMap.get(name) || {
          qty: 0,
          revenue: 0,
          category: i.product.category || 'Umum',
        };
        soldMap.set(name, {
          qty: existing.qty + (i.qty || 0),
          revenue: existing.revenue + (i.subtotal || 0),
          category: i.product.category || 'Umum',
        });
      });
    });

    return {
      cash,
      qris,
      kasbon,
      grand,
      count: detailTxs.length,
      soldList: Array.from(soldMap.entries()).map(([productName, val]) => ({
        productName,
        category: val.category,
        totalQty: val.qty,
        totalRevenue: val.revenue,
      })),
    };
  }, [detailTxs]);

  // ALL-TIME ACCUMULATION CARDS
  const accumulation = useMemo(() => {
    let totalCash = 0;
    let totalQRIS = 0;
    let totalKasbon = 0;

    transactions.forEach((tx) => {
      if (tx.paymentMethod === 'Cash') {
        totalCash += tx.totalAmount;
      } else if (tx.paymentMethod === 'QRIS') {
        totalQRIS += tx.totalAmount;
      } else if (tx.paymentMethod === 'Kasbon') {
        totalKasbon += tx.totalAmount;
      }
    });

    return {
      totalCash,
      totalQRIS,
      totalKasbon,
      grandTotal: totalCash + totalQRIS,
      transactionCount: transactions.length,
    };
  }, [transactions]);

  // DAILY RECAPITULATION TABLE (Group by date)
  const dailyRecap = useMemo(() => {
    const map = new Map<
      string,
      {
        date: string;
        totalTransactions: number;
        totalCash: number;
        totalQRIS: number;
        totalKasbon: number;
        grandTotal: number;
        soldSummary: Map<string, number>;
        transactionsList: Transaction[];
      }
    >();

    transactions.forEach((tx) => {
      const dateKey = tx.date;
      let existing = map.get(dateKey);

      if (!existing) {
        existing = {
          date: dateKey,
          totalTransactions: 0,
          totalCash: 0,
          totalQRIS: 0,
          totalKasbon: 0,
          grandTotal: 0,
          soldSummary: new Map<string, number>(),
          transactionsList: [],
        };
        map.set(dateKey, existing);
      }

      existing.totalTransactions += 1;
      existing.transactionsList.push(tx);

      if (tx.paymentMethod === 'Cash') {
        existing.totalCash += tx.totalAmount;
        existing.grandTotal += tx.totalAmount;
      } else if (tx.paymentMethod === 'QRIS') {
        existing.totalQRIS += tx.totalAmount;
        existing.grandTotal += tx.totalAmount;
      } else if (tx.paymentMethod === 'Kasbon') {
        existing.totalKasbon += tx.totalAmount;
      }

      (tx.items || []).forEach((item) => {
        if (!item || !item.product) return;
        const name = item.product.name || 'Barang';
        const currentQty = existing!.soldSummary.get(name) || 0;
        existing!.soldSummary.set(name, currentQty + (item.qty || 0));
      });
    });

    // Sort by date descending
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [transactions]);

  // Filtered transactions for custom date range export
  const rangeTransactions = useMemo(() => {
    return transactions.filter(
      (tx) => tx.date >= startDate && tx.date <= endDate
    );
  }, [transactions, startDate, endDate]);

  const rangeSummary = useMemo(() => {
    let totalCash = 0;
    let totalQRIS = 0;
    let totalKasbon = 0;

    rangeTransactions.forEach((tx) => {
      if (tx.paymentMethod === 'Cash') totalCash += tx.totalAmount;
      if (tx.paymentMethod === 'QRIS') totalQRIS += tx.totalAmount;
      if (tx.paymentMethod === 'Kasbon') totalKasbon += tx.totalAmount;
    });

    return {
      totalCash,
      totalQRIS,
      totalKasbon,
      grandTotal: totalCash + totalQRIS,
    };
  }, [rangeTransactions]);

  // Range Sold Items Summary
  const rangeSoldItemsSummary = useMemo(() => {
    const map = new Map<
      string,
      { productId: string; productName: string; category: string; totalQty: number; totalRevenue: number }
    >();

    rangeTransactions.forEach((tx) => {
      (tx.items || []).forEach((item) => {
        if (!item || !item.product) return;
        const id = item.product.id || 'p_unknown';
        const existing = map.get(id);

        if (existing) {
          existing.totalQty += item.qty || 0;
          existing.totalRevenue += item.subtotal || 0;
        } else {
          map.set(id, {
            productId: id,
            productName: item.product.name || 'Barang',
            category: item.product.category || 'Umum',
            totalQty: item.qty || 0,
            totalRevenue: item.subtotal || 0,
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => b.totalQty - a.totalQty);
  }, [rangeTransactions]);

  // JSON Download Backup
  const handleDownloadJSON = () => {
    const jsonStr = exportBackupDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_KasirSimple_${settings.storeName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // JSON Restore Backup
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const res = importBackupDataJSON(content);
        setImportStatus(res.message);
        if (res.success) {
          onDataRestored();
        }
      }
    };
    reader.readAsText(file);
  };

  // Clear data
  const handleConfirmClearAll = () => {
    clearAllStoreData();
    onDataRestored();
    setShowClearConfirmModal(false);
    setActionAlertMsg('Seluruh data transaksi, katalog, dan pengaturan berhasil dibersihkan.');
    setTimeout(() => setActionAlertMsg(null), 4000);
  };

  // Export Range Excel
  const handleExportRangeExcel = () => {
    if (dailyRecap.length === 0) {
      setActionAlertMsg('Belum ada data rekapitulasi pada rentang tanggal ini untuk diexport.');
      setTimeout(() => setActionAlertMsg(null), 4000);
      return;
    }
    exportRecapToExcel(dailyRecap, settings.storeName, rangeSoldItemsSummary);
  };

  // Export Range PDF
  const handleExportRangePDF = () => {
    if (rangeTransactions.length === 0) {
      setActionAlertMsg('Tidak ada data transaksi pada rentang tanggal tersebut.');
      setTimeout(() => setActionAlertMsg(null), 4000);
      return;
    }
    const title = `Periode ${formatShortDate(startDate)} - ${formatShortDate(endDate)}`;
    exportReportToPDF(rangeTransactions, title, settings, rangeSummary, rangeSoldItemsSummary);
  };

  return (
    <div className="space-y-6">

      {actionAlertMsg && (
        <div className="p-3 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 text-xs font-medium flex items-center justify-between animate-in fade-in">
          <span>{actionAlertMsg}</span>
          <button onClick={() => setActionAlertMsg(null)} className="text-amber-700 hover:text-amber-900 font-bold text-xs cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* 1. AKUMULASI PENJUALAN TOTAL (All Time Stats) */}
      <div>
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Archive className="w-4 h-4 text-indigo-600" />
          <span>Akumulasi Pendapatan Keseluruhan (All Time)</span>
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Akumulasi Cash</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
            <div className="mt-2">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                {formatRupiah(accumulation.totalCash)}
              </h3>
              <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">Total Uang Tunai</p>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Akumulasi QRIS</span>
              <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
            <div className="mt-2">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                {formatRupiah(accumulation.totalQRIS)}
              </h3>
              <p className="text-[11px] text-purple-600 mt-0.5 font-medium">Total Nontunai</p>
            </div>
          </div>

          <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-4 sm:p-5 rounded-2xl text-white shadow-md shadow-indigo-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-indigo-100">Total Akumulasi</span>
              <div className="p-2 rounded-xl bg-white/20 text-white backdrop-blur-xs">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
            <div className="mt-2">
              <h3 className="text-lg sm:text-xl font-extrabold">
                {formatRupiah(accumulation.grandTotal)}
              </h3>
              <p className="text-[11px] text-indigo-100 mt-0.5 font-medium">
                {accumulation.transactionCount} Transaksi Tercatat
              </p>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Akumulasi Kasbon</span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
            <div className="mt-2">
              <h3 className="text-lg sm:text-xl font-bold text-amber-600">
                {formatRupiah(accumulation.totalKasbon)}
              </h3>
              <p className="text-[11px] text-amber-600 mt-0.5 font-medium">Belum Lunas</p>
            </div>
          </div>

        </div>
      </div>

      {/* 2. FITUR PENCADANGAN OFFLINE & CUSTOM RANGE PDF/EXCEL REKAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* BACKUP & RESTORE OFFLINE (JSON) (6 cols) */}
        <div className="lg:col-span-6 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Database className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Pencadangan Data Offline (JSON)</h3>
              <p className="text-xs text-slate-500">Simpan & restore seluruh database aplikasi secara lokal</p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">📌 Cadangan Aman tanpa Server</p>
            <p>
              Unduh file backup JSON secara teratur untuk mengamankan riwayat transaksi dan katalog barang Anda di komputer/HP.
            </p>
          </div>

          {importStatus && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{importStatus}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleDownloadJSON}
              className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download Backup JSON</span>
            </button>

            <label className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>Restore/Impor JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              onClick={() => setShowClearConfirmModal(true)}
              className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1.5 p-1.5 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Bersihkan Seluruh Data Browser</span>
            </button>
          </div>
        </div>

        {/* CETAK REKAP CUSTOM RENTANG TANGGAL (PDF / EXCEL) (6 cols) */}
        <div className="lg:col-span-6 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Calendar className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Cetak Rekap Custom Range</h3>
              <p className="text-xs text-slate-500">Download rekap bulanan / rentang tanggal khusus</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dari Tanggal
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs flex justify-between items-center">
            <span className="text-slate-600 font-medium">Transaksi Ditemukan:</span>
            <span className="font-bold text-indigo-700 text-sm">
              {rangeTransactions.length} Transaksi ({formatRupiah(rangeSummary.grandTotal)})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={handleExportRangePDF}
              className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <FileText className="w-4 h-4" />
              <span>Download PDF Rentang</span>
            </button>

            <button
              onClick={handleExportRangeExcel}
              className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel Rekap All</span>
            </button>
          </div>
        </div>

      </div>

      {/* 3. TABEL REKAPITULASI PENDAPATAN PER HARI */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="pb-4 mb-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-base">
            Tabel Rekapitulasi Pendapatan Per Hari
          </h3>
          <p className="text-xs text-slate-500">
            Ringkasan omset dan barang terjual per tanggal
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3 text-center">Transaksi</th>
                <th className="p-3 text-right">Cash</th>
                <th className="p-3 text-right">QRIS</th>
                <th className="p-3 text-right">Kasbon</th>
                <th className="p-3 text-right">Grand Total</th>
                <th className="p-3">Ringkasan Produk Terjual</th>
                <th className="p-3 text-center">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {dailyRecap.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    Belum ada riwayat rekapitulasi harian.
                  </td>
                </tr>
              ) : (
                dailyRecap.map((row) => {
                  const soldItems = Array.from(row.soldSummary.entries());
                  return (
                    <tr key={row.date} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                        {formatDateIndonesian(row.date)}
                      </td>

                      <td className="p-3 text-center font-semibold text-slate-700">
                        {row.totalTransactions} x
                      </td>

                      <td className="p-3 text-right text-emerald-600 font-bold">
                        {formatRupiah(row.totalCash)}
                      </td>

                      <td className="p-3 text-right text-purple-600 font-bold">
                        {formatRupiah(row.totalQRIS)}
                      </td>

                      <td className="p-3 text-right text-amber-600 font-bold">
                        {formatRupiah(row.totalKasbon)}
                      </td>

                      <td className="p-3 text-right text-indigo-700 font-extrabold text-sm">
                        {formatRupiah(row.grandTotal)}
                      </td>

                      <td className="p-3 max-w-[240px]">
                        <div className="flex flex-wrap gap-1">
                          {soldItems.slice(0, 3).map(([name, count]) => (
                            <span
                              key={name}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium"
                            >
                              {name} ({count})
                            </span>
                          ))}
                          {soldItems.length > 3 && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[10px] font-bold">
                              +{soldItems.length - 3} jenis lagi
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailDate(row.date)}
                          className="px-2.5 py-1 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs border border-indigo-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Cek Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL KONFIRMASI BERSIHKAN DATA BROWSER */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Bersihkan Seluruh Data</h3>
                <p className="text-xs text-slate-500">Peringatan Penghapusan Permanen</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-rose-50 p-3.5 rounded-xl border border-rose-200">
              Seluruh data transaksi, katalog barang, dan pengaturan toko akan <strong>DIHAPUS PERMANEN</strong> dari browser ini. Apakah Anda yakin?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirmModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-200 transition-colors cursor-pointer"
              >
                Hapus Semua Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CEK DETAIL TRANSAKSI HARIAN (PER TANGGAL) */}
      {selectedDetailDate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Detail Transaksi & Omset Harian
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Tanggal: {formatDateIndonesian(selectedDetailDate)} ({detailSummary.count} transaksi)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailDate(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Summary Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Cash</span>
                <span className="text-sm font-extrabold text-emerald-700">{formatRupiah(detailSummary.cash)}</span>
              </div>
              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl">
                <span className="text-[10px] font-bold text-purple-800 uppercase block">Total QRIS</span>
                <span className="text-sm font-extrabold text-purple-700">{formatRupiah(detailSummary.qris)}</span>
              </div>
              <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl">
                <span className="text-[10px] font-bold text-amber-800 uppercase block">Kasbon / Belum Bayar</span>
                <span className="text-sm font-extrabold text-amber-700">{formatRupiah(detailSummary.kasbon)}</span>
              </div>
              <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl">
                <span className="text-[10px] font-bold text-indigo-800 uppercase block">Grand Total</span>
                <span className="text-sm font-extrabold text-indigo-700">{formatRupiah(detailSummary.grand)}</span>
              </div>
            </div>

            {/* SECTION 1: TABEL TRANSAKSI INDIVIDUAL */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                <span>Rincian Transaksi ({detailSummary.count})</span>
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-tight border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Invoice</th>
                      <th className="p-2.5">Waktu</th>
                      <th className="p-2.5">Pelanggan</th>
                      <th className="p-2.5">Daftar Barang</th>
                      <th className="p-2.5">Metode</th>
                      <th className="p-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailTxs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-slate-400">Tidak ada transaksi.</td>
                      </tr>
                    ) : (
                      detailTxs.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900 whitespace-nowrap">{tx.invoiceNo}</td>
                          <td className="p-2.5 text-slate-600 whitespace-nowrap">{tx.time}</td>
                          <td className="p-2.5 text-slate-800">{tx.customerName || '-'}</td>
                          <td className="p-2.5 text-slate-700">
                            {(tx.items || []).map((i) => `${i?.product?.name || 'Barang'} (x${i?.qty || 0})`).join(', ')}
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tx.paymentMethod === 'Cash' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              tx.paymentMethod === 'QRIS' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                              'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {tx.paymentMethod === 'Kasbon' ? 'Belum Bayar' : tx.paymentMethod}
                            </span>
                          </td>
                          <td className="p-2.5 text-right font-extrabold text-slate-900">{formatRupiah(tx.totalAmount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 2: TABEL BARANG TERJUAL TANGGAL INI */}
            {detailSummary.soldList.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>Barang Terjual Pada Tanggal Ini ({detailSummary.soldList.length} Produk)</span>
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-tight border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Nama Barang</th>
                        <th className="p-2.5">Kategori</th>
                        <th className="p-2.5 text-center">Jumlah Terjual</th>
                        <th className="p-2.5 text-right">Total Omset</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailSummary.soldList.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900">{item.productName}</td>
                          <td className="p-2.5 text-slate-600">{item.category}</td>
                          <td className="p-2.5 text-center font-bold text-indigo-600">{item.totalQty} item</td>
                          <td className="p-2.5 text-right font-bold text-emerald-700">{formatRupiah(item.totalRevenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportReportToPDF(
                    detailTxs,
                    formatDateIndonesian(selectedDetailDate),
                    settings,
                    { totalCash: detailSummary.cash, totalQRIS: detailSummary.qris, totalKasbon: detailSummary.kasbon, grandTotal: detailSummary.grand },
                    detailSummary.soldList
                  )}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>Download PDF Tanggal Ini</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportRecapToExcel(
                    [{
                      date: selectedDetailDate,
                      totalTransactions: detailSummary.count,
                      totalCash: detailSummary.cash,
                      totalQRIS: detailSummary.qris,
                      totalKasbon: detailSummary.kasbon,
                      grandTotal: detailSummary.grand
                    }],
                    settings.storeName || 'Toko',
                    detailSummary.soldList
                  )}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Export Excel Tanggal Ini</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDetailDate(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
