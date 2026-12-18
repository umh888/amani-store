'use client';

import Link from 'next/link';
import { useStore } from '../lib/store';
import NewsletterBox from './NewsletterBox';

export default function Footer() {
  const { settings } = useStore();
  return (
    <footer className="bg-cream-100 mt-16 pb-24 md:pb-8">
      <div className="max-w-6xl mx-auto px-4 pt-10">
        <NewsletterBox />
      </div>
      <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <div className="text-2xl font-black text-slate-700" style={{ fontFamily: 'Georgia, serif' }}>AMANI 🦋</div>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">لمسات مختارة بعناية لتكمّل جمالك وأناقتك كل يوم.</p>
        </div>
        <div>
          <h4 className="font-bold text-slate-700 mb-3">روابط سريعة</h4>
          <ul className="space-y-2 text-sm text-slate-500">
            <li><Link href="/shop" className="hover:text-sky-600">المعرض</Link></li>
            <li><Link href="/about" className="hover:text-sky-600">عن الأماني</Link></li>
            <li><Link href="/track" className="hover:text-sky-600">تتبع الطلب</Link></li>
            <li><Link href="/contact" className="hover:text-sky-600">تواصلي معنا</Link></li>
            <li><Link href="/privacy" className="hover:text-sky-600">سياسة الخصوصية</Link></li>
            <li><Link href="/management" className="hover:text-sky-600">لوحة الإدارة</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-slate-700 mb-3">تواصلي معنا</h4>
          <ul className="space-y-2 text-sm text-slate-500">
            {settings.instagram && <li>📸 إنستغرام: <span dir="ltr">@{settings.instagram}</span></li>}
            {settings.whatsapp && <li>💬 واتساب: <span dir="ltr">{settings.whatsapp}</span></li>}
            {settings.phone && <li>📞 هاتف: <span dir="ltr">{settings.phone}</span></li>}
            {!settings.instagram && !settings.whatsapp && !settings.phone && (
              <li>أضيفي بيانات التواصل من لوحة الإدارة ← الإعدادات.</li>
            )}
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-slate-400 pb-4">© متجر الأماني كوزماتك — حيث يلتقي الجمال والأناقة</div>
    </footer>
  );
}
