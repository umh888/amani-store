'use client';

import Link from 'next/link';
import { useStore } from '../lib/store';
import ProductCard from '../components/ProductCard';
import NewsletterBox from '../components/NewsletterBox';

export default function HomePage() {
  const { products, categories, settings, mysteryBox } = useStore();
  const featured = products.filter((p) => p.featured && p.stock > 0).slice(0, 6);
  const byCategory = categories
    .map((c) => ({ ...c, items: products.filter((p) => p.category === c.id && p.stock > 0).slice(0, 10), count: products.filter((p) => p.category === c.id).length }))
    .filter((c) => c.count > 0);

  return (
    <div>
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-sky-200 via-sky-100 to-cream-100 px-6 py-10 sm:py-14 text-center">
          <div className="text-6xl sm:text-7xl mb-3">🦋</div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-700 leading-snug">{settings.heroTitle}</h1>
          <p className="text-slate-500 mt-3 max-w-xl mx-auto leading-relaxed">{settings.heroSubtitle}</p>
          <Link href="/shop" className="inline-block mt-6 bg-sky-500 hover:bg-sky-600 text-white font-bold px-8 py-3 rounded-full shadow">
            اكتشفي عالم الأماني
          </Link>
          <div className="mt-4 text-sm font-bold text-sky-700">🚚 توصيل لكل غزة &nbsp;•&nbsp; 💳 تحويل بنكي أو PalPay &nbsp;•&nbsp; ⭐ نقاط ولاء مع كل طلب</div>
        </div>
      </section>

      {/* الأقسام */}
      <section className="max-w-6xl mx-auto px-4 mt-10">
        <h2 className="text-xl font-black text-slate-700 mb-4">تسوّقي حسب القسم</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {categories.filter((c) => products.some((p) => p.category === c.id)).map((c) => {
            const count = products.filter((p) => p.category === c.id).length;
            const soon = count === 0;
            return (
              <Link key={c.id} href={`/shop?cat=${c.id}`} className="relative bg-white rounded-3xl border border-sky-100 p-4 text-center shadow-sm hover:shadow-md transition">
                <div className="text-4xl mb-2">{c.emoji}</div>
                <div className="font-bold text-sm text-slate-700">{c.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{soon ? 'قريباً' : `${count} منتج`}</div>
                {soon && <span className="absolute top-2 left-2 bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full">قريباً</span>}
              </Link>
            );
          })}
        </div>
      </section>

      {/* منتجات مميزة */}
      {featured.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 mt-12">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-black text-slate-700">✨ منتجات مميزة</h2>
            <Link href="/shop" className="text-sm font-bold text-sky-600">شوفي الكل ←</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* ليش الأماني */}
      <section className="max-w-6xl mx-auto px-4 mt-12">
        <Link href="/about" className="block bg-white rounded-3xl border border-sky-100 p-6 text-center shadow-sm hover:shadow-md transition">
          <div className="text-2xl font-black text-slate-700">ليش الأماني؟ اكتشفي القصة ←</div>
          <p className="text-sm text-slate-500 mt-2">منتجات أصلية مختارة بعناية، وأسعار واضحة، وتوصيل لباب البيت.</p>
        </Link>
      </section>

      {/* منتجات حسب القسم */}
      {byCategory.map((c) => (
        <section key={c.id} className="max-w-6xl mx-auto px-4 mt-12">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-black text-slate-700">{c.emoji} {c.name}</h2>
            <Link href={`/shop?cat=${c.id}`} className="text-sm font-bold text-sky-600">شوفي الكل ({c.count}) ←</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {c.items.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}

      {/* القائمة البريدية */}
      <section className="max-w-6xl mx-auto px-4 mt-12">
        <NewsletterBox />
      </section>

      {/* البوكس الغامض */}
      <section className="max-w-6xl mx-auto px-4 mt-12">
        <div className="bg-gradient-to-l from-violet-100 via-purple-50 to-sky-100 rounded-[2rem] p-8 text-center border border-violet-100">
          <div className="text-4xl mb-2">🎁</div>
          <h2 className="text-2xl font-black text-slate-700">{mysteryBox.title || 'البوكس الغامض.. قريباً'}</h2>
          <p className="text-slate-500 mt-2">{mysteryBox.description}</p>
          {mysteryBox.active ? (
            <Link href="/shop" className="inline-block mt-5 bg-violet-500 hover:bg-violet-600 text-white font-bold px-7 py-3 rounded-full">اطلبي بوكسك</Link>
          ) : (
            <span className="inline-block mt-5 bg-white text-violet-600 font-bold px-7 py-3 rounded-full border border-violet-200">قريباً… تابعينا</span>
          )}
        </div>
      </section>

      {/* الغرفة السرية */}
      <section className="max-w-6xl mx-auto px-4 mt-8">
        <div className="bg-slate-800 rounded-[2rem] p-8 text-center text-white">
          <div className="text-4xl mb-2">🔒</div>
          <h2 className="text-2xl font-black">في غرفة سرية...</h2>
          <p className="text-slate-300 mt-2">كودها بس بستوري الإنستغرام 🤫 تابعينا واكتشفي العروض المخفية</p>
          <Link href="/secret-room" className="inline-block mt-5 bg-sky-500 hover:bg-sky-600 text-white font-bold px-7 py-3 rounded-full">ادخلي الغرفة السرية</Link>
        </div>
      </section>
    </div>
  );
}
