import React, { useState, useMemo } from 'react';
import {
  Product,
  Transaction,
  CartItem,
  PaymentMethod,
  StoreSettings,
  SoldItemSummary,
} from '../types';
import {
  formatRupiah,
  getTodayDateString,
  getCurrentTimeString,
  generateInvoiceNo,
  formatDateIndonesian,
} from '../utils/format';
import {
  exportTransactionsToExcel,
  exportReportToPDF,
} from '../utils/exporter';
import {
  Plus,
  Minus,
  ShoppingCart,
  Trash2,
  Calendar,
  FileSpreadsheet,
  FileText,
  Printer,
  CheckCircle2,
  DollarSign,
  QrCode,
  AlertCircle,
  TrendingUp,
  Package,
  Search,
  User,
  X,
  CreditCard,
} from 'lucide-react';

interface KasirTabProps {
  products: Product[];
  transactions: Transaction[];
  settings: StoreSettings;
  onAddTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateTransaction?: (tx: Transaction) => void;
  onSelectReceipt: (tx: Transaction) => void;
}

export const KasirTab: React.FC<KasirTabProps> = ({
  products,
  transactions,
  settings,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateTransaction,
  onSelectReceipt,
}) => {
  // Selected Filter Date (default today)
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());

  // Active Cart State
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [customerName, setCustomerName] = useState<string>('');
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Express Manual Input State
  const [inputMode, setInputMode] = useState<'catalog' | 'manual'>('catalog');
  const [manualName, setManualName] = useState<string>('');
  const [manualPrice, setManualPrice] = useState<string>('');
  const [manualQty, setManualQty] = useState<number>(1);

  // Success Notification Toast (when receipt modal is disabled)
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Delete Transaction Modal State
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);

  // Settlement Kasbon Modal State
  const [settleModalTx, setSettleModalTx] = useState<Transaction | null>(null);

  const handleSettleTransaction = (tx: Transaction, method: 'Cash' | 'QRIS') => {
    const updatedTx: Transaction = {
      ...tx,
      paymentMethod: method,
      amountPaid: tx.totalAmount,
      change: 0,
    };

    if (onUpdateTransaction) {
      onUpdateTransaction(updatedTx);
    }

    setSettleModalTx(null);
    setSuccessMsg(
      `Pelunasan berhasil! Transaksi #${tx.invoiceNo} kini Lunas (${method === 'Cash' ? 'Tunai' : 'Non-Tunai / QRIS'}).`
    );
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Get currently selected product object from catalog dropdown
  const currentSelectedProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) || null;
  }, [products, selectedProductId]);

  // Calculate total transaction amount (from active cart OR direct selection)
  const cartTotalAmount = useMemo(() => {
    if (cart.length > 0) {
      return cart.reduce((sum, item) => sum + item.subtotal, 0);
    }
    if (inputMode === 'catalog' && currentSelectedProduct) {
      return currentSelectedProduct.price * qty;
    }
    if (inputMode === 'manual' && manualName.trim()) {
      const price = parseFloat(manualPrice.toString().replace(/[^0-9.]/g, '').replace(',', '.')) || 0;
      return price * Math.max(1, manualQty || 1);
    }
    return 0;
  }, [cart, inputMode, currentSelectedProduct, qty, manualName, manualPrice, manualQty]);

  // Calculate change
  const numericAmountPaid = parseFloat(amountPaidInput) || 0;
  const changeAmount = Math.max(0, numericAmountPaid - cartTotalAmount);

  // Filter transactions for selected date
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => tx.date === selectedDate);
  }, [transactions, selectedDate]);

  // Calculate Daily Summary Cards values
  const dailySummary = useMemo(() => {
    let totalCash = 0;
    let totalQRIS = 0;
    let totalKasbon = 0;

    filteredTransactions.forEach((tx) => {
      if (tx.paymentMethod === 'Cash') {
        totalCash += tx.totalAmount;
      } else if (tx.paymentMethod === 'QRIS') {
        totalQRIS += tx.totalAmount;
      } else if (tx.paymentMethod === 'Kasbon') {
        totalKasbon += tx.totalAmount;
      }
    });

    const grandTotal = totalCash + totalQRIS;

    return {
      totalCash,
      totalQRIS,
      totalKasbon,
      grandTotal,
      transactionCount: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  // Calculate Sold Items Summary for selected date
  const soldItemsSummary = useMemo(() => {
    const map = new Map<string, SoldItemSummary>();

    filteredTransactions.forEach((tx) => {
      (tx.items || []).forEach((item) => {
        if (!item || !item.product) return;
        const id = item.product.id || 'unknown';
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
  }, [filteredTransactions]);

  // Handle adding current selected item to cart
  const handleAddToCart = () => {
    if (!currentSelectedProduct) return;

    setCart((prev) => {
      const existingIdx = prev.findIndex((i) => i.product.id === currentSelectedProduct.id);
      if (existingIdx > -1) {
        const updated = [...prev];
        const newQty = updated[existingIdx].qty + qty;
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty: newQty,
          subtotal: newQty * currentSelectedProduct.price,
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            product: currentSelectedProduct,
            qty: qty,
            subtotal: qty * currentSelectedProduct.price,
          },
        ];
      }
    });

    // Reset qty back to 1
    setQty(1);
  };

  // Remove item from active cart
  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  // Adjust item qty in cart
  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.qty + delta;
            if (newQty <= 0) return null;
            return {
              ...item,
              qty: newQty,
              subtotal: newQty * item.product.price,
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  // Quick single product click to select or add to cart
  const handleQuickAddProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setInputMode('catalog');
    if (settings.enableCartList) {
      setCart((prev) => {
        const existingIdx = prev.findIndex((i) => i.product.id === product.id);
        if (existingIdx > -1) {
          const updated = [...prev];
          const newQty = updated[existingIdx].qty + 1;
          updated[existingIdx] = {
            ...updated[existingIdx],
            qty: newQty,
            subtotal: newQty * product.price,
          };
          return updated;
        } else {
          return [
            ...prev,
            {
              product: product,
              qty: 1,
              subtotal: product.price,
            },
          ];
        }
      });
    }
  };

  // Handle adding custom manual product to cart directly
  const handleAddManualItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualName.trim()) {
      alert('Masukkan nama barang/produk!');
      return;
    }

    const price = parseFloat(manualPrice.toString().replace(/[^0-9.]/g, '').replace(',', '.')) || 0;
    const finalQty = Math.max(1, manualQty || 1);
    const subtotal = price * finalQty;

    const customProd: Product = {
      id: 'manual_prod_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      name: manualName.trim(),
      price: price,
      category: 'Umum',
      createdAt: new Date().toISOString(),
    };

    setCart((prev) => [
      ...prev,
      {
        product: customProd,
        qty: finalQty,
        subtotal: subtotal,
      },
    ]);
  };

  // Process and save complete transaction
  const handleProcessTransaction = (e: React.FormEvent) => {
    e.preventDefault();

    let transactionItems: CartItem[] = [];

    if (cart.length > 0) {
      transactionItems = [...cart];
    } else if (inputMode === 'catalog' && currentSelectedProduct) {
      transactionItems = [
        {
          product: currentSelectedProduct,
          qty: qty,
          subtotal: currentSelectedProduct.price * qty,
        },
      ];
    } else if (inputMode === 'manual' && manualName.trim()) {
      const price = parseFloat(manualPrice.toString().replace(/[^0-9.]/g, '').replace(',', '.')) || 0;
      const finalQty = Math.max(1, manualQty || 1);
      const customProd: Product = {
        id: 'manual_prod_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        name: manualName.trim(),
        price: price,
        category: 'Umum',
        createdAt: new Date().toISOString(),
      };
      transactionItems = [
        {
          product: customProd,
          qty: finalQty,
          subtotal: price * finalQty,
        },
      ];
    }

    if (transactionItems.length === 0) {
      alert('Silakan pilih barang dari katalog atau isi nama barang terlebih dahulu!');
      return;
    }

    const finalTotalAmount = transactionItems.reduce((sum, item) => sum + item.subtotal, 0);

    const isCashChangeEnabled = settings.enableCashChangeCalculation !== false;

    const effectivePaid =
      paymentMethod === 'Kasbon'
        ? 0
        : !isCashChangeEnabled
        ? finalTotalAmount
        : numericAmountPaid > 0
        ? numericAmountPaid
        : finalTotalAmount;

    const newTransaction: Transaction = {
      id: 'tx_' + Date.now(),
      invoiceNo: generateInvoiceNo(),
      date: getTodayDateString(),
      time: getCurrentTimeString(),
      items: transactionItems,
      totalAmount: finalTotalAmount,
      paymentMethod: paymentMethod,
      amountPaid: effectivePaid,
      change: Math.max(0, effectivePaid - finalTotalAmount),
      customerName: (settings.enableCustomerName !== false && customerName.trim()) ? customerName.trim() : undefined,
      createdAt: new Date().toISOString(),
    };

    onAddTransaction(newTransaction);

    // Show receipt modal automatically if enabled
    if (settings.enableReceiptModal !== false) {
      onSelectReceipt(newTransaction);
    } else {
      setSuccessMsg(`Transaksi ${newTransaction.invoiceNo} (${formatRupiah(finalTotalAmount)}) berhasil disimpan!`);
      setTimeout(() => setSuccessMsg(null), 4000);
    }

    // Clear cart & form
    setCart([]);
    setCustomerName('');
    setAmountPaidInput('');
    setSelectedProductId('');
    setQty(1);
    setManualName('');
    setManualPrice('');
    setManualQty(1);
  };

  // Export handlers
  const handleExportExcel = () => {
    if (filteredTransactions.length === 0) {
      alert('Tidak ada data transaksi pada tanggal ini untuk diexport.');
      return;
    }
    exportTransactionsToExcel(
      filteredTransactions,
      selectedDate,
      settings.storeName,
      soldItemsSummary
    );
  };

  const handleExportPDF = () => {
    if (filteredTransactions.length === 0) {
      alert('Tidak ada data transaksi pada tanggal ini untuk diexport PDF.');
      return;
    }
    exportReportToPDF(
      filteredTransactions,
      formatDateIndonesian(selectedDate),
      settings,
      dailySummary,
      soldItemsSummary
    );
  };

  // Filtered catalogue items for quick grid search
  const filteredProductsGrid = useMemo(() => {
    if (!searchTerm.trim()) return products;
    const term = searchTerm.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.category && p.category.toLowerCase().includes(term))
    );
  }, [products, searchTerm]);

  return (
    <div className="space-y-6">
      
      {/* TOP BAR: DATE FILTER & REPORT EXPORT BUTTONS */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        
        {/* Date Selector */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Filter Tanggal Kasir
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="mt-0.5 text-sm font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Action Export Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel Hari Ini</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold transition-colors"
          >
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>PDF Hari Ini</span>
          </button>
        </div>

      </div>

      {/* DAILY SUMMARY CARDS (4 Cards: Total Cash, Total QRIS, Grand Total, Belum Bayar/Kasbon) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Cash Card */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Cash</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              {formatRupiah(dailySummary.totalCash)}
            </h3>
            <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">Pembayaran Tunai</p>
          </div>
        </div>

        {/* QRIS Card */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total QRIS</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              {formatRupiah(dailySummary.totalQRIS)}
            </h3>
            <p className="text-[11px] text-purple-600 mt-0.5 font-medium">Nontunai / Digital</p>
          </div>
        </div>

        {/* Grand Total Card */}
        <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-4 sm:p-5 rounded-2xl text-white shadow-md shadow-indigo-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-100">Grand Total</span>
            <div className="p-2 rounded-xl bg-white/20 text-white backdrop-blur-xs">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-lg sm:text-xl font-extrabold">
              {formatRupiah(dailySummary.grandTotal)}
            </h3>
            <p className="text-[11px] text-indigo-100 mt-0.5 font-medium">
              {dailySummary.transactionCount} Transaksi Selesai
            </p>
          </div>
        </div>

        {/* Belum Bayar / Kasbon Card */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Belum Bayar (Kasbon)</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-lg sm:text-xl font-bold text-amber-600">
              {formatRupiah(dailySummary.totalKasbon)}
            </h3>
            <p className="text-[11px] text-amber-600 mt-0.5 font-medium">Piutang Pelanggan</p>
          </div>
        </div>

      </div>

      {/* MAIN TRANSACTION AREA: INPUT FORM & CART (Left) + QUICK PRODUCT CATALOGUE GRID (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: FORM INPUT TRANSAKSI & KERANJANG BELANJA (5 or 6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Form Input Transaksi</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Kosongkan Cart</span>
                </button>
              )}
            </div>

            {/* Success Toast Notification */}
            {successMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
                <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Mode Input Switcher (Catalog vs Quick Manual Entry) */}
            {settings.enableQuickManualEntry !== false && (
              <div className="flex items-center p-1 bg-slate-100 rounded-xl mb-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setInputMode('catalog')}
                  className={`flex-1 py-1.5 px-3 rounded-lg transition-all ${
                    inputMode === 'catalog'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pilih dari Katalog
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('manual')}
                  className={`flex-1 py-1.5 px-3 rounded-lg transition-all ${
                    inputMode === 'manual'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Input Barang Bebas/Manual
                </button>
              </div>
            )}

            {/* Input Select Product & Qty Adder */}
            <div className="space-y-4">
              
              {inputMode === 'catalog' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pilih Barang dari Katalog
                    </label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full text-sm font-medium bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="">-- Pilih Barang --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.price > 0 ? `- ${formatRupiah(p.price)}` : '(Harga Bebas)'} {p.category ? `(${p.category})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price & Quantity Adder Bar */}
                  {currentSelectedProduct && (
                    <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100/80 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Harga Satuan:</span>
                        <span className="font-bold text-indigo-700 text-sm">
                          {currentSelectedProduct.price > 0 
                            ? formatRupiah(currentSelectedProduct.price) 
                            : 'Harga Bebas / Variabel'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-slate-700">Jumlah (Qty):</span>
                        <div className="flex items-center bg-white rounded-lg border border-slate-300 shadow-xs">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-l-lg"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={qty}
                            onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-12 text-center text-sm font-bold border-x border-slate-200 py-1 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQty((q) => q + 1)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-r-lg"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {settings.enableCartList && (
                          <button
                            type="button"
                            onClick={handleAddToCart}
                            className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer shrink-0"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Item</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* MANUAL EXPRESS INPUT FORM */
                <form onSubmit={handleProcessTransaction} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nama Barang / Catatan Produk <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Nasi Bungkuss / Service Hp / Makanan Custom"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      required
                      className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Harga (Rp)
                      </label>
                      <input
                        type="text"
                        placeholder="25000"
                        value={manualPrice}
                        onChange={(e) => setManualPrice(e.target.value)}
                        className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Jumlah (Qty)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={manualQty}
                        onChange={(e) => setManualQty(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-center"
                      />
                    </div>
                  </div>

                  {settings.enableCartList && (
                    <button
                      type="button"
                      onClick={handleAddManualItem}
                      className="w-full py-2 px-3 bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Tambah ke Cart Belanja</span>
                    </button>
                  )}
                </form>
              )}

              {/* Cart Items List (Rendered when enableCartList is enabled or when cart has items) */}
              {(settings.enableCartList || cart.length > 0) && (
                <div className="mt-4">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Daftar Belanjaan ({cart.length} Jenis Produk)
                  </h3>

                  {cart.length === 0 ? (
                    <div className="text-center py-6 px-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                      <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-xs">Keranjang transaksi masih kosong</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Pilih produk dari dropdown di atas atau klik produk di katalog sebelah kanan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {cart.map((item) => (
                        <div
                          key={item.product.id}
                          className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs"
                        >
                          <div className="flex-1 pr-2">
                            <p className="font-semibold text-slate-800">{item.product.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {formatRupiah(item.product.price)} / unit
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-white rounded-md border border-slate-200">
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.product.id, -1)}
                                className="p-1 hover:bg-slate-100"
                              >
                                <Minus className="w-3 h-3 text-slate-600" />
                              </button>
                              <span className="px-2 font-bold text-slate-800">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.product.id, 1)}
                                className="p-1 hover:bg-slate-100"
                              >
                                <Plus className="w-3 h-3 text-slate-600" />
                              </button>
                            </div>

                            <span className="font-bold text-indigo-600 w-20 text-right">
                              {formatRupiah(item.subtotal)}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(item.product.id)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Checkout Form Details */}
              <form onSubmit={handleProcessTransaction} className="pt-4 border-t border-slate-200 space-y-4">
                
                {/* Total Display */}
                <div className="flex items-center justify-between p-3.5 bg-indigo-50/80 rounded-xl border border-indigo-100">
                  <span className="text-xs font-bold text-indigo-900 uppercase">TOTAL HARGA</span>
                  <span className="text-xl font-extrabold text-indigo-700">
                    {formatRupiah(cartTotalAmount)}
                  </span>
                </div>

                {/* Customer Name & Payment Method */}
                <div className={`grid grid-cols-1 ${settings.enableCustomerName !== false ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Metode Pembayaran
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="Cash">Cash (Tunai)</option>
                      <option value="QRIS">QRIS / Nontunai</option>
                      <option value="Kasbon">Kasbon (Belum Bayar)</option>
                    </select>
                  </div>

                  {settings.enableCustomerName !== false && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Pelanggan <span className="text-slate-400 font-normal">(Opsional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Pak Budi"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Amount Paid & Change Calculator (if enabled in settings and not Kasbon) */}
                {paymentMethod !== 'Kasbon' && settings.enableCashChangeCalculation !== false && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Uang Diterima (Rp)
                      </label>
                      <input
                        type="number"
                        placeholder={cartTotalAmount ? String(cartTotalAmount) : '0'}
                        value={amountPaidInput}
                        onChange={(e) => setAmountPaidInput(e.target.value)}
                        className="w-full text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kembalian
                      </label>
                      <div className="w-full text-xs font-bold bg-slate-100 text-emerald-700 border border-slate-200 rounded-xl px-3 py-2">
                        {formatRupiah(changeAmount)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                {(() => {
                  const canSubmit =
                    cart.length > 0 ||
                    (inputMode === 'catalog' && !!currentSelectedProduct) ||
                    (inputMode === 'manual' && !!manualName.trim());

                  return (
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className={`w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white shadow-md transition-all flex items-center justify-center gap-2 ${
                        canSubmit
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-indigo-200 cursor-pointer'
                          : 'bg-slate-300 cursor-not-allowed shadow-none'
                      }`}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Simpan & Selesaikan Transaksi</span>
                    </button>
                  );
                })()}

              </form>

            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: QUICK SELECT KATALOG GRID (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs h-full flex flex-col">
            
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Package className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Katalog Barang Cepat</h2>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                {settings.enableCartList ? 'Klik produk untuk tambah ke cart' : 'Klik produk untuk pilih langsung'}
              </span>
            </div>

            {/* Search Box */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Cari barang di katalog..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto max-h-[480px] p-1">
              {filteredProductsGrid.length === 0 ? (
                <div className="col-span-full text-center py-8 text-slate-400 text-xs">
                  Tidak ada barang yang ditemukan. Tambahkan di tab Katalog Barang.
                </div>
              ) : (
                filteredProductsGrid.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleQuickAddProduct(product)}
                    className="p-3 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-200 rounded-xl text-left transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <span className="inline-block px-1.5 py-0.5 text-[9px] font-semibold bg-slate-200 text-slate-600 rounded-md mb-1.5">
                        {product.category || 'Umum'}
                      </span>
                      <h4 className="font-semibold text-slate-800 text-xs line-clamp-2 leading-snug group-hover:text-indigo-700">
                        {product.name}
                      </h4>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                      <span className="font-bold text-indigo-600 text-xs">
                        {formatRupiah(product.price)}
                      </span>
                      <span className="w-5 h-5 rounded-full bg-white border border-slate-200 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                        <Plus className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

          </div>
        </div>

      </div>

      {/* TABLES SECTION: DAFTAR TRANSAKSI & REKAP BARANG TERJUAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* TABEL DAFTAR TRANSAKSI HARIAN (7 cols) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Daftar Transaksi ({formatDateIndonesian(selectedDate)})
              </h3>
              <p className="text-xs text-slate-500">
                Total {filteredTransactions.length} transaksi tercatat
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3">Waktu & Invoice</th>
                  <th className="p-3">Barang & Qty</th>
                  <th className="p-3">Metode</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Belum ada transaksi tercatat pada tanggal ini.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{tx.invoiceNo}</div>
                        <div className="text-[11px] text-slate-400">
                          {tx.time} {tx.customerName ? `• ${tx.customerName}` : ''}
                        </div>
                      </td>

                      <td className="p-3 max-w-[180px]">
                        <div className="truncate text-slate-800">
                          {(tx.items || []).map((i) => `${i?.product?.name || 'Barang'} (x${i.qty})`).join(', ')}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {(tx.items || []).length} jenis item
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tx.paymentMethod === 'Cash'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : tx.paymentMethod === 'QRIS'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {tx.paymentMethod === 'Kasbon' ? 'Belum Bayar' : tx.paymentMethod}
                          </span>

                          {tx.paymentMethod === 'Kasbon' && (
                            <button
                              type="button"
                              onClick={() => setSettleModalTx(tx)}
                              title="Konfirmasi Pelunasan Kasbon"
                              className="px-2 py-0.5 text-[10px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Pelunasan</span>
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3 text-right font-bold text-slate-900">
                        {formatRupiah(tx.totalAmount)}
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          {tx.paymentMethod === 'Kasbon' && (
                            <button
                              onClick={() => setSettleModalTx(tx)}
                              title="Pelunasan Kasbon (Konfirmasi Bayar)"
                              className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onSelectReceipt(tx)}
                            title="Cetak / Preview Struk"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setTxToDelete(tx)}
                            title="Hapus Transaksi"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* TABEL REKAP BARANG TERJUAL (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="pb-4 mb-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              Rekap Barang Terjual Hari Ini
            </h3>
            <p className="text-xs text-slate-500">
              Akumulasi produk yang terjual pada {formatDateIndonesian(selectedDate)}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3">Nama Barang</th>
                  <th className="p-3 text-center">Terjual</th>
                  <th className="p-3 text-right">Total Rp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {soldItemsSummary.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center py-8 text-slate-400">
                      Belum ada akumulasi barang terjual.
                    </td>
                  </tr>
                ) : (
                  soldItemsSummary.map((item) => (
                    <tr key={item.productId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{item.productName}</div>
                        <div className="text-[10px] text-slate-400">{item.category}</div>
                      </td>
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md font-bold bg-indigo-50 text-indigo-700 text-xs">
                          {item.totalQty} x
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-slate-900">
                        {formatRupiah(item.totalRevenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* MODAL KONFIRMASI HAPUS TRANSAKSI */}
      {txToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Transaksi</h3>
                <p className="text-xs text-slate-500">Invoice #{txToDelete.invoiceNo}</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
              Apakah Anda yakin ingin menghapus transaksi <strong className="text-slate-900">#{txToDelete.invoiceNo}</strong> sebesar <strong className="text-slate-900">{formatRupiah(txToDelete.totalAmount)}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTxToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTransaction(txToDelete.id);
                  setTxToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-200 transition-colors cursor-pointer"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI PELUNASAN KASBON */}
      {settleModalTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-amber-600">
                <div className="p-2.5 bg-amber-100 rounded-xl">
                  <CheckCircle2 className="w-6 h-6 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Konfirmasi Pelunasan Kasbon</h3>
                  <p className="text-xs text-slate-500">Invoice #{settleModalTx.invoiceNo}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettleModalTx(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between text-slate-600">
                <span>Pelanggan / Catatan:</span>
                <span className="font-bold text-slate-900">{settleModalTx.customerName || 'Umum / Tanpa Nama'}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Waktu Transaksi:</span>
                <span className="font-medium text-slate-700">{settleModalTx.date} • {settleModalTx.time}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200/80">
                <span className="font-bold text-slate-700">Total Tagihan:</span>
                <span className="text-base font-extrabold text-indigo-700">{formatRupiah(settleModalTx.totalAmount)}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Konfirmasi metode pembayaran pelunasan:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSettleTransaction(settleModalTx, 'Cash')}
                  className="p-3.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-center cursor-pointer transition-all flex flex-col items-center gap-2 group"
                >
                  <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs group-hover:scale-105 transition-transform">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-emerald-900">Tunai (Cash)</span>
                    <span className="text-[10px] text-emerald-700">Bayar Uang Tunai</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSettleTransaction(settleModalTx, 'QRIS')}
                  className="p-3.5 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl text-center cursor-pointer transition-all flex flex-col items-center gap-2 group"
                >
                  <div className="p-2.5 bg-purple-600 text-white rounded-xl shadow-xs group-hover:scale-105 transition-transform">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-purple-900">Non-Tunai (QRIS)</span>
                    <span className="text-[10px] text-purple-700">Transfer / QRIS</span>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSettleModalTx(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
