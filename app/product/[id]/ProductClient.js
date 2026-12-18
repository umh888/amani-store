'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore, stockBadge, categoryEmoji } from '../../../lib/store';
import ProductCard from '../../../components/ProductCard';

export default function ProductClient({ productId }) {
  const { products, addToCart, toggleFav, favorites, showToast, categories } = useStore();
  const product = products.find((p) => p.id === productId);
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState('');
  const [imgIdx, setImgIdx] = useState(0);

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 pt-16 text-center">
        <div className="text-5xl mb-3">🦋</div>
        <p className="font-bold text-slate-500">المنتج مش موجود</p>
        <Link href="/shop" className="inline-block mt-4 bg-sky-500 text-white font-bold px-6 py-2.5 rounded-full">ارجعي للمعرض</Link>
      </div>
    );
  }

  const badge = stockBadge(product.stock);
  const out = product.stock <= 0;
  const isFav = favorites.includes(product.id);
  const images = product.images && product.images.length ? product.images : [product.image || ''];
  const variants = product.variants || [];
  const needsVariant = variants.length > 0 && !variant;
  const similar = products.filter((p) => p.category === product.category && p.id !== product.id && p.stock > 0).slice(0, 4);

  const share = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) await navigator.share({ title: product.name, text: `${product.name} — ₪${product.price}`, url });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(url); showToast('انسخ رابط المنتج ✓'); }
    } catch {}
  };

  const shadeLabel = (o) => {
    const m = /^د\((\d+)\)$/.exec(o);
    return m ? `درجة ${m[1]}` : o;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-6">
      <div className="text-sm text-slate-400 mb-4">
        <Link href="/" className="hover:text-sky-600">الرئيسية</Link> / <Link href="/shop" className="hover:text-sky-600">المعرض</Link> / {product.name}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* الصور */}
        <div>
          <div className="relative aspect-square rounded-[2rem] bg-gradient-to-br from-sky-100 via-blue-50 to-cream-100 flex items-center justify-center overflow-hidden border border-sky-100">
            {images[imgIdx] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images[imgIdx]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-8xl">{categoryEmoji(categories, product.category)}</span>
            )}
            {product.isNew && <span className="absolute top-3 right-3 bg-sky-500 text-white text-xs font-bold px-3 py-1 rounded-full">جديد</span>}
            {badge && <span className={`absolute bottom-3 right-3 text-xs font-bold px-3 py-1 rounded-full ${badge.cls}`}>{badge.text}</span>}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {images.map((src, i) => (
                <button key={i} onClick={() => setImgIdx(i)} className={`w-16 h-16 rounded-2xl overflow-hidden border-2 shrink-0 ${i === imgIdx ? 'border-sky-500' : 'border-sky-100'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* التفاصيل */}
        <div>
          <h1 className="text-2xl font-black text-slate-700 leading-snug">{product.name}</h1>
          {product.brand && <p className="text-slate-400 text-sm mt-1">العلامة: {product.brand}</p>}
          <div className="flex items-baseline gap-3 mt-3">
            <span className="text-3xl font-extrabold text-sky-600">₪{product.price}</span>
            {product.oldPrice && product.oldPrice > product.price && <span className="text-lg text-slate-400 line-through">₪{product.oldPrice}</span>}
            {(product.likes || 0) > 0 && <span className="text-sm text-rose-400">♥ {product.likes} عجبتهم</span>}
          </div>

          {product.description ? (
            <p className="text-slate-500 leading-relaxed mt-4 whitespace-pre-line">{product.description}</p>
          ) : (
            <p className="text-slate-500 leading-relaxed mt-4 text-sm">منتج أصلي مختار بعناية من متجر الأماني كوزماتك.</p>
          )}

          {variants.map((v, vi) => (
            <div key={vi} className="mt-5">
              <div className="font-bold text-slate-700 mb-2">{v.name}: {variant ? <span className="text-sky-600">{shadeLabel(variant)}</span> : <span className="text-amber-600 text-sm">اختاري {v.name === 'اللون' ? 'اللون' : 'الخيار'} أولاً</span>}</div>
              <div className="flex flex-wrap gap-2">
                {v.options.map((o) => (
                  <button key={o} onClick={() => setVariant(o)} className={`px-4 py-2 rounded-full text-sm font-bold border ${variant === o ? 'bg-sky-500 text-white border-sky-500' : 'bg-white border-sky-200 text-slate-600 hover:border-sky-400'}`}>{shadeLabel(o)}</button>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-5 flex items-center gap-3">
            <span className="font-bold text-slate-700">الكمية:</span>
            <div className="flex items-center border border-sky-200 rounded-full overflow-hidden bg-white">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-10 font-black text-sky-600 text-lg">−</button>
              <span className="w-10 text-center font-bold">{qty}</span>
              <button onClick={() => setQty(Math.min(product.stock || 99, qty + 1))} className="w-10 h-10 font-black text-sky-600 text-lg">+</button>
            </div>
            <span className="text-sm text-slate-400">المتوفر: {product.stock}</span>
          </div>

          <div className="mt-6 flex gap-2">
            <button
              disabled={out || needsVariant}
              onClick={() => addToCart(product, variant, qty)}
              className={`grow py-3.5 rounded-full font-bold ${out || needsVariant ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-sky-500 hover:bg-sky-600 text-white'}`}
            >
              {out ? 'نفذت الكمية' : needsVariant ? 'اختاري اللون أولاً' : `أضيفي للسلة — ₪${product.price * qty}`}
            </button>
            <button onClick={() => toggleFav(product.id)} aria-label="عجبتني" className={`w-12 h-12 rounded-full border flex items-center justify-center text-2xl ${isFav ? 'bg-rose-50 border-rose-200 text-rose-500' : 'bg-white border-sky-200 text-slate-400'}`}>
              {isFav ? '♥' : '♡'}
            </button>
            <button onClick={share} aria-label="شاركي" className="w-12 h-12 rounded-full bg-white border border-sky-200 flex items-center justify-center text-xl text-slate-500">↗</button>
          </div>

          <div className="mt-6 bg-sky-50 rounded-3xl p-4 text-sm text-slate-500 leading-relaxed">
            🚚 توصيل لكل مناطق قطاع غزة (غزة، الشمال، الوسطى، خانيونس، رفح)<br />
            💳 الدفع بتحويل بنكي (بنك فلسطين) أو محفظة PalPay<br />
            📦 تتبعي طلبك برقمه من صفحة «تتبع الطلب»
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-black text-slate-700 mb-4">منتجات مشابهة</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {similar.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
