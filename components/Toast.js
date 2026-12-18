'use client';

import { useStore } from '../lib/store';

export default function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white text-sm font-bold px-5 py-3 rounded-full shadow-lg fade-up whitespace-nowrap">
      {toast}
    </div>
  );
}
