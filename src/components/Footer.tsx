import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200/80 py-4 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        <p className="font-sans">
          © {new Date().getFullYear()} Aplikasi POS Web Kasir Sederhana
        </p>
        <p className="text-[11px] font-mono text-indigo-600/80 mt-0.5 tracking-wider font-semibold">
          kasirsimple.pnd.art
        </p>
      </div>
    </footer>
  );
};
