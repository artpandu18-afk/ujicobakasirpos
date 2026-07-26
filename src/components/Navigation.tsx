import React from 'react';
import { ShoppingCart, Package, Database, Settings } from 'lucide-react';

export type TabType = 'kasir' | 'katalog' | 'backup' | 'pengaturan';

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  itemCountInCart?: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  itemCountInCart = 0,
}) => {
  const tabs = [
    {
      id: 'kasir' as TabType,
      label: 'Menu Kasir',
      sublabel: 'Transaksi',
      icon: ShoppingCart,
      badge: itemCountInCart > 0 ? itemCountInCart : undefined,
    },
    {
      id: 'katalog' as TabType,
      label: 'Katalog Barang',
      sublabel: 'Produk & Harga',
      icon: Package,
    },
    {
      id: 'backup' as TabType,
      label: 'Backup & Rekap',
      sublabel: 'Laporan & JSON',
      icon: Database,
    },
    {
      id: 'pengaturan' as TabType,
      label: 'Pengaturan',
      sublabel: 'Nama Usaha & Sync',
      icon: Settings,
    },
  ];

  return (
    <nav className="bg-white border-b border-slate-200/80 shadow-xs mb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-2 sm:space-x-8 overflow-x-auto no-scrollbar py-2 sm:py-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 py-3 sm:py-4 px-3 sm:px-4 border-b-2 text-sm font-semibold whitespace-nowrap transition-all rounded-t-xl ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </div>
                <div className="text-left">
                  <div className="leading-none flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-indigo-600 text-white">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-normal text-slate-400 hidden sm:block mt-0.5">
                    {tab.sublabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
