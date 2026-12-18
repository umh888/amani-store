'use client';

import { useState } from 'react';
import { useStore } from '../lib/store';

// صندوق الاشتراك في القائمة البريدية — يُستخدم في التذييل وفي الرئيسية
export default function NewsletterBox() {
  const { subscribeNewsletter, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const res = subscribeNewsletter(email, '', 'footer');
    if (res === 'invalid') { showToast('اكتبي إيميل صحيح'); return; }
    if (res === 'exists') { showToast('إيميلك مسجّل عنا أصلاً 🌸'); setDone(true); return; }
    setEmail('');
    setDone(true);
    showToast('تم اشتراكك في القائمة البريدية 🌸');
  };

  return (
    <div className="bg-gradient-to-l from-sky-100 via-sky-50 to-cream-100 rounded-[2rem] border border-sky-100 p-6 sm:p-8 text-center">
      <div className="text-3xl mb-2">✉️</div>
      <h2 className="text-xl font-black text-slate-700">اشتركي ليصلك جديدنا</h2>
      <p className="text-sm text-slate-500 mt-1">منتجات جديدة وعروض وخصومات — على إيميلك مباشرة، بدون إزعاج.</p>
      {done ? (
        <p className="mt-4 font-bold text-emerald-600">✓ تم الاشتراك — أهلاً فيكِ معنا 🌸</p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="إيميلك"
            dir="ltr"
            className="grow px-4 py-3 rounded-full border border-sky-200 outline-none text-sm bg-white text-right"
          />
          <button type="submit" className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-7 py-3 rounded-full text-sm whitespace-nowrap">اشتركي</button>
        </form>
      )}
      <p className="text-[11px] text-slate-400 mt-3">بالاشتراك بتوافقي نرسل لك جديد المنتجات والعروض على إيميلك — ويمكنك إلغاء الاشتراك بأي وقت.</p>
    </div>
  );
}
