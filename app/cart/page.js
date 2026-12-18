'use client';

import Link from 'next/link';
import { useStore } from '../../lib/store';

export default function CartPage() {
  const { cart, updateQty, removeFromCart, cartTotal, cartCount, showToast } = useStore();

  const shareCart = async () => {
    const lines = cart.map((i) => `• ${i.name}${i.variant ? ` (${i.variant})` : ''} × ${i.qty} = ₪${i.price * i.qty}`).join('\n');
    const text = `سلتي من متجر الأماني كوزماتك:\n${lines}\nالإجمالي: ₪${cartTotal}`;
    try {
      if (navigator.share) await navigator.share({ title: 'سلتي — متجر الأماني', text });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); showToast('انسخت السلة ✓'); }
    } catch {}
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-16 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-2xl font-black text-slate-700">السلة فاضية</h1>
        <p className="text-slate-400 mt-2">لسا ما أضفتي إشي — تصفحي المعرض واختاري اللي بيعجبك</p>
        <Link href="/shop" className="inline-block mt-6 bg-sky-500 hover:bg-sky-600 text-white font-bold px-8 py-3 rounded-full">تسوّقي الآن</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6">
      <h1 className="text-2xl font-black text-slate-700">سلة التسوّق ({cartCount})</h1>
      <div className="mt-5 space-y-3">
        {cart.map((item) => (
          <div key={item.productId + '|' + item.variant} className="bg-white rounded-3xl border border-sky-100 p-4 flex gap-3 items-center shadow-sm">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sky-100 to-cream-100 flex items-center justify-center text-3xl shrink-0">💄</div>
            <div className="grow min-w-0">
              <Link href={`/product/${item.productId}`} className="font-bold text-slate-700 leading-snug block">{item.name}</Link>
              {item.variant && <div className="text-xs text-sky-600 font-bold mt-0.5">{item.variant}</div>}
              <div className="text-sm text-slate-400 mt-0.5">سعر القطعة: ₪{item.price}</div>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center border border-sky-200 rounded-full overflow-hidden">
                  <button onClick={() => updateQty(item.productId, item.variant, item.qty - 1)} className="w-8 h-8 font-black text-sky-600">−</button>
                  <span className="w-8 text-center font-bold text-sm">{item.qty}</span>
                  <button onClick={() => updateQty(item.productId, item.variant, item.qty + 1)} className="w-8 h-8 font-black text-sky-600">+</button>
                </div>
                <span className="font-extrabold text-sky-600">₪{item.price * item.qty}</span>
              </div>
            </div>
            <button onClick={() => removeFromCart(item.productId, item.variant)} className="text-rose-400 hover:text-rose-600 text-sm font-bold shrink-0">حذف ✕</button>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <div className="flex justify-between font-bold text-slate-700 text-lg">
          <span>الإجمالي</span>
          <span className="text-sky-600">₪{cartTotal}</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">رسوم التوصيل تُحسب حسب منطقتك في الخطوة الجاية.</p>
        <div className="flex gap-2 mt-4">
          <Link href="/checkout" className="grow text-center bg-sky-500 hover:bg-sky-600 text-white font-bold py-3.5 rounded-full">كمّلي الطلب ←</Link>
          <button onClick={shareCart} className="px-5 py-3.5 rounded-full border border-sky-200 font-bold text-sky-600 text-sm">شاركي سلتك ↗</button>
        </div>
      </div>
    </div>
  );
}
