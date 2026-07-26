import React, { useState } from 'react';
import { StoreSettings, Transaction, Product } from '../types';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  sendTransactionToGoogleSheets,
  sendProductsToGoogleSheets,
  sendBackupToGoogleSheets,
} from '../utils/googleSheets';
import {
  Settings,
  Store,
  Phone,
  MapPin,
  FileText,
  Cloud,
  Copy,
  Check,
  Send,
  Sparkles,
  ShieldCheck,
  Info,
  Package,
  Database,
  RefreshCw,
} from 'lucide-react';

interface PengaturanTabProps {
  settings: StoreSettings;
  products?: Product[];
  transactions?: Transaction[];
  onSaveSettings: (settings: StoreSettings) => void;
  sampleTransaction?: Transaction;
}

export const PengaturanTab: React.FC<PengaturanTabProps> = ({
  settings,
  products = [],
  transactions = [],
  onSaveSettings,
  sampleTransaction,
}) => {
  const [storeName, setStoreName] = useState(settings.storeName || '');
  const [storeAddress, setStoreAddress] = useState(settings.storeAddress || '');
  const [storePhone, setStorePhone] = useState(settings.storePhone || '');
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter || '');
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState(settings.googleSheetsUrl || '');
  const [autoSync, setAutoSync] = useState(settings.autoSyncGoogleSheets || false);
  const [enableUnitPrice, setEnableUnitPrice] = useState(settings.enableUnitPrice ?? true);
  const [enableReceiptModal, setEnableReceiptModal] = useState(settings.enableReceiptModal ?? true);
  const [enableQuickManualEntry, setEnableQuickManualEntry] = useState(settings.enableQuickManualEntry ?? false);
  const [enableCustomerName, setEnableCustomerName] = useState(settings.enableCustomerName ?? true);
  const [enableCashChangeCalculation, setEnableCashChangeCalculation] = useState(settings.enableCashChangeCalculation ?? true);
  const [enableCostPrice, setEnableCostPrice] = useState(settings.enableCostPrice ?? false);
  const [enableStockManagement, setEnableStockManagement] = useState(settings.enableStockManagement ?? false);
  const [enableCartList, setEnableCartList] = useState(settings.enableCartList ?? false);

  const [copiedScript, setCopiedScript] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();

    const updated: StoreSettings = {
      storeName: storeName.trim() || 'Toko Kasir',
      storeAddress: storeAddress.trim(),
      storePhone: storePhone.trim(),
      receiptFooter: receiptFooter.trim(),
      googleSheetsUrl: googleSheetsUrl.trim(),
      autoSyncGoogleSheets: autoSync,
      enableUnitPrice,
      enableReceiptModal,
      enableQuickManualEntry,
      enableCustomerName,
      enableCashChangeCalculation,
      enableCostPrice,
      enableStockManagement,
      enableCartList,
    };

    onSaveSettings(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleSyncProductsToSheets = async () => {
    if (!googleSheetsUrl.trim()) {
      setTestStatus({
        success: false,
        message: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
      });
      return;
    }

    setIsTesting(true);
    setTestStatus(null);
    const res = await sendProductsToGoogleSheets(googleSheetsUrl.trim(), products);
    setIsTesting(false);
    setTestStatus(res);
  };

  const handleSyncBackupToSheets = async () => {
    if (!googleSheetsUrl.trim()) {
      setTestStatus({
        success: false,
        message: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
      });
      return;
    }

    setIsTesting(true);
    setTestStatus(null);
    const res = await sendBackupToGoogleSheets(googleSheetsUrl.trim(), transactions, products, settings);
    setIsTesting(false);
    setTestStatus(res);
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleTestGoogleSheets = async () => {
    if (!googleSheetsUrl.trim()) {
      setTestStatus({
        success: false,
        message: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
      });
      return;
    }

    setIsTesting(true);
    setTestStatus(null);

    const dummyTx: Transaction = sampleTransaction || {
      id: 'tx_test_' + Date.now(),
      invoiceNo: 'INV-TEST-001',
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toLocaleTimeString('id-ID'),
      items: [
        {
          product: {
            id: 'p1',
            name: 'Uji Coba Produk Sync',
            price: 10000,
            category: 'Uji',
            createdAt: new Date().toISOString(),
          },
          qty: 1,
          subtotal: 10000,
        },
      ],
      totalAmount: 10000,
      paymentMethod: 'Cash',
      amountPaid: 10000,
      change: 0,
      customerName: 'Tester Google Sheets',
      createdAt: new Date().toISOString(),
    };

    const res = await sendTransactionToGoogleSheets(googleSheetsUrl.trim(), dummyTx);
    setIsTesting(false);
    setTestStatus(res);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* LEFT COLUMN: BRANDING & STORE PROFILE FORM (6 cols) */}
      <div className="lg:col-span-6 space-y-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          
          <div className="flex items-center space-x-2 pb-4 mb-4 border-b border-slate-100">
            <Store className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Profil & Branding Usaha</h2>
              <p className="text-xs text-slate-500">Edit nama dan identitas toko untuk header & struk</p>
            </div>
          </div>

          {savedNotice && (
            <div className="p-3 mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Pengaturan berhasil disimpan!</span>
            </div>
          )}

          <form onSubmit={handleSaveAll} className="space-y-4">
            
            {/* Nama Usaha */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Usaha / Toko <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Toko Berkah Utama"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Nama ini akan langsung merubah judul di header dan cetak struk secara dinamis.
              </p>
            </div>

            {/* Alamat Usaha */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Toko / Usaha
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Jl. Pemuda No. 123, Jakarta"
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* No Telepon */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="e.g. 0812-3456-7890"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Pesan Kaki Struk */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pesan / Catatan Kaki Struk
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Terima kasih telah berbelanja!"
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* TOGGLE MODE FLEXIBILITAS */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <span className="block text-xs font-bold text-slate-800">
                Fitur & Fleksibilitas Transaksi Kasir
              </span>

              {/* Toggle Pop-up Struk Otomatis */}
              <div className="flex items-start justify-between p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Pop-up Struk Otomatis Selesai Transaksi</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableReceiptModal 
                      ? 'Aktif: Struk cetak/download langsung muncul otomatis di layar setelah simpan.' 
                      : 'Nonaktif: Transaksi langsung tersimpan cepat tanpa pop-up (bebas ribet).'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableReceiptModal}
                  onChange={(e) => setEnableReceiptModal(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

              {/* Toggle Input Nama Pelanggan */}
              <div className="flex items-start justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Fitur Form Nama Pelanggan</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableCustomerName
                      ? 'Aktif: Menampilkan kolom input Nama Pelanggan saat melakukan transaksi di kasir.'
                      : 'Nonaktif: Sembunyikan kolom Nama Pelanggan agar proses transaksi lebih cepat.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableCustomerName}
                  onChange={(e) => setEnableCustomerName(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

              {/* Toggle Hitung Uang Bayar & Kembalian */}
              <div className="flex items-start justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Hitung Uang Bayar & Kembalian</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableCashChangeCalculation
                      ? 'Aktif: Kasir wajib menginput nominal Uang Dibayar untuk menghitung kembalian otomatis.'
                      : 'Nonaktif: Uang bayar otomatis disamakan dengan total belanja tanpa perlu dihitung kembalian.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableCashChangeCalculation}
                  onChange={(e) => setEnableCashChangeCalculation(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

              {/* Toggle Fitur Harga Modal (HPP) & Hitung Profit */}
              <div className="flex items-start justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Fitur Input Harga Modal (HPP) & Profit</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableCostPrice
                      ? 'Aktif: Sediakan kolom Harga Modal di katalog untuk pencatatan keuntungan/profit.'
                      : 'Nonaktif: Sembunyikan kolom Harga Modal (fokus hanya ke Harga Jual Satuan).'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableCostPrice}
                  onChange={(e) => setEnableCostPrice(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

              {/* Toggle Fitur Kelola Stok Barang */}
              <div className="flex items-start justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Fitur Kelola Jumlah Stok Barang</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableStockManagement
                      ? 'Aktif: Tampilkan jumlah stok di katalog dan kurangi otomatis saat ada penjualan.'
                      : 'Nonaktif: Sembunyikan jumlah stok di menu katalog.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableStockManagement}
                  onChange={(e) => setEnableStockManagement(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

              {/* Toggle Daftar Belanjaan / Multiple Item Cart */}
              <div className="flex items-start justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="pr-2">
                  <span className="text-xs font-bold text-slate-900 block">Tampilkan List Keranjang Belanja Multiple-Item</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {enableCartList
                      ? 'Aktif: Menampilkan list antrean keranjang belanja untuk mengumpulkan banyak barang.'
                      : 'Nonaktif (Rekomendasi Cepat): Langsung selesaikan transaksi saat pilih barang tanpa antrean daftar belanja.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enableCartList}
                  onChange={(e) => setEnableCartList(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shrink-0 mt-0.5"
                />
              </div>

            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shadow-md shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Simpan Profil Usaha</span>
            </button>

          </form>

        </div>
      </div>

      {/* RIGHT COLUMN: GOOGLE SHEETS CLOUD SYNC SETTINGS (6 cols) */}
      <div className="lg:col-span-6 space-y-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          
          <div className="flex items-center space-x-2 pb-4 border-b border-slate-100">
            <Cloud className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Integrasi Google Sheets (Cloud Backup)</h2>
              <p className="text-xs text-slate-500">Kirim data transaksi otomatis ke Google Spreadsheet Anda</p>
            </div>
          </div>

          {/* URL Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              URL Web App Google Apps Script
            </label>
            <textarea
              rows={2}
              placeholder="Tempelkan URL Google Apps Script Anda di sini (misal: https://script.google.com/macros/s/AKfycb.../exec)"
              value={googleSheetsUrl}
              onChange={(e) => setGoogleSheetsUrl(e.target.value)}
              className="w-full text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* Auto-Sync Toggle */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <span className="text-xs font-bold text-slate-800">Auto-Sync Transaksi</span>
              <p className="text-[11px] text-slate-500">
                Kirim data secara otomatis ke Google Sheets tiap kali transaksi dibuat.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          {/* Action Sync Buttons & Status */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleTestGoogleSheets}
                disabled={isTesting}
                className="py-2.5 px-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Tes Transaksi</span>
              </button>

              <button
                type="button"
                onClick={handleSyncProductsToSheets}
                disabled={isTesting}
                className="py-2.5 px-3 rounded-xl border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 shrink-0 text-cyan-600" />
                <span className="truncate">Sync Katalog ({products.length})</span>
              </button>

              <button
                type="button"
                onClick={handleSyncBackupToSheets}
                disabled={isTesting}
                className="py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                <span className="truncate">Sync Backup Full</span>
              </button>
            </div>

            {testStatus && (
              <div
                className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  testStatus.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {testStatus.success ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{testStatus.message}</span>
              </div>
            )}
          </div>

          {/* Google Apps Script Code Template Box */}
          <div className="pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700">Kode Google Apps Script Template</span>
              <button
                type="button"
                onClick={handleCopyScript}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 px-2.5 py-1 rounded-lg"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? 'Tersalin!' : 'Salin Kode'}</span>
              </button>
            </div>

            <div className="bg-slate-900 text-slate-200 p-3 rounded-xl font-mono text-[10px] max-h-40 overflow-y-auto leading-relaxed border border-slate-800">
              <pre>{GOOGLE_APPS_SCRIPT_TEMPLATE}</pre>
            </div>

            <div className="mt-2 text-[11px] text-slate-500 flex items-start gap-1.5">
              <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <span>
                Tempelkan kode di atas di Google Spreadsheet Anda (Menu <b>Ekstensi</b> → <b>Apps Script</b>), lalu Deploy sebagai <b>Web App</b> (Akses: <i>Anyone</i>).
              </span>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
};
