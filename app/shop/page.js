'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useStore } from '../../lib/store';
import { tokenize, matchesSearch } from '../../lib/search';
import ProductCard from '../../components/ProductCard';

function ShopInner() {
  const { products, categories } = useStore();
  const params = useSearchParams();
  const initialCat = params.get('cat') || 'all';
  const [cat, setCat] = useState(initialCat);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');

  const catById = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories]);

  const list = useMemo(() => {
    let l = [...products];
    if (cat !== 'all') l = l.filter((p) => p.category === cat);
    if (q.trim()) {
      const queryTokens = tokenize(q);
      l = l.filter((p) => matchesSearch(p, queryTokens, catById[p.category] || ''));
    }
    if (sort === 'price-asc') l.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') l.sort((a, b) => b.price - a.price);
    else if (sort === 'likes') l.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    else l.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    return l;
  }, [products, cat, q, sort, catById]);

  const countFor = (id) => (id === 'all' ? products.length : products.filter((p) => p.category === id).length);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-6">
      <h1 className="text-2xl font-black text-slate-700">المعرض — {list.length}{list.length !== products.length ? ` من ${products.length}` : ''} منتج</h1>

      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحثي عن منتج..."
          className="grow px-4 py-3 rounded-full border border-sky-200 bg-white outline-none focus:border-sky-400 text-sm"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-4 py-3 rounded-full border border-sky-200 bg-white text-sm font-bold text-slate-600 outline-none">
          <option value="newest">الأحدث</option>
          <option value="price-asc">السعر: من الأقل</option>
          <option value="price-desc">السعر: من الأعلى</option>
          <option value="likes">الأكثر إعجاباً</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setCat('all')} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold ${cat === 'all' ? 'bg-sky-500 text-white' : 'bg-white border border-sky-200 text-slate-600'}`}>
          الكل ({countFor('all')})
        </button>
        {categories.filter((c) => countFor(c.id) > 0).map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold ${cat === c.id ? 'bg-sky-500 text-white' : 'bg-white border border-sky-200 text-slate-600'}`}>
            {c.emoji} {c.name} ({countFor(c.id)})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16 text-slate-400 font-bold">ما لقينا منتجات مطابقة 🦋<br /><span className="text-sm font-normal">جرّبي كلمة بحث ثانية أو قسم ثاني</span></div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 mt-4">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-slate-400">جارِ تحميل المعرض...</div>}>
      <ShopInner />
    </Suspense>
  );
}
