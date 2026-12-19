'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore, normalizePhone, orderDisplayTotal } from '../../lib/store';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function AccountPage() {
  const { user, signInWithGoogle, signInDemo, signOut, orders, showToast, settings, subscribers, subscribeNewsletter, deleteSubscriber } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  // طلبات الحساب: بنفس رقم الجوال (بصيغه المختلفة) أو بالاسم
  const myOrders = user ? orders.filter((o) => o.phone && user.phone ? normalizePhone(o.phone) === normalizePhone(user.phone) : o.name === user.name) : [];
  const mySub = user ? subscribers.find((s) => s.email === String(user.email || '').toLowerCase()) : null;

  const google = async () => {
    setBusy(true);
    const res = await signInWithGoogle();
    setBusy(false);
    if (res === 'demo') {
      // الوضع التجريبي: دخول محلي بالاسم والإيميل
    }
  };

  const demo = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) { showToast('اكتبي الاسم والإيميل'); return; }
    signInDemo(name.trim(), email.trim(), phone.trim());
    showToast('أهلاً فيكِ 🌸');
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 pt-10">
        <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm text-center">
          <div className="text-5xl mb-3">👤</div>
          <h1 className="text-2xl font-black text-slate-700">أهلاً فيكِ بالأماني</h1>
          <p className="text-slate-400 text-sm mt-2 leading-relaxed">ادخلي مرة وحدة، وكل ما ترجعي بتلاقي حسابك مستنيكِ — نقاطك وطلباتك محفوظة.</p>
          <div className="mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-sm font-bold text-amber-700">
            🎁 أنشئي ملفك الشخصي واحصلي على خصم ₪{settings.profileReward ?? 1} من التوصيل — بيخصم تلقائياً من أول طلب فيه رسوم توصيل
          </div>
          <button onClick={google} disabled={busy} className="w-full mt-6 bg-white border-2 border-slate-200 hover:border-sky-400 font-bold text-slate-700 py-3.5 rounded-full flex items-center justify-center gap-2">
            <span className="text-xl">G</span> المتابعة مع Google
          </button>
          <p className="text-[11px] text-slate-400 mt-2">بنوخد اسمك وإيميلك بس، وما بننشر إشي باسمك.</p>
          {!isSupabaseConfigured && (
            <form onSubmit={demo} className="mt-6 border-t border-sky-50 pt-5 text-right">
              <p className="text-xs font-bold text-amber-600 mb-3">⚠️ الوضع التجريبي: دخول Google غير مفعّل بعد — فعّليه من لوحة الإدارة ← الإعدادات (يحتاج مشروع Supabase). مؤقتاً ادخلي بحساب تجريبي:</p>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك" className="w-full px-4 py-3 rounded-2xl border border-sky-200 outline-none text-sm mb-2" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="إيميلك" dir="ltr" className="w-full px-4 py-3 rounded-2xl border border-sky-200 outline-none text-sm mb-2 text-right" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="جوالك (اختياري — لربط طلباتك السابقة وحساب نقاطها)" dir="ltr" className="w-full px-4 py-3 rounded-2xl border border-sky-200 outline-none text-sm mb-2 text-right" />
              <button type="submit" className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 rounded-full">دخول تجريبي</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8">
      <div className="bg-white rounded-[2rem] border border-sky-100 p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-700">هلا {user.name} 🌸</h1>
            <p className="text-sm text-slate-400 mt-1" dir="ltr">{user.email}</p>
            {user.phone && <p className="text-sm text-slate-400 mt-1" dir="ltr">{user.phone}</p>}
            {user.demo && <span className="inline-block mt-1 bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">حساب تجريبي</span>}
          </div>
          <button onClick={signOut} className="text-sm font-bold text-rose-500 border border-rose-200 px-4 py-2 rounded-full">تسجيل الخروج</button>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-amber-50 rounded-3xl p-4 text-center">
            <div className="text-3xl font-black text-amber-600">⭐ {user.points || 0}</div>
            <div className="text-sm font-bold text-slate-600">نقطة ولاء</div>
            <div className="text-xs text-slate-400 mt-1">كل نقطة = ₪{settings.pointsValue} خصم • تُضاف {settings.pointsPerOrder} نقطة مع كل طلب مكتمل</div>
          </div>
          <div className="bg-sky-50 rounded-3xl p-4 text-center">
            <div className="text-3xl font-black text-sky-600">{myOrders.length}</div>
            <div className="text-sm font-bold text-slate-600">طلباتك</div>
            <div className="text-xs text-slate-400 mt-1">تتبعي أي طلب برقمه</div>
          </div>
        </div>
      </div>

      {user.profileRewardUsed !== undefined && (
        <div className={`mt-3 rounded-3xl p-4 text-sm font-bold text-center ${user.profileRewardUsed === false ? 'bg-emerald-50 border border-emerald-100 text-emerald-700' : 'bg-slate-50 border border-slate-100 text-slate-500'}`}>
          {user.profileRewardUsed === false
            ? `🎁 خصم ملفك الشخصي: ₪${settings.profileReward ?? 1} من التوصيل — متاح ✓ بيتطبق تلقائياً على طلبك الجاي اللي فيه رسوم توصيل`
            : '🎁 خصم ملفك الشخصي: تم استخدامه ✓'}
        </div>
      )}

      <div className="mt-5 bg-sky-50 rounded-3xl p-4 text-sm text-slate-600 flex flex-wrap items-center gap-2 justify-between">
        {mySub ? (
          <>
            <span>✉️ إيميلك مضاف تلقائياً للقائمة البريدية — بيوصلك جديد المنتجات والعروض.</span>
            <button onClick={() => { deleteSubscriber(mySub.id); showToast('تم إلغاء اشتراكك من القائمة البريدية'); }} className="text-xs font-bold text-rose-500 border border-rose-200 px-3 py-1.5 rounded-full">إلغاء الاشتراك</button>
          </>
        ) : (
          <>
            <span>✉️ اشتركي في القائمة البريدية ليصلك جديد المنتجات والعروض.</span>
            <button onClick={() => { subscribeNewsletter(user.email, user.name, 'account'); showToast('تم اشتراكك في القائمة البريدية 🌸'); }} className="text-xs font-bold text-white bg-sky-500 px-3 py-1.5 rounded-full">اشتركي</button>
          </>
        )}
      </div>

      <div className="mt-5 bg-white rounded-[2rem] border border-sky-100 p-6 shadow-sm">
        <h2 className="font-black text-slate-700 mb-3">طلباتك</h2>
        {myOrders.length === 0 ? (
          <p className="text-sm text-slate-400">لسا ما عندك طلبات — <Link href="/shop" className="text-sky-600 font-bold">تسوّقي الآن</Link></p>
        ) : (
          <div className="space-y-2">
            {myOrders.map((o) => (
              <Link key={o.id} href={`/track?num=${o.number}`} className="flex justify-between items-center bg-sky-50/60 rounded-2xl px-4 py-3 hover:bg-sky-50">
                <span className="font-bold text-slate-700" dir="ltr">{o.number}</span>
                <span className="text-sm text-slate-500">{o.items.length} منتج • ₪{orderDisplayTotal(o)}</span>
                <span className="text-xs font-bold text-sky-600">تتبع ←</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
