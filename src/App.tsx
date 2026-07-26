import React, { useState, useEffect } from 'react';
import { Product, Transaction, StoreSettings } from './types';
import {
  getStoredProducts,
  saveProducts,
  getStoredTransactions,
  saveTransactions,
  getStoredSettings,
  saveSettings,
} from './utils/storage';
import { sendTransactionToGoogleSheets } from './utils/googleSheets';
import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { KasirTab } from './components/KasirTab';
import { KatalogTab } from './components/KatalogTab';
import { BackupRekapTab } from './components/BackupRekapTab';
import { PengaturanTab } from './components/PengaturanTab';
import { ReceiptModal } from './components/ReceiptModal';
import { Footer } from './components/Footer';

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<TabType>('kasir');

  // Application Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    storeName: 'Kasir Sederhana',
    storeAddress: 'Jl. Pemuda No. 123',
    storePhone: '0812-3456-7890',
    receiptFooter: 'Terima kasih telah berbelanja!',
    googleSheetsUrl: '',
    autoSyncGoogleSheets: false,
  });

  // Modal receipt state
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<Transaction | null>(null);

  // Load initial data from LocalStorage
  const loadData = () => {
    const loadedProducts = getStoredProducts();
    const loadedTransactions = getStoredTransactions();
    const loadedSettings = getStoredSettings();

    setProducts(loadedProducts);
    setTransactions(loadedTransactions);
    setSettings(loadedSettings);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update HTML Document Title dynamically based on storeName
  useEffect(() => {
    if (settings.storeName) {
      document.title = `${settings.storeName} - Web POS Kasir`;
    }
  }, [settings.storeName]);

  // Handlers for Transactions
  const handleAddTransaction = (newTx: Transaction) => {
    const updatedTx = [newTx, ...transactions];
    setTransactions(updatedTx);
    saveTransactions(updatedTx);

    // Deduct stock if stock management is enabled
    if (settings.enableStockManagement) {
      let stockUpdated = false;
      const updatedProducts = products.map((p) => {
        const itemSold = (newTx.items || []).find((item) => item?.product?.id === p.id);
        if (itemSold && p.stock !== undefined && p.stock > 0) {
          stockUpdated = true;
          return {
            ...p,
            stock: Math.max(0, p.stock - (itemSold.qty || 1)),
          };
        }
        return p;
      });

      if (stockUpdated) {
        setProducts(updatedProducts);
        saveProducts(updatedProducts);
      }
    }

    // Auto sync to Google Sheets if enabled
    if (settings.autoSyncGoogleSheets && settings.googleSheetsUrl) {
      sendTransactionToGoogleSheets(settings.googleSheetsUrl, newTx)
        .then((res) => {
          if (!res.success) {
            console.warn('Auto sync Google Sheets status:', res.message);
          }
        })
        .catch((err) => console.error('Auto sync error:', err));
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const updated = transactions.filter((tx) => tx.id !== id);
    setTransactions(updated);
    saveTransactions(updated);
  };

  const handleUpdateTransaction = (updatedTx: Transaction) => {
    const updated = transactions.map((tx) => (tx.id === updatedTx.id ? updatedTx : tx));
    setTransactions(updated);
    saveTransactions(updated);
  };

  // Handlers for Products Catalogue
  const handleSaveProduct = (product: Product) => {
    let updated: Product[];
    const index = products.findIndex((p) => p.id === product.id);

    if (index > -1) {
      updated = [...products];
      updated[index] = product;
    } else {
      updated = [product, ...products];
    }

    setProducts(updated);
    saveProducts(updated);
  };

  const handleDeleteProduct = (id: string) => {
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    saveProducts(updated);
  };

  // Handlers for Settings
  const handleSaveSettings = (newSettings: StoreSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 font-sans flex flex-col justify-between">
      <div>
        {/* Header */}
        <Header settings={settings} activeTab={activeTab} />

        {/* Tab Navigation */}
        <Navigation
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        {/* Main Content Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          {activeTab === 'kasir' && (
            <KasirTab
              products={products}
              transactions={transactions}
              settings={settings}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onSelectReceipt={setSelectedReceiptTx}
            />
          )}

          {activeTab === 'katalog' && (
            <KatalogTab
              products={products}
              settings={settings}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'backup' && (
            <BackupRekapTab
              transactions={transactions}
              products={products}
              settings={settings}
              onDataRestored={loadData}
            />
          )}

          {activeTab === 'pengaturan' && (
            <PengaturanTab
              settings={settings}
              products={products}
              transactions={transactions}
              onSaveSettings={handleSaveSettings}
              sampleTransaction={transactions[0]}
            />
          )}
        </main>
      </div>

      {/* Printable Receipt Modal */}
      {selectedReceiptTx && (
        <ReceiptModal
          transaction={selectedReceiptTx}
          settings={settings}
          onClose={() => setSelectedReceiptTx(null)}
        />
      )}

      {/* Watermark Footer */}
      <Footer />
    </div>
  );
}
