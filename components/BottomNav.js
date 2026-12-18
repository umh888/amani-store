'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '../lib/store';

const ITEMS = [
  { href: '/', label: 'الرئيسية', icon: '🏠' },
  { href: '/shop', label: 'المعرض', icon: '🛍️' },
  { href: '/cart', label: 'السلة', icon: '🛒' },
  { href: '/track', label: 'تتبع', icon: '📦' },
  { href: '/account', label: 'حسابي', icon: '👤' }
];

export default function BottomNav() {
  const pathname = usePathname();
  const { cartCount } = useStore();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-sky-100 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]">
      <div className="grid grid-cols-5">
        {ITEMS.map((it) => {
          const active = pathname === it.href;
          return (
            <Link key={it.href} href={it.href} className={`relative py-2 flex flex-col items-center gap-0.5 text-[11px] font-bold ${active ? 'text-sky-600' : 'text-slate-400'}`}>
              <span className="text-xl relative">
                {it.icon}
                {it.href === '/cart' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -left-2 bg-rose-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">{cartCount}</span>
                )}
              </span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
