import { Product, Transaction, StoreSettings } from '../types';
import { getTodayDateString } from './format';

const STORAGE_KEYS = {
  PRODUCTS: 'kasir_products_v1',
  TRANSACTIONS: 'kasir_transactions_v1',
  SETTINGS: 'kasir_settings_v1',
};

// Initial default catalog seed for first-time use
const DEFAULT_PRODUCTS: Product[] = [
  { id: 'prod_1', name: 'Es Teh Manis', price: 5000, category: 'Minuman', stock: 100, createdAt: new Date().toISOString() },
  { id: 'prod_2', name: 'Kopi Hitam', price: 8000, category: 'Minuman', stock: 50, createdAt: new Date().toISOString() },
  { id: 'prod_3', name: 'Nasi Goreng Special', price: 20000, category: 'Makanan', stock: 30, createdAt: new Date().toISOString() },
  { id: 'prod_4', name: 'Mie Goreng Telur', price: 15000, category: 'Makanan', stock: 40, createdAt: new Date().toISOString() },
  { id: 'prod_5', name: 'Ayam Goreng Lengkuas', price: 18000, category: 'Makanan', stock: 25, createdAt: new Date().toISOString() },
  { id: 'prod_6', name: 'Air Mineral 600ml', price: 4000, category: 'Minuman', stock: 80, createdAt: new Date().toISOString() },
  { id: 'prod_7', name: 'Kentang Goreng Crisp', price: 12000, category: 'Snack', stock: 35, createdAt: new Date().toISOString() },
  { id: 'prod_8', name: 'Roti Bakar Cokelat', price: 12000, category: 'Snack', stock: 30, createdAt: new Date().toISOString() },
];

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Toko Berkah Kasir',
  storeAddress: 'Jl. Pemuda No. 123, Jakarta',
  storePhone: '0812-3456-7890',
  receiptFooter: 'Terima kasih atas kunjungan Anda!',
  googleSheetsUrl: '',
  autoSyncGoogleSheets: false,
  enableUnitPrice: true,
  enableReceiptModal: true,
  enableQuickManualEntry: false,
  enableCustomerName: true,
  enableCashChangeCalculation: true,
  enableCostPrice: false,
  enableStockManagement: false,
  enableCartList: false,
};

export function getStoredProducts(): Product[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!data) {
      try {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
      } catch (e) {
        console.warn('Could not write default products to storage:', e);
      }
      return DEFAULT_PRODUCTS;
    }
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return DEFAULT_PRODUCTS;
    return parsed.map((p) => ({
      id: String(p?.id || 'prod_' + Math.random().toString(36).substring(2, 7)),
      name: String(p?.name || 'Barang'),
      price: typeof p?.price === 'number' && !isNaN(p.price) ? p.price : 0,
      costPrice: typeof p?.costPrice === 'number' && !isNaN(p.costPrice) ? p.costPrice : undefined,
      category: String(p?.category || 'Umum'),
      stock: typeof p?.stock === 'number' && !isNaN(p.stock) ? p.stock : undefined,
      createdAt: String(p?.createdAt || new Date().toISOString()),
    }));
  } catch (err) {
    console.error('Error reading products from localStorage:', err);
    return DEFAULT_PRODUCTS;
  }
}

export function saveProducts(products: Product[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  } catch (err) {
    console.error('Error saving products:', err);
  }
}

export function getStoredTransactions(): Transaction[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((tx) => ({
      id: String(tx?.id || 'tx_' + Math.random().toString(36).substring(2, 7)),
      invoiceNo: String(tx?.invoiceNo || 'INV-000'),
      date: String(tx?.date || getTodayDateString()),
      time: String(tx?.time || '00:00'),
      items: Array.isArray(tx?.items)
        ? tx.items.map((item: any) => ({
            product: {
              id: String(item?.product?.id || 'p_unknown'),
              name: String(item?.product?.name || 'Barang'),
              price: typeof item?.product?.price === 'number' ? item.product.price : 0,
              costPrice: typeof item?.product?.costPrice === 'number' ? item.product.costPrice : undefined,
              category: String(item?.product?.category || 'Umum'),
              stock: typeof item?.product?.stock === 'number' ? item.product.stock : undefined,
              createdAt: String(item?.product?.createdAt || ''),
            },
            qty: typeof item?.qty === 'number' && !isNaN(item.qty) ? item.qty : 1,
            subtotal: typeof item?.subtotal === 'number' && !isNaN(item.subtotal) ? item.subtotal : 0,
          }))
        : [],
      totalAmount: typeof tx?.totalAmount === 'number' && !isNaN(tx.totalAmount) ? tx.totalAmount : 0,
      paymentMethod: tx?.paymentMethod === 'QRIS' ? 'QRIS' : tx?.paymentMethod === 'Kasbon' ? 'Kasbon' : 'Cash',
      amountPaid: typeof tx?.amountPaid === 'number' && !isNaN(tx.amountPaid) ? tx.amountPaid : undefined,
      change: typeof tx?.change === 'number' && !isNaN(tx.change) ? tx.change : undefined,
      customerName: tx?.customerName ? String(tx.customerName) : undefined,
      createdAt: String(tx?.createdAt || new Date().toISOString()),
    }));
  } catch (err) {
    console.error('Error reading transactions from localStorage:', err);
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  } catch (err) {
    console.error('Error saving transactions:', err);
  }
}

export function getStoredSettings(): StoreSettings {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!data) {
      try {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      } catch (e) {
        console.warn('Could not write default settings to storage:', e);
      }
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (err) {
    console.error('Error reading settings from localStorage:', err);
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: StoreSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Error saving settings:', err);
  }
}

export function exportBackupDataJSON(): string {
  const products = getStoredProducts();
  const transactions = getStoredTransactions();
  const settings = getStoredSettings();

  const backupObject = {
    app: 'KasirSimple',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    products,
    transactions,
    settings,
  };

  return JSON.stringify(backupObject, null, 2);
}

export function importBackupDataJSON(jsonString: string): { success: boolean; message: string } {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || (!parsed.products && !parsed.transactions)) {
      return { success: false, message: 'Format file JSON backup tidak valid.' };
    }

    if (Array.isArray(parsed.products)) {
      saveProducts(parsed.products);
    }
    if (Array.isArray(parsed.transactions)) {
      saveTransactions(parsed.transactions);
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      saveSettings(parsed.settings);
    }

    return { success: true, message: 'Data berhasil diimpor dan diperbarui!' };
  } catch (err) {
    console.error('Failed to parse backup file:', err);
    return { success: false, message: 'Gagal membaca file JSON. Pastikan format file benar.' };
  }
}

export function clearAllStoreData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  } catch (err) {
    console.error('Error clearing storage:', err);
  }
}
