'use client';

import Link from 'next/link';
import { useStore } from '../lib/store';

const NAV = [
  { href: '/', label: 'الرئيسية' },
  { href: '/shop', label: 'المعرض' },
  { href: '/secret-room', label: 'الغرفة السرية' },
  { href: '/about', label: 'عن الأماني' },
  { href: '/contact', label: 'تواصلي معنا' }
];

export default function Header() {
  const { cartCount, settings, user } = useStore();
  return (
    <header className="bg-white sticky top-0 z-40 shadow-sm">
      {settings.announcement && (
        <div className="text-center text-xs sm:text-sm text-white bg-sky-500 py-1.5 px-2 font-bold">📣 {settings.announcement}</div>
      )}
      <div className="text-center text-xs sm:text-sm text-sky-700 bg-sky-50 py-1.5 px-2 font-semibold">
        {settings.slogan || 'جمالك.. بتفاصيلك'}
      </div>
      <div className="max-w-6xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-3">
        <Link href="/cart" className="relative flex items-center gap-1.5 text-slate-600 hover:text-sky-600 order-1">
          <span className="text-2xl">🛒</span>
          <span className="hidden sm:inline text-sm font-bold">السلة</span>
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -left-1.5 bg-rose-500 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span>
          )}
        </Link>
        <Link href="/" className="order-2 text-center select-none">
          <div className="text-2xl sm:text-3xl font-black tracking-wide text-slate-700" style={{ fontFamily: 'Georgia, serif' }}>
            AMANI <span className="text-sky-500">🦋</span>
          </div>
          <div className="text-xs sm:text-sm font-bold text-sky-600">متجر الأماني كوزماتك</div>
        </Link>
        <Link href="/account" className="order-3 flex items-center gap-1.5 text-slate-600 hover:text-sky-600">
          <span className="text-2xl">👤</span>
          <span className="hidden sm:inline text-sm font-bold">{user ? user.name.split(' ')[0] : 'حسابي'}</span>
          {user && (user.points || 0) > 0 && (
            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">⭐ {user.points} نقطة</span>
          )}
        </Link>
      </div>
      <nav className="max-w-6xl mx-auto px-4 pb-2.5 flex justify-center gap-4 sm:gap-8 text-sm font-bold text-slate-600 overflow-x-auto">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap hover:text-sky-600">{n.label}</Link>
        ))}
      </nav>
    </header>
  );
}
