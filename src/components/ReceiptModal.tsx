import React, { useRef } from 'react';
import { Transaction, StoreSettings } from '../types';
import { formatRupiah, formatDateIndonesian } from '../utils/format';
import { downloadElementAsImage, downloadReceiptAsPDF } from '../utils/exporter';
import { Printer, Download, X, CheckCircle, FileText, ShoppingBag } from 'lucide-react';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  settings,
  onClose,
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  if (!transaction) return null;

  const handlePrint = () => {
    try {
      window.print();
    } catch (err) {
      console.error('Print error:', err);
    }
  };

  const handleDownloadImage = () => {
    downloadElementAsImage('struk-receipt-paper', `Struk_${transaction.invoiceNo}`, transaction, settings);
  };

  const handleDownloadPDF = () => {
    downloadReceiptAsPDF(transaction, settings);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200 my-8">
        
        {/* Modal Top Bar (Screen only) */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <h3 className="font-semibold text-base">Struk Pembayaran</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RECEIPT PAPER AREA (PRINT TARGET) */}
        <div className="p-6 bg-slate-50 overflow-y-auto max-h-[70vh]">
          <div
            id="struk-receipt-paper"
            ref={receiptRef}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs text-slate-800 font-mono text-xs max-w-[320px] mx-auto"
          >
            {/* Header Struk */}
            <div className="text-center pb-4 mb-4 border-b border-dashed border-slate-300">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <h2 className="font-bold text-base text-slate-900 uppercase tracking-tight">
                {settings.storeName || 'KASIR POS'}
              </h2>
              {settings.storeAddress && (
                <p className="text-[11px] text-slate-500 font-sans mt-0.5">{settings.storeAddress}</p>
              )}
              {settings.storePhone && (
                <p className="text-[11px] text-slate-500 font-sans">Telp: {settings.storePhone}</p>
              )}
            </div>

            {/* Transaction Info */}
            <div className="space-y-1 pb-3 mb-3 border-b border-dashed border-slate-300 text-[11px] font-sans">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Invoice:</span>
                <span className="font-semibold text-slate-900">{transaction.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal:</span>
                <span>{transaction.date} {transaction.time}</span>
              </div>
              {transaction.customerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Pelanggan:</span>
                  <span className="font-medium text-slate-800">{transaction.customerName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Metode:</span>
                <span className="font-bold text-indigo-600 uppercase">{transaction.paymentMethod}</span>
              </div>
            </div>

            {/* Items List */}
            <div className="space-y-2 pb-3 mb-3 border-b border-dashed border-slate-300 font-sans">
              <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase border-b pb-1">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-4 text-right">Subtotal</span>
              </div>
              {(transaction.items || []).map((item, index) => (
                <div key={index} className="text-[11px]">
                  <div className="flex justify-between font-medium text-slate-800">
                    <span className="truncate pr-2">{item?.product?.name || 'Barang'}</span>
                    <span className="font-semibold">{formatRupiah(item.subtotal || 0)}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {item.qty} x {formatRupiah(item?.product?.price || 0)}
                  </div>
                </div>
              ))}
            </div>

            {/* Payment Totals */}
            <div className="space-y-1.5 pb-4 mb-4 border-b border-dashed border-slate-300 font-sans">
              <div className="flex justify-between text-sm font-bold text-slate-900">
                <span>TOTAL BAYAR</span>
                <span className="text-indigo-600">{formatRupiah(transaction.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Diterima ({transaction.paymentMethod}):</span>
                <span>{formatRupiah(transaction.amountPaid)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Kembalian:</span>
                <span>{formatRupiah(transaction.change)}</span>
              </div>
            </div>

            {/* Footer Struk */}
            <div className="text-center text-[10px] text-slate-400 space-y-1 font-sans">
              <p className="font-medium text-slate-600">{settings.receiptFooter || 'Terima Kasih!'}</p>
              <p className="pt-2 text-[9px] border-t border-slate-100 italic">kasirsimple.pnd.art</p>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons (Screen only) */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <button
            onClick={handleDownloadPDF}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>Download PDF</span>
          </button>

          <button
            onClick={handleDownloadImage}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Simpan PNG</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk</span>
          </button>
        </div>

      </div>
    </div>
  );
};
