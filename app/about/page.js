'use client';

import Link from 'next/link';
import { useStore } from '../../lib/store';

export default function AboutPage() {
  const { settings } = useStore();
  return (
    <div className="max-w-3xl mx-auto px-4 pt-8">
      <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm text-center">
        <div className="text-5xl mb-3">🦋</div>
        <h1 className="text-3xl font-black text-slate-700">عن متجر الأماني كوزماتك</h1>
        <p className="text-sky-600 font-bold mt-1">{settings.slogan}</p>
        <p className="text-slate-500 leading-loose mt-5 whitespace-pre-line">{settings.aboutText}</p>
        <div className="grid grid-cols-3 gap-3 mt-8 text-center">
          <div className="bg-sky-50 rounded-3xl p-4"><div className="text-2xl">💄</div><div className="font-bold text-sm text-slate-700 mt-1">منتجات أصلية</div><div className="text-xs text-slate-400">مختارة بعناية</div></div>
          <div className="bg-sky-50 rounded-3xl p-4"><div className="text-2xl">🚚</div><div className="font-bold text-sm text-slate-700 mt-1">توصيل لكل غزة</div><div className="text-xs text-slate-400">5 مناطق</div></div>
          <div className="bg-sky-50 rounded-3xl p-4"><div className="text-2xl">⭐</div><div className="font-bold text-sm text-slate-700 mt-1">نقاط ولاء</div><div className="text-xs text-slate-400">مع كل طلب</div></div>
        </div>
        <Link href="/shop" className="inline-block mt-8 bg-sky-500 hover:bg-sky-600 text-white font-bold px-8 py-3 rounded-full">شاركي الأماني 🦋</Link>
      </div>
    </div>
  );
}
