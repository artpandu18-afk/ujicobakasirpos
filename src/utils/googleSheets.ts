/**
 * Google Sheets Integration Module via Google Apps Script Web App
 * 
 * CARA MENGGUNAKAN:
 * 1. Buka Google Sheets Anda -> Ekstensi (Extensions) -> Apps Script
 * 2. Hapus semua kode default, dan paste kode Apps Script di bawah ini (GOOGLE_APPS_SCRIPT_TEMPLATE)
 * 3. Klik "Deploy" -> "New deployment" -> Pilih type "Web app"
 * 4. Atur Execute as: "Me" dan Who has access: "Anyone"
 * 5. Klik "Deploy", izinkan akses, lalu salin "Web App URL" yang diberikan.
 * 6. Tempelkan URL tersebut pada menu "Pengaturan" di aplikasi Kasir ini atau masukkan ke variabel GOOGLE_WEB_APP_URL di bawah ini.
 */

import { Transaction, Product, StoreSettings } from '../types';

// =========================================================================
// TEMPELKAN URL GOOGLE WEB APP ANDA DI BOKS PENGATURAN ATAU DI BAWAH INI:
// Contoh: "https://script.google.com/macros/s/AKfycbx.../exec"
// =========================================================================
export const DEFAULT_GOOGLE_WEB_APP_URL = "";

export interface SyncResponse {
  success: boolean;
  message: string;
  data?: any;
}

/**
 * Mengirimkan data transaksi baru ke Google Sheets (POST Request)
 */
export async function sendTransactionToGoogleSheets(
  webAppUrl: string,
  transaction: Transaction
): Promise<SyncResponse> {
  const targetUrl = webAppUrl || DEFAULT_GOOGLE_WEB_APP_URL;

  if (!targetUrl || targetUrl.trim() === '') {
    return {
      success: false,
      message: 'URL Google Web App belum diatur. Silakan isi URL di menu Pengaturan.',
    };
  }

  try {
    // Siapkan payload transaksi dalam format ringkas & jelas untuk spreadsheet
    const payload = {
      action: 'add_transaction',
      invoiceNo: transaction.invoiceNo,
      date: transaction.date,
      time: transaction.time,
      customerName: transaction.customerName || '-',
      items: (transaction.items || []).map(i => `${i?.product?.name || 'Barang'} (x${i?.qty || 1})`).join(', '),
      totalAmount: transaction.totalAmount,
      paymentMethod: transaction.paymentMethod,
      amountPaid: transaction.amountPaid,
      change: transaction.change,
      createdAt: transaction.createdAt,
    };

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const json = await response.json().catch(() => ({ status: 'success' }));
      return {
        success: true,
        message: 'Berhasil mengirim transaksi ke tab Transaksi POS!',
        data: json,
      };
    } else {
      return {
        success: false,
        message: `HTTP Error: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('Failed to sync to Google Sheets:', error);
    return {
      success: false,
      message: error.message || 'Gagal terhubung ke Google Sheets. Periksa koneksi internet atau URL Apps Script.',
    };
  }
}

/**
 * Mengirimkan Katalog Barang ke Google Sheets
 */
export async function sendProductsToGoogleSheets(
  webAppUrl: string,
  products: Product[]
): Promise<SyncResponse> {
  const targetUrl = webAppUrl || DEFAULT_GOOGLE_WEB_APP_URL;

  if (!targetUrl || targetUrl.trim() === '') {
    return {
      success: false,
      message: 'URL Google Web App belum diatur. Silakan isi URL di menu Pengaturan.',
    };
  }

  try {
    const payload = {
      action: 'sync_products',
      products: products,
    };

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const json = await response.json().catch(() => ({ status: 'success' }));
      return {
        success: true,
        message: `Berhasil mengirim ${products.length} barang ke tab 'Katalog Barang'!`,
        data: json,
      };
    } else {
      return {
        success: false,
        message: `HTTP Error: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('Failed to sync products to Google Sheets:', error);
    return {
      success: false,
      message: error.message || 'Gagal sinkronkan Katalog Barang ke Google Sheets.',
    };
  }
}

/**
 * Mengirimkan Backup Data aplikasi ke Google Sheets
 */
export async function sendBackupToGoogleSheets(
  webAppUrl: string,
  transactions: Transaction[],
  products: Product[],
  settings: StoreSettings
): Promise<SyncResponse> {
  const targetUrl = webAppUrl || DEFAULT_GOOGLE_WEB_APP_URL;

  if (!targetUrl || targetUrl.trim() === '') {
    return {
      success: false,
      message: 'URL Google Web App belum diatur. Silakan isi URL di menu Pengaturan.',
    };
  }

  try {
    const payload = {
      action: 'sync_backup',
      totalTransactions: transactions.length,
      totalProducts: products.length,
      storeName: settings.storeName || 'Kasir POS',
      fullBackupData: {
        transactions,
        products,
        settings,
        exportDate: new Date().toISOString(),
      },
    };

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const json = await response.json().catch(() => ({ status: 'success' }));
      return {
        success: true,
        message: 'Berhasil mengirim data backup ke tab Backup Data POS!',
        data: json,
      };
    } else {
      return {
        success: false,
        message: `HTTP Error: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('Failed to sync backup to Google Sheets:', error);
    return {
      success: false,
      message: error.message || 'Gagal mengirim Backup ke Google Sheets.',
    };
  }
}

/**
 * Mengambil data rekap/transaksi dari Google Sheets (GET Request)
 */
export async function fetchFromGoogleSheets(webAppUrl: string): Promise<SyncResponse> {
  const targetUrl = webAppUrl || DEFAULT_GOOGLE_WEB_APP_URL;

  if (!targetUrl || targetUrl.trim() === '') {
    return {
      success: false,
      message: 'URL Google Web App belum diatur. Silakan isi URL di menu Pengaturan.',
    };
  }

  try {
    const response = await fetch(`${targetUrl}?action=get_data`, {
      method: 'GET',
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        message: 'Berhasil mengambil data dari Google Sheets!',
        data: data,
      };
    } else {
      return {
        success: false,
        message: `HTTP Status: ${response.status}`,
      };
    }
  } catch (error: any) {
    console.error('Failed to fetch from Google Sheets:', error);
    return {
      success: false,
      message: error.message || 'Gagal mengambil data dari Google Sheets.',
    };
  }
}

/**
 * Template Kode Google Apps Script untuk ditempel oleh pengguna di Google Sheet mereka
 */
export const GOOGLE_APPS_SCRIPT_TEMPLATE = `
/**
 * GOOGLE APPS SCRIPT CODE TEMPLATE (KASIR POS - MULTI TAB)
 * Tempelkan seluruh kode ini di Google Sheets -> Ekstensi -> Apps Script
 */

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var data = JSON.parse(e.postData.contents);
    var action = data.action || "add_transaction";

    // ==========================================
    // 1. SYNC TRANSAKSI HARIAN
    // ==========================================
    if (action === "add_transaction") {
      var sheet = ss.getSheetByName("Transaksi POS");
      if (!sheet) {
        sheet = ss.insertSheet("Transaksi POS");
      }

      if (sheet.getLastRow() === 0) {
        var headers = [
          "No. Invoice", "Tanggal", "Waktu", "Pelanggan", "Daftar Barang & Qty", 
          "Total (Rp)", "Metode Pembayaran", "Uang Bayar", "Kembalian", "Waktu Sync"
        ];
        sheet.appendRow(headers);
        
        var headerRange = sheet.getRange(1, 1, 1, headers.length);
        headerRange.setBackground("#4F46E5"); // Indigo
        headerRange.setFontColor("#FFFFFF");
        headerRange.setFontWeight("bold");
        headerRange.setHorizontalAlignment("center");
        headerRange.setVerticalAlignment("middle");
        sheet.setRowHeight(1, 35);
      }

      sheet.appendRow([
        data.invoiceNo,
        data.date,
        data.time,
        data.customerName || "-",
        data.items,
        data.totalAmount,
        data.paymentMethod === "Kasbon" ? "Kasbon (Belum Bayar)" : data.paymentMethod,
        data.amountPaid,
        data.change,
        new Date().toLocaleString("id-ID")
      ]);

      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 6).setNumberFormat('"Rp"#,,##0');
      sheet.getRange(lastRow, 8).setNumberFormat('"Rp"#,,##0');
      sheet.getRange(lastRow, 9).setNumberFormat('"Rp"#,,##0');
      sheet.getRange(lastRow, 1, 1, 10).setVerticalAlignment("middle");
      sheet.getRange(lastRow, 5).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Transaksi berhasil dikirim ke tab 'Transaksi POS'!"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // ==========================================
    // 2. SYNC KATALOG BARANG
    // ==========================================
    if (action === "sync_products") {
      var prodSheet = ss.getSheetByName("Katalog Barang");
      if (!prodSheet) {
        prodSheet = ss.insertSheet("Katalog Barang");
      } else {
        prodSheet.clear(); // Refresh data produk
      }

      var prodHeaders = ["ID Barang", "Nama Barang", "Kategori", "Harga Jual (Rp)", "Harga Modal (Rp)", "Stok", "Tanggal Input"];
      prodSheet.appendRow(prodHeaders);

      var pHeaderRange = prodSheet.getRange(1, 1, 1, prodHeaders.length);
      pHeaderRange.setBackground("#0891B2"); // Cyan/Teal
      pHeaderRange.setFontColor("#FFFFFF");
      pHeaderRange.setFontWeight("bold");
      pHeaderRange.setHorizontalAlignment("center");
      prodSheet.setRowHeight(1, 35);

      var products = data.products || [];
      for (var i = 0; i < products.length; i++) {
        var p = products[i];
        prodSheet.appendRow([
          p.id || "-",
          p.name || "-",
          p.category || "Umum",
          p.price || 0,
          p.costPrice || 0,
          p.stock !== undefined ? p.stock : "Tidak Dibatasi",
          p.createdAt || new Date().toISOString()
        ]);

        var rowIdx = i + 2;
        prodSheet.getRange(rowIdx, 4).setNumberFormat('"Rp"#,,##0');
        prodSheet.getRange(rowIdx, 5).setNumberFormat('"Rp"#,,##0');
      }

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Katalog " + products.length + " barang berhasil disinkronkan ke tab 'Katalog Barang'!"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // ==========================================
    // 3. SYNC BACKUP DATA FULL
    // ==========================================
    if (action === "sync_backup") {
      var backupSheet = ss.getSheetByName("Backup Data POS");
      if (!backupSheet) {
        backupSheet = ss.insertSheet("Backup Data POS");
      }

      if (backupSheet.getLastRow() === 0) {
        var bHeaders = ["Tanggal & Waktu Backup", "Jumlah Transaksi", "Jumlah Produk", "Nama Toko", "Raw JSON Data Backup"];
        backupSheet.appendRow(bHeaders);

        var bHeaderRange = backupSheet.getRange(1, 1, 1, bHeaders.length);
        bHeaderRange.setBackground("#059669"); // Emerald
        bHeaderRange.setFontColor("#FFFFFF");
        bHeaderRange.setFontWeight("bold");
        bHeaderRange.setHorizontalAlignment("center");
        backupSheet.setRowHeight(1, 35);
      }

      backupSheet.appendRow([
        new Date().toLocaleString("id-ID"),
        data.totalTransactions || 0,
        data.totalProducts || 0,
        data.storeName || "Kasir POS",
        JSON.stringify(data.fullBackupData || {})
      ]);

      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "Backup lengkap berhasil disimpan ke tab 'Backup Data POS'!"
      })).setMimeType(ContentService.MimeType.JSON);
    }

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Transaksi POS") || ss.getActiveSheet();
    var rows = sheet.getDataRange().getValues();

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      totalRows: rows.length,
      data: rows
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
`.trim();

