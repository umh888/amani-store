'use client';

import { useState } from 'react';
import { useStore } from '../../lib/store';

const inputCls = 'w-full px-4 py-3 rounded-2xl border border-sky-200 outline-none text-sm bg-white focus:border-sky-400';

export default function ContactPage() {
  const { settings, sendMessage, showToast } = useStore();
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) { showToast('عبّي الاسم والجوال والرسالة'); return; }
    setBusy(true);
    await sendMessage(form);
    setBusy(false);
    setForm({ name: '', phone: '', email: '', message: '' });
    setSent(true);
    showToast('وصلت رسالتك ✓ بنرد عليكِ بأسرع وقت');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8">
      <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm">
        <h1 className="text-2xl font-black text-slate-700 text-center">تواصلي معنا</h1>
        <p className="text-slate-400 text-sm text-center mt-1">لأي سؤال عن منتج أو طلب — إحنا معكِ</p>
        <div className="mt-6 space-y-3">
          {settings.whatsapp && (
            <a href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-3xl p-4 hover:shadow transition">
              <span className="text-3xl">💬</span>
              <span><span className="font-bold text-slate-700 block">واتساب</span><span className="text-sm text-slate-500" dir="ltr">{settings.whatsapp}</span></span>
            </a>
          )}
          {settings.instagram && (
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-pink-50 border border-pink-100 rounded-3xl p-4 hover:shadow transition">
              <span className="text-3xl">📸</span>
              <span><span className="font-bold text-slate-700 block">إنستغرام</span><span className="text-sm text-slate-500" dir="ltr">@{settings.instagram}</span></span>
            </a>
          )}
          {settings.phone && (
            <a href={`tel:${settings.phone}`} className="flex items-center gap-3 bg-sky-50 border border-sky-100 rounded-3xl p-4 hover:shadow transition">
              <span className="text-3xl">📞</span>
              <span><span className="font-bold text-slate-700 block">هاتف</span><span className="text-sm text-slate-500" dir="ltr">{settings.phone}</span></span>
            </a>
          )}
          {!settings.whatsapp && !settings.instagram && !settings.phone && (
            <p className="text-center text-slate-400 text-sm bg-sky-50 rounded-3xl p-5">بيانات التواصل تُضاف من لوحة الإدارة ← الإعدادات (واتساب، إنستغرام، هاتف).</p>
          )}
        </div>
        <p className="text-xs text-slate-400 text-center mt-6">أوقات الرد: يومياً — بنرد بأسرع وقت ممكن 💙</p>
      </div>

      {/* نموذج رسالة من داخل المتجر */}
      <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm mt-5">
        <h2 className="text-xl font-black text-slate-700 text-center">📩 ابعتي لنا رسالة</h2>
        <p className="text-slate-400 text-sm text-center mt-1">اكتبي رسالتك هنا وبنرد عليكِ — بدون ما تطلعي من المتجر</p>
        {sent ? (
          <div className="mt-6 bg-emerald-50 border border-emerald-100 rounded-3xl p-5 text-center">
            <div className="text-3xl mb-2">✓</div>
            <p className="font-bold text-emerald-700">وصلت رسالتك، شكراً 🌸</p>
            <p className="text-sm text-slate-500 mt-1">بنرد عليكِ بأسرع وقت ممكن.</p>
            <button onClick={() => setSent(false)} className="mt-3 text-sm font-bold text-sky-600">ابعتي رسالة ثانية</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسمك *" className={inputCls} />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="جوالك * — مثال 0599123456" dir="ltr" className={inputCls + ' text-right'} />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="إيميلك (اختياري)" dir="ltr" className={inputCls + ' text-right'} />
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="اكتبي رسالتك هنا... *" rows={4} className={inputCls} />
            <button type="submit" disabled={busy} className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-3.5 rounded-full">
              {busy ? 'جارِ الإرسال...' : 'إرسال الرسالة ✓'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
