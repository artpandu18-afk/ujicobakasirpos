export type PaymentMethod = 'Cash' | 'QRIS' | 'Kasbon';

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  costPrice?: number;
  category: string;
  stock?: number;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNo: string;
  date: string; // ISO string or YYYY-MM-DD
  time: string; // HH:mm:ss
  items: CartItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  customerName?: string;
  notes?: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  receiptFooter: string;
  googleSheetsUrl: string;
  autoSyncGoogleSheets: boolean;
  enableUnitPrice?: boolean;
  enableReceiptModal?: boolean;
  enableQuickManualEntry?: boolean;
  enableCustomerName?: boolean;
  enableCashChangeCalculation?: boolean;
  enableCostPrice?: boolean;
  enableStockManagement?: boolean;
  enableCartList?: boolean;
}

export interface DailySummary {
  date: string;
  totalCash: number;
  totalQRIS: number;
  totalKasbon: number;
  grandTotal: number;
  transactionCount: number;
}

export interface SoldItemSummary {
  productId: string;
  productName: string;
  category: string;
  totalQty: number;
  totalRevenue: number;
}
