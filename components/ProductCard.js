'use client';

import Link from 'next/link';
import { useStore, stockBadge, categoryEmoji } from '../lib/store';

const GRADIENTS = {
  makeup: 'from-pink-200 via-rose-100 to-sky-100',
  skincare: 'from-emerald-100 via-teal-50 to-sky-100',
  hair: 'from-amber-100 via-orange-50 to-rose-100',
  personal: 'from-sky-100 via-cyan-50 to-emerald-50',
  body: 'from-violet-100 via-purple-50 to-pink-100',
  perfumes: 'from-fuchsia-100 via-pink-50 to-amber-50',
  accessories: 'from-yellow-100 via-amber-50 to-orange-100',
  default: 'from-sky-100 via-blue-50 to-cream-100'
};

export default function ProductCard({ product }) {
  const { addToCart, toggleFav, favorites, showToast, categories } = useStore();
  const badge = stockBadge(product.stock);
  const isFav = favorites.includes(product.id);
  const out = product.stock <= 0;
  const grad = GRADIENTS[product.category] || GRADIENTS.default;
  const emoji = categoryEmoji(categories, product.category);

  const share = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/product/${product.id}` : '';
    const text = `${product.name} — ₪${product.price}`;
    try {
      if (navigator.share) await navigator.share({ title: product.name, text, url });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(`${text} ${url}`); showToast('انسخ رابط المنتج ✓'); }
    } catch {}
  };

  return (
    <div className="fade-up bg-white rounded-3xl border border-sky-100 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
      <Link href={`/product/${product.id}`} className="relative block">
        <div className={`relative aspect-square bg-gradient-to-br ${grad} flex items-center justify-center`}>
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-6xl">{emoji}</span>
          )}
          {product.isNew && (
            <span className="absolute top-2 right-2 bg-sky-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">جديد</span>
          )}
          {badge && (
            <span className={`absolute bottom-2 right-2 text-xs font-bold px-2.5 py-1 rounded-full ${badge.cls}`}>{badge.text}</span>
          )}
        </div>
        <div className="absolute top-2 left-2 flex gap-1.5">
          <button
            onClick={(e) => { e.preventDefault(); toggleFav(product.id); }}
            aria-label="عجبتني"
            className={`w-9 h-9 rounded-full bg-white/90 shadow flex items-center justify-center text-lg ${isFav ? 'text-rose-500' : 'text-slate-400'}`}
          >
            {isFav ? '♥' : '♡'}
          </button>
          <button
            onClick={(e) => { e.preventDefault(); share(); }}
            aria-label="شاركي"
            className="w-9 h-9 rounded-full bg-white/90 shadow flex items-center justify-center text-slate-500"
          >
            ↗
          </button>
        </div>
      </Link>
      <div className="p-3 flex flex-col gap-1.5 grow">
        <Link href={`/product/${product.id}`}>
          <h3 className="font-bold text-slate-700 leading-snug line-clamp-2 min-h-[2.6em]">{product.name}</h3>
        </Link>
        {product.brand && <span className="text-xs text-slate-400">{product.brand}</span>}
        <div className="flex items-baseline gap-2 mt-auto">
          <span className="text-lg font-extrabold text-sky-600">₪{product.price}</span>
          {product.oldPrice && product.oldPrice > product.price && (
            <span className="text-sm text-slate-400 line-through">₪{product.oldPrice}</span>
          )}
          {(product.likes || 0) > 0 && <span className="text-xs text-rose-400 mr-auto">♥ {product.likes}</span>}
        </div>
        <button
          disabled={out}
          onClick={() => addToCart(product)}
          className={`w-full py-2.5 rounded-full font-bold text-sm transition ${out ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-sky-500 hover:bg-sky-600 text-white'}`}
        >
          {out ? 'نفذت الكمية' : 'أضيفي للسلة'}
        </button>
      </div>
    </div>
  );
}
