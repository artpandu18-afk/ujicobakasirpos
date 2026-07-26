import React, { useState } from 'react';
import { Product, StoreSettings } from '../types';
import { formatRupiah, generateId } from '../utils/format';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Search,
  Check,
  X,
  Tag,
  DollarSign,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface KatalogTabProps {
  products: Product[];
  settings?: StoreSettings;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
}

const DEFAULT_CATEGORIES = ['Makanan', 'Minuman', 'Snack', 'Sembako', 'Jasa', 'Lainnya'];

export const KatalogTab: React.FC<KatalogTabProps> = ({
  products,
  settings,
  onSaveProduct,
  onDeleteProduct,
}) => {
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [priceInput, setPriceInput] = useState<string>('');
  const [costPriceInput, setCostPriceInput] = useState<string>('');
  const [stockInput, setStockInput] = useState<string>('');
  const [category, setCategory] = useState<string>('Makanan');
  const [customCategory, setCustomCategory] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('All');

  // Delete confirmation modal state & error message
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Populate form for editing
  const handleEditClick = (product: Product) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setEditingId(product.id);
    setName(product.name);
    setPriceInput(String(product.price));
    setCostPriceInput(product.costPrice !== undefined ? String(product.costPrice) : '');
    setStockInput(product.stock !== undefined ? String(product.stock) : '');

    if (DEFAULT_CATEGORIES.includes(product.category)) {
      setCategory(product.category);
      setCustomCategory('');
    } else {
      setCategory('Lainnya');
      setCustomCategory(product.category);
    }
    // Scroll smoothly to top form so the user immediately sees the editing view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset Form
  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPriceInput('');
    setCostPriceInput('');
    setStockInput('');
    setCategory('Makanan');
    setCustomCategory('');
    setErrorMsg(null);
  };

  // Handle Save Product (New or Edit)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Nama barang tidak boleh kosong!');
      return;
    }

    // Clean price input to accept formatted inputs
    const cleanedPriceStr = priceInput.toString().replace(/[^0-9.]/g, '').replace(',', '.');
    const price = parseFloat(cleanedPriceStr);

    if (isNaN(price) || price < 0) {
      setErrorMsg('Harga satuan harus berupa angka positif yang valid!');
      return;
    }

    let costPrice: number | undefined = undefined;
    if (settings?.enableCostPrice && costPriceInput.trim()) {
      const parsedCost = parseFloat(costPriceInput.replace(/[^0-9.]/g, '').replace(',', '.'));
      if (!isNaN(parsedCost) && parsedCost >= 0) {
        costPrice = parsedCost;
      }
    }

    let stock: number | undefined = undefined;
    if (settings?.enableStockManagement && stockInput.trim()) {
      const parsedStock = parseInt(stockInput, 10);
      if (!isNaN(parsedStock) && parsedStock >= 0) {
        stock = parsedStock;
      }
    }

    const finalCategory =
      category === 'Lainnya' && customCategory.trim()
        ? customCategory.trim()
        : category;

    const existingProduct = products.find((p) => p.id === editingId);

    const newProduct: Product = {
      id: editingId || generateId(),
      name: name.trim(),
      price: price,
      costPrice: costPrice !== undefined ? costPrice : existingProduct?.costPrice,
      category: finalCategory || 'Umum',
      stock: stock !== undefined ? stock : existingProduct?.stock,
      createdAt: existingProduct?.createdAt || new Date().toISOString(),
    };

    onSaveProduct(newProduct);
    
    // Show visual feedback message
    const actionText = editingId ? 'diperbarui' : 'ditambahkan';
    setFeedbackMsg(`Barang "${name.trim()}" berhasil ${actionText}!`);
    setTimeout(() => setFeedbackMsg(null), 3500);

    resetForm();
  };

  // Handle Confirm Delete Product
  const handleConfirmDelete = () => {
    if (!productToDelete) return;

    const deletedName = productToDelete.name;
    const deletedId = productToDelete.id;

    onDeleteProduct(deletedId);

    if (editingId === deletedId) {
      resetForm();
    }

    setProductToDelete(null);
    setFeedbackMsg(`Barang "${deletedName}" telah berhasil dihapus dari katalog.`);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Unique category list for filter
  const allCategories = Array.from(
    new Set(['All', ...DEFAULT_CATEGORIES, ...products.map((p) => p.category)])
  );

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = filterCategory === 'All' || p.category === filterCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* FORM TAMBAH / EDIT BARANG BARU (5 cols) */}
      <div className="lg:col-span-5 space-y-6">
        <div className={`p-5 sm:p-6 rounded-2xl border transition-all ${
          editingId 
            ? 'bg-amber-50/40 border-amber-300 ring-2 ring-amber-400/20 shadow-md' 
            : 'bg-white border-slate-200/80 shadow-xs'
        }`}>
          
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Package className={`w-5 h-5 ${editingId ? 'text-amber-600' : 'text-indigo-600'}`} />
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Barang Katalog' : 'Tambah Barang Baru'}
              </h2>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal Edit</span>
              </button>
            )}
          </div>

          {editingId && (
            <div className="mb-4 p-3 bg-amber-100/80 text-amber-900 rounded-xl text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Anda sedang mengubah data barang ini. Klik "Update Barang" untuk menyimpan.</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-xs font-medium flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {feedbackMsg && (
            <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-medium flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Nama Barang */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Barang / Produk <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Kopi Susu Aren 250ml"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full text-xs font-medium bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Harga Satuan */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Harga Satuan / Harga Jual (Rp) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  placeholder="15000"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-bold bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Harga Modal (HPP) - Conditional */}
            {settings?.enableCostPrice && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Harga Modal / HPP (Rp) <span className="text-slate-400 font-normal">(Untuk hitung profit)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="text"
                    placeholder="10000"
                    value={costPriceInput}
                    onChange={(e) => setCostPriceInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                {priceInput && costPriceInput && !isNaN(parseFloat(priceInput)) && !isNaN(parseFloat(costPriceInput)) && (
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Estimasi Profit: {formatRupiah(Math.max(0, parseFloat(priceInput) - parseFloat(costPriceInput)))} / unit
                  </p>
                )}
              </div>
            )}

            {/* Kelola Stok - Conditional */}
            {settings?.enableStockManagement && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Jumlah Stok Barang <span className="text-slate-400 font-normal">(Sisa Stok)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 50"
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            )}

            {/* Kategori */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Barang
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs font-medium bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Category Input if Lainnya */}
            {category === 'Lainnya' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Kategori Kustom
                </label>
                <input
                  type="text"
                  placeholder="e.g. Aksesoris"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full text-xs font-medium bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className={`w-full py-3 px-4 rounded-xl text-white text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 ${
                editingId
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'
              }`}
            >
              {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingId ? 'Update Barang' : 'Simpan Barang Baru'}</span>
            </button>

          </form>

        </div>
      </div>

      {/* TABEL DAFTAR KATALOG (7 cols) */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Daftar Katalog Barang</h3>
              <p className="text-xs text-slate-500">
                Total {products.length} barang terdaftar
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto">
              {allCategories.slice(0, 6).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    filterCategory === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'All' ? 'Semua' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari barang berdasarkan nama atau kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3">Barang & Kategori</th>
                  {settings?.enableStockManagement && <th className="p-3 text-center">Stok</th>}
                  <th className="p-3 text-right">Harga Satuan</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={settings?.enableStockManagement ? 4 : 3} className="text-center py-8 text-slate-400">
                      Tidak ada barang di katalog. Silakan tambahkan barang baru.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const profitPerUnit = p.costPrice !== undefined ? Math.max(0, p.price - p.costPrice) : undefined;
                    return (
                      <tr 
                        key={p.id} 
                        className={`transition-colors ${
                          editingId === p.id 
                            ? 'bg-amber-50/80 font-semibold' 
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 rounded-md">
                              {p.category}
                            </span>
                            {settings?.enableCostPrice && p.costPrice !== undefined && (
                              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                                Profit: {formatRupiah(profitPerUnit || 0)}
                              </span>
                            )}
                          </div>
                        </td>

                        {settings?.enableStockManagement && (
                          <td className="p-3 text-center font-bold">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-xs ${
                              (p.stock ?? 0) <= 5
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-800'
                            }`}>
                              {p.stock !== undefined ? `${p.stock} item` : '-'}
                            </span>
                          </td>
                        )}

                        <td className="p-3 text-right font-bold text-slate-900">
                          <div>{formatRupiah(p.price)}</div>
                          {settings?.enableCostPrice && p.costPrice !== undefined && (
                            <div className="text-[10px] text-slate-400 font-normal">
                              Modal: {formatRupiah(p.costPrice)}
                            </div>
                          )}
                        </td>

                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              onClick={() => handleEditClick(p)}
                              title="Edit Barang"
                              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setProductToDelete(p)}
                              title="Hapus Barang"
                              className="p-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>
      </div>

      {/* MODAL KONFIRMASI HAPUS BARANG */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Barang</h3>
                <p className="text-xs text-slate-500">Tindakan ini tidak dapat dibatalkan</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
              Apakah Anda yakin ingin menghapus barang <strong className="text-slate-900">{productToDelete.name}</strong> ({formatRupiah(productToDelete.price)}) dari katalog?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-200 transition-colors cursor-pointer"
              >
                Hapus Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
