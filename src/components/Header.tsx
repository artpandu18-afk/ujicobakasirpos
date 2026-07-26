import React, { useState, useEffect } from 'react';
import { StoreSettings } from '../types';
import { ShoppingBag, Clock, Wifi, Sparkles } from 'lucide-react';

interface HeaderProps {
  settings: StoreSettings;
  activeTab: string;
}

export const Header: React.FC<HeaderProps> = ({ settings }) => {
  const [time, setTime] = useState<string>('');
  const [date, setDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDate(now.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Store Brand / Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight leading-none">
                  {settings.storeName || 'Kasir Sederhana'}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
                  Kasir POS
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block mt-0.5">
                {settings.storeAddress || 'Sistem Kasir Web Offline-First'}
              </p>
            </div>
          </div>

          {/* Clock & Online Badge */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="hidden sm:flex flex-col items-end text-right border-r border-slate-200 pr-4">
              <div className="flex items-center text-xs font-semibold text-slate-700">
                <Clock className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                <span>{time}</span>
              </div>
              <span className="text-[11px] text-slate-500">{date}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium">
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden xs:inline">Offline & Cloud Sync</span>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};
