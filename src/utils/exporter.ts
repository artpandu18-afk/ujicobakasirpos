import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Transaction, StoreSettings, SoldItemSummary } from '../types';
import { formatRupiah, formatDateIndonesian } from './format';

/**
 * Export Transaksi dan Rekap Barang Terjual ke Excel (.xlsx) dengan Multi-Sheet
 */
export function exportTransactionsToExcel(
  transactions: Transaction[],
  dateTitle: string,
  storeName: string,
  soldItemsSummary?: SoldItemSummary[]
): void {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Daftar Transaksi Detail
  const txData = transactions.map((tx, idx) => ({
    'No': idx + 1,
    'No Invoice': tx.invoiceNo,
    'Tanggal': tx.date,
    'Waktu': tx.time,
    'Pelanggan': tx.customerName || '-',
    'Rincian Barang': (tx.items || []).map(item => `${item?.product?.name || 'Barang'} (x${item.qty})`).join(', '),
    'Total Bayar (Rp)': tx.totalAmount,
    'Metode Pembayaran': tx.paymentMethod,
    'Uang Dibayar (Rp)': tx.amountPaid,
    'Kembalian (Rp)': tx.change,
  }));
  const txWorksheet = XLSX.utils.json_to_sheet(txData);
  XLSX.utils.book_append_sheet(workbook, txWorksheet, 'Laporan Transaksi');

  // Sheet 2: Rekap Stok Barang Terjual
  if (soldItemsSummary && soldItemsSummary.length > 0) {
    const soldData = soldItemsSummary.map((item, idx) => ({
      'No': idx + 1,
      'Nama Barang': item.productName,
      'Kategori': item.category || 'Umum',
      'Jumlah Terjual (Qty)': item.totalQty,
      'Total Pendapatan (Rp)': item.totalRevenue,
    }));
    const soldWorksheet = XLSX.utils.json_to_sheet(soldData);
    XLSX.utils.book_append_sheet(workbook, soldWorksheet, 'Stok Barang Terjual');
  }

  // Generate filename
  const cleanDate = dateTitle.replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `Laporan_Kasir_${storeName.replace(/\s+/g, '_')}_${cleanDate}.xlsx`;

  XLSX.writeFile(workbook, filename);
}

/**
 * Export Rekapitulasi Pendapatan Harian / Rentang Tanggal ke Excel (.xlsx)
 */
export function exportRecapToExcel(
  dailySummaries: {
    date: string;
    totalTransactions: number;
    totalCash: number;
    totalQRIS: number;
    totalKasbon: number;
    grandTotal: number;
  }[],
  storeName: string,
  allTimeSoldItems?: SoldItemSummary[]
): void {
  const workbook = XLSX.utils.book_new();

  const data = dailySummaries.map((item, idx) => ({
    'No': idx + 1,
    'Tanggal': item.date,
    'Jumlah Transaksi': item.totalTransactions,
    'Total Cash (Rp)': item.totalCash,
    'Total QRIS (Rp)': item.totalQRIS,
    'Total Kasbon (Rp)': item.totalKasbon,
    'Grand Total (Rp)': item.grandTotal,
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekapitulasi Harian');

  if (allTimeSoldItems && allTimeSoldItems.length > 0) {
    const soldData = allTimeSoldItems.map((item, idx) => ({
      'No': idx + 1,
      'Nama Barang': item.productName,
      'Kategori': item.category || 'Umum',
      'Jumlah Terjual (Qty)': item.totalQty,
      'Total Omset (Rp)': item.totalRevenue,
    }));
    const soldWorksheet = XLSX.utils.json_to_sheet(soldData);
    XLSX.utils.book_append_sheet(workbook, soldWorksheet, 'Total Barang Terjual');
  }

  const filename = `Rekapitulasi_Pendapatan_${storeName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

/**
 * Export Laporan PDF Rapi & Lengkap (Termasuk Tabel Transaksi & Tabel Barang Terjual)
 */
export function exportReportToPDF(
  transactions: Transaction[],
  title: string,
  storeSettings: StoreSettings,
  summary: { totalCash: number; totalQRIS: number; totalKasbon: number; grandTotal: number },
  soldItemsSummary?: SoldItemSummary[]
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPos = 15;

  const checkAddPage = (requiredSpace: number) => {
    if (yPos + requiredSpace > pageHeight - 15) {
      doc.addPage();
      yPos = 18;
      return true;
    }
    return false;
  };

  // Header Toko
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(79, 70, 229); // Indigo 600
  doc.text((storeSettings.storeName || 'KASIR').toUpperCase(), pageWidth / 2, yPos, { align: 'center' });

  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(storeSettings.storeAddress || '', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.text(`No. Telp: ${storeSettings.storePhone || '-'}`, pageWidth / 2, yPos, { align: 'center' });

  yPos += 7;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(14, yPos, pageWidth - 14, yPos);

  // Judul Laporan
  yPos += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`LAPORAN TRANSAKSI & PENJUALAN: ${title}`, 14, yPos);

  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dicetak pada: ${formatDateIndonesian(new Date().toISOString())} ${new Date().toLocaleTimeString('id-ID')}`, 14, yPos);

  // Box Ringkasan Finansial
  yPos += 7;
  doc.setFillColor(248, 250, 252);
  doc.rect(14, yPos, pageWidth - 28, 18, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, yPos, pageWidth - 28, 18, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  const colWidth = (pageWidth - 28) / 4;
  doc.text('TOTAL CASH', 14 + colWidth * 0.5, yPos + 5.5, { align: 'center' });
  doc.text('TOTAL QRIS', 14 + colWidth * 1.5, yPos + 5.5, { align: 'center' });
  doc.text('KASBON (UNPAID)', 14 + colWidth * 2.5, yPos + 5.5, { align: 'center' });
  doc.text('GRAND TOTAL', 14 + colWidth * 3.5, yPos + 5.5, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setTextColor(16, 185, 129); // Cash Green
  doc.text(formatRupiah(summary.totalCash), 14 + colWidth * 0.5, yPos + 13, { align: 'center' });

  doc.setTextColor(124, 58, 237); // QRIS Purple
  doc.text(formatRupiah(summary.totalQRIS), 14 + colWidth * 1.5, yPos + 13, { align: 'center' });

  doc.setTextColor(217, 119, 6); // Kasbon Amber
  doc.text(formatRupiah(summary.totalKasbon), 14 + colWidth * 2.5, yPos + 13, { align: 'center' });

  doc.setTextColor(79, 70, 229); // Grand Total Indigo
  doc.text(formatRupiah(summary.grandTotal), 14 + colWidth * 3.5, yPos + 13, { align: 'center' });

  yPos += 24;

  // TABEL 1: DETAIL TRANSAKSI
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Detail Transaksi Penjualan', 14, yPos);

  yPos += 5;

  const renderTxHeader = () => {
    doc.setFillColor(79, 70, 229);
    doc.rect(14, yPos, pageWidth - 28, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    doc.text('No', 17, yPos + 4.8);
    doc.text('Waktu', 26, yPos + 4.8);
    doc.text('Invoice', 43, yPos + 4.8);
    doc.text('Pelanggan', 76, yPos + 4.8);
    doc.text('Barang & Qty', 108, yPos + 4.8);
    doc.text('Metode', 160, yPos + 4.8);
    doc.text('Total (Rp)', pageWidth - 17, yPos + 4.8, { align: 'right' });
    yPos += 7;
  };

  renderTxHeader();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  transactions.forEach((tx, idx) => {
    if (checkAddPage(8)) {
      renderTxHeader();
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, yPos, pageWidth - 28, 7, 'F');
    }

    const itemsStr = (tx.items || []).map((i) => `${i?.product?.name || 'Barang'} (x${i.qty})`).join(', ');

    doc.text(String(idx + 1), 17, yPos + 4.8);
    doc.text(tx.time, 26, yPos + 4.8);
    doc.text(tx.invoiceNo, 43, yPos + 4.8);
    doc.text((tx.customerName || '-').slice(0, 15), 76, yPos + 4.8);
    doc.text(itemsStr.slice(0, 28) + (itemsStr.length > 28 ? '...' : ''), 108, yPos + 4.8);
    doc.text(tx.paymentMethod, 160, yPos + 4.8);
    doc.text(formatRupiah(tx.totalAmount), pageWidth - 17, yPos + 4.8, { align: 'right' });

    yPos += 7;
  });

  // TABEL 2: REKAP STOK BARANG TERJUAL
  if (soldItemsSummary && soldItemsSummary.length > 0) {
    yPos += 8;
    if (checkAddPage(25)) {
      // Header created
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('2. Tabel Rekapitulasi Stok Barang Terjual', 14, yPos);

    yPos += 5;

    const renderSoldHeader = () => {
      doc.setFillColor(16, 185, 129); // Emerald Header
      doc.rect(14, yPos, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);

      doc.text('No', 17, yPos + 4.8);
      doc.text('Nama Barang / Produk', 28, yPos + 4.8);
      doc.text('Kategori', 105, yPos + 4.8);
      doc.text('Terjual (Qty)', 148, yPos + 4.8, { align: 'center' });
      doc.text('Total Omset (Rp)', pageWidth - 17, yPos + 4.8, { align: 'right' });
      yPos += 7;
    };

    renderSoldHeader();

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    soldItemsSummary.forEach((item, idx) => {
      if (checkAddPage(8)) {
        renderSoldHeader();
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, yPos, pageWidth - 28, 7, 'F');
      }

      doc.text(String(idx + 1), 17, yPos + 4.8);
      doc.text(item.productName.slice(0, 38), 28, yPos + 4.8);
      doc.text(item.category || 'Umum', 105, yPos + 4.8);
      doc.text(`${item.totalQty} item`, 148, yPos + 4.8, { align: 'center' });
      doc.text(formatRupiah(item.totalRevenue), pageWidth - 17, yPos + 4.8, { align: 'right' });

      yPos += 7;
    });
  }

  // Footer Watermark Page Numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `kasirsimple.pnd.art - Halaman ${i} dari ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  doc.save(`Laporan_Kasir_${title.replace(/\s+/g, '_')}.pdf`);
}

/**
 * Konversi string CSS yang mengandung oklch(...) menjadi rgb(...) atau rgba(...)
 * agar html2canvas dapat melakukan rendering tanpa error:
 * "Attempting to parse an unsupported color function 'oklch'"
 */
export function oklchToRgb(cssText: string): string {
  if (!cssText || !cssText.toLowerCase().includes('oklch')) return cssText;

  let result = cssText;
  let count = 0;

  while (result.toLowerCase().includes('oklch') && count < 3) {
    count++;
    result = result.replace(/oklch\s*\(([^)]+)\)/gi, (match, innerGroup) => {
      try {
        const inner = innerGroup.trim();
        const slashIndex = inner.indexOf('/');
        let colorPart = inner;
        let alphaPart: string | undefined = undefined;

        if (slashIndex !== -1) {
          colorPart = inner.substring(0, slashIndex).trim();
          alphaPart = inner.substring(slashIndex + 1).trim();
        }

        const components = colorPart.split(/[\s,]+/);
        if (components.length < 3) return 'rgb(0,0,0)';

        const lRaw = components[0];
        const cRaw = components[1];
        const hRaw = components[2];

        let L = lRaw.endsWith('%') ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
        let C = parseFloat(cRaw);
        let H = 0;
        if (hRaw && hRaw.toLowerCase() !== 'none') {
          H = parseFloat(hRaw);
        }

        if (isNaN(L)) L = 0;
        if (isNaN(C)) C = 0;
        if (isNaN(H)) H = 0;

        let alpha = 1;
        if (alphaPart !== undefined) {
          alpha = alphaPart.endsWith('%') ? parseFloat(alphaPart) / 100 : parseFloat(alphaPart);
          if (isNaN(alpha)) alpha = 1;
        }

        // OKLCH to OKLAB
        const hRad = (H * Math.PI) / 180;
        const a = C * Math.cos(hRad);
        const b = C * Math.sin(hRad);

        // OKLAB to linear RGB
        const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
        const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
        const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

        const L_ = Math.pow(Math.max(0, l_), 3);
        const M_ = Math.pow(Math.max(0, m_), 3);
        const S_ = Math.pow(Math.max(0, s_), 3);

        const r_lin = +4.0767416621 * L_ - 3.3077115913 * M_ + 0.2309699292 * S_;
        const g_lin = -1.2684380046 * L_ + 2.6097574011 * M_ - 0.3413193965 * S_;
        const b_lin = -0.0041960863 * L_ - 0.7034186147 * M_ + 1.7076147010 * S_;

        const gamma = (v: number) => {
          const abs = Math.abs(v);
          const g = abs > 0.0031308 ? 1.055 * Math.pow(abs, 1 / 2.4) - 0.055 : 12.92 * abs;
          return Math.min(255, Math.max(0, Math.round(g * 255)));
        };

        const r = gamma(r_lin);
        const g = gamma(g_lin);
        const bComp = gamma(b_lin);

        if (alpha < 1) {
          return `rgba(${r}, ${g}, ${bComp}, ${Number(alpha.toFixed(3))})`;
        }
        return `rgb(${r}, ${g}, ${bComp})`;
      } catch {
        return 'rgb(0,0,0)';
      }
    });
  }

  return result;
}

/**
 * Fallback generator using 2D Canvas if DOM html2canvas capturing fails
 */
export function generateReceiptImageCanvas(
  transaction: Transaction,
  settings: StoreSettings,
  filename: string
): void {
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 360;
    const items = transaction.items || [];
    const height = 320 + items.length * 28;

    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Outer Border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    let y = 35;
    ctx.textAlign = 'center';

    // Store Title
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText((settings.storeName || 'KASIR POS').toUpperCase(), width / 2, y);

    y += 18;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#64748b';
    if (settings.storeAddress) {
      ctx.fillText(settings.storeAddress, width / 2, y);
      y += 16;
    }
    if (settings.storePhone) {
      ctx.fillText(`Telp: ${settings.storePhone}`, width / 2, y);
      y += 16;
    }

    // Dashed Line
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(25, y);
    ctx.lineTo(width - 25, y);
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.setLineDash([]);

    // Tx Info
    y += 18;
    ctx.textAlign = 'left';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`No. Invoice : ${transaction.invoiceNo}`, 25, y);
    y += 16;
    ctx.fillText(`Tanggal     : ${transaction.date} ${transaction.time}`, 25, y);
    if (transaction.customerName) {
      y += 16;
      ctx.fillText(`Pelanggan   : ${transaction.customerName}`, 25, y);
    }
    y += 16;
    ctx.fillText(`Metode      : ${transaction.paymentMethod}`, 25, y);

    // Dashed Line
    y += 12;
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(25, y);
    ctx.lineTo(width - 25, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Items Header
    y += 18;
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('ITEM', 25, y);
    ctx.textAlign = 'center';
    ctx.fillText('QTY', 230, y);
    ctx.textAlign = 'right';
    ctx.fillText('SUBTOTAL', width - 25, y);

    y += 8;
    ctx.beginPath();
    ctx.moveTo(25, y);
    ctx.lineTo(width - 25, y);
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    // Items List
    ctx.font = '11px sans-serif';
    items.forEach((item) => {
      y += 18;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1e293b';
      const name = item?.product?.name || 'Barang';
      const nameStr = name.length > 20 ? name.substring(0, 18) + '..' : name;
      ctx.fillText(nameStr, 25, y);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.fillText(`${item.qty}`, 230, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(formatRupiah(item.subtotal || 0), width - 25, y);
    });

    // Dashed Line
    y += 16;
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(25, y);
    ctx.lineTo(width - 25, y);
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.setLineDash([]);

    // Totals
    y += 20;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('TOTAL BAYAR', 25, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4f46e5';
    ctx.fillText(formatRupiah(transaction.totalAmount), width - 25, y);

    y += 16;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Diterima (${transaction.paymentMethod}):`, 25, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatRupiah(transaction.amountPaid), width - 25, y);

    y += 16;
    ctx.textAlign = 'left';
    ctx.fillText('Kembalian:', 25, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatRupiah(transaction.change), width - 25, y);

    y += 16;
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(25, y);
    ctx.lineTo(width - 25, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Footer
    y += 20;
    ctx.textAlign = 'center';
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText(settings.receiptFooter || 'Terima Kasih!', width / 2, y);

    const imgData = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = imgData;
    a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (canvasErr) {
    console.error('Canvas receipt export failed:', canvasErr);
  }
}

/**
 * Capture Element DOM (misalnya preview Struk) dan download sebagai file Gambar (PNG)
 */
export async function downloadElementAsImage(
  elementId: string,
  filename: string,
  fallbackTx?: Transaction,
  fallbackSettings?: StoreSettings
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    if (fallbackTx && fallbackSettings) {
      generateReceiptImageCanvas(fallbackTx, fallbackSettings, filename);
      return;
    }
    console.error(`Element with id ${elementId} not found.`);
    alert('Gagal mengambil tampilan struk. Pastikan elemen struk terlihat di layar.');
    return;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2, // High resolution
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // 1. Convert all <style> contents
        const styleTags = Array.from(clonedDoc.querySelectorAll('style'));
        styleTags.forEach((styleTag) => {
          const css = styleTag.textContent || styleTag.innerHTML || '';
          if (css.toLowerCase().includes('oklch')) {
            const newStyle = clonedDoc.createElement('style');
            newStyle.textContent = oklchToRgb(css);
            if (styleTag.parentNode) {
              styleTag.parentNode.replaceChild(newStyle, styleTag);
            }
          }
        });

        // 2. Remove external link stylesheets that might contain oklch
        const linkTags = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
        linkTags.forEach((linkTag) => {
          try {
            const sheet = (linkTag as HTMLLinkElement).sheet;
            if (sheet) {
              let cssText = '';
              for (let i = 0; i < sheet.cssRules.length; i++) {
                cssText += sheet.cssRules[i].cssText + '\n';
              }
              if (cssText.toLowerCase().includes('oklch')) {
                const newStyle = clonedDoc.createElement('style');
                newStyle.textContent = oklchToRgb(cssText);
                if (linkTag.parentNode) {
                  linkTag.parentNode.replaceChild(newStyle, linkTag);
                }
              }
            }
          } catch {
            // ignore
          }
        });

        // 3. Process inline style attributes and computed styles on the target element and children
        const targetInClone = clonedDoc.getElementById(elementId);
        const elementsToProcess = targetInClone
          ? [targetInClone, ...Array.from(targetInClone.querySelectorAll('*'))]
          : Array.from(clonedDoc.querySelectorAll('*'));

        elementsToProcess.forEach((node) => {
          if (node instanceof HTMLElement) {
            const styleAttr = node.getAttribute('style');
            if (styleAttr && styleAttr.toLowerCase().includes('oklch')) {
              node.setAttribute('style', oklchToRgb(styleAttr));
            }

            try {
              const comp = clonedDoc.defaultView?.getComputedStyle(node);
              if (comp) {
                if (comp.backgroundColor && comp.backgroundColor.includes('oklch')) {
                  node.style.backgroundColor = oklchToRgb(comp.backgroundColor);
                }
                if (comp.color && comp.color.includes('oklch')) {
                  node.style.color = oklchToRgb(comp.color);
                }
                if (comp.borderColor && comp.borderColor.includes('oklch')) {
                  node.style.borderColor = oklchToRgb(comp.borderColor);
                }
              }
            } catch {
              // ignore
            }
          }
        });
      },
    });

    const image = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = image;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.warn('html2canvas failed, trying 2D canvas fallback:', err);
    if (fallbackTx && fallbackSettings) {
      generateReceiptImageCanvas(fallbackTx, fallbackSettings, filename);
    } else {
      alert('Gagal mendownload gambar struk. Silakan gunakan tombol Download PDF Struk.');
    }
  }
}

/**
 * Download Struk Pembayaran Langsung Sebagai File PDF (80mm Thermal Receipt Format)
 */
export function downloadReceiptAsPDF(transaction: Transaction, settings: StoreSettings): void {
  try {
    // Estimasi tinggi kertas berdasarkan jumlah item
    const items = transaction.items || [];
    const baseHeight = 120;
    const itemHeight = items.length * 8;
    const totalHeight = Math.max(140, baseHeight + itemHeight);

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, totalHeight],
    });

    // Store Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text((settings.storeName || 'KASIR').toUpperCase(), 40, 10, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    let y = 14;

    if (settings.storeAddress) {
      doc.text(settings.storeAddress, 40, y, { align: 'center' });
      y += 4;
    }
    if (settings.storePhone) {
      doc.text(`Telp: ${settings.storePhone}`, 40, y, { align: 'center' });
      y += 4;
    }

    doc.setLineWidth(0.2);
    doc.setDrawColor(180, 180, 180);
    doc.line(4, y, 76, y);

    y += 4;
    doc.setFontSize(7.5);
    doc.text(`No. Invoice : ${transaction.invoiceNo}`, 4, y);
    y += 4;
    doc.text(`Tanggal     : ${transaction.date} ${transaction.time}`, 4, y);
    if (transaction.customerName) {
      y += 4;
      doc.text(`Pelanggan   : ${transaction.customerName}`, 4, y);
    }
    y += 4;
    doc.text(`Metode      : ${transaction.paymentMethod}`, 4, y);

    y += 3;
    doc.line(4, y, 76, y);

    // Items Table Header
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('Item', 4, y);
    doc.text('Qty', 44, y, { align: 'center' });
    doc.text('Subtotal', 76, y, { align: 'right' });

    y += 2;
    doc.line(4, y, 76, y);

    // Items List
    doc.setFont('helvetica', 'normal');
    (transaction.items || []).forEach((item) => {
      y += 4;
      const productName = item?.product?.name || 'Barang';
      const nameStr = productName.length > 22 ? productName.substring(0, 20) + '..' : productName;
      doc.text(nameStr, 4, y);
      doc.text(`${item.qty}`, 44, y, { align: 'center' });
      doc.text(formatRupiah(item.subtotal), 76, y, { align: 'right' });
    });

    y += 3;
    doc.line(4, y, 76, y);

    // Totals
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('TOTAL BAYAR', 4, y);
    doc.text(formatRupiah(transaction.totalAmount), 76, y, { align: 'right' });

    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Diterima (${transaction.paymentMethod}):`, 4, y);
    doc.text(formatRupiah(transaction.amountPaid), 76, y, { align: 'right' });

    y += 4;
    doc.text('Kembalian:', 4, y);
    doc.text(formatRupiah(transaction.change), 76, y, { align: 'right' });

    y += 4;
    doc.line(4, y, 76, y);

    y += 5;
    doc.setFontSize(7);
    doc.text(settings.receiptFooter || 'Terima Kasih Telah Berbelanja!', 40, y, { align: 'center' });

    doc.save(`Struk_${transaction.invoiceNo}.pdf`);
  } catch (err) {
    console.error('Failed to generate receipt PDF:', err);
    alert('Gagal membuat PDF struk.');
  }
}
