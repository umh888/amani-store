'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '../lib/store';

// مساعدة المتجر — إجابات جاهزة عن الأسئلة الشائعة.
// لاحقاً يمكن ربطها بخدمة ذكاء اصطناعي (Gemini) بمفتاح API من لوحة الإدارة.
const FAQS = [
  { q: 'كيف أطلب؟', a: 'أضيفي المنتجات للسلة، ثم من صفحة السلة اضغطي «كمّلي الطلب»، وعبّي اسمك وجوالك وعنوانك، وحوّلي المبلغ ببنك فلسطين أو PalPay.' },
  { q: 'كيف أدفع؟', a: 'الدفع بتحويل يدوي فقط: بنك فلسطين أو محفظة PalPay، مع رفع صورة إشعار التحويل، أو كتابة اسم المحوّل والمبلغ.' },
  { q: 'وين التوصيل؟', a: 'نوصل لكل مناطق قطاع غزة: غزة، الشمال، الوسطى، خانيونس، رفح.' },
  { q: 'كيف أتتبع طلبي؟', a: 'من صفحة «تتبع الطلب» اكتبي رقم طلبك (مثال AM-XXXXX) وبيظهر لك حالته.' },
  { q: 'شو الغرفة السرية؟', a: 'عروض مخفية بكود يُنشر في ستوري الإنستغرام — أدخلي الكود في صفحة الغرفة السرية.' }
];

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'هلا فيكِ! أنا مساعدة متجر الأماني. اسأليني عن أي منتج، أو عن طلبك.' }
  ]);
  const { products } = useStore();

  const answer = (q) => {
    const faq = FAQS.find((f) => q.includes(f.q.replace('؟', '').slice(0, 6)));
    if (faq) return faq.a;
    const hit = products.find((p) => q.includes(p.name.split(' ')[0]) || p.name.includes(q));
    if (hit) return `${hit.name} — سعره ₪${hit.price}${hit.stock > 0 ? `، ومتوفر (${hit.stock} بالمتجر).` : '، ونفذت الكمية حالياً.'} شوفي صفحته للتفاصيل.`;
    if (q.includes('نقط') || q.includes('نقاط')) return 'مع كل طلب مكتمل بتاخدي نقاط ولاء، وبتقدري تستبدليها بخصم على طلباتك الجاية من صفحة حسابي.';
    if (q.includes('خصم') || q.includes('كود')) return 'عندك كود خصم؟ اكتبيه في صفحة إتمام الطلب قبل تأكيد الطلب.';
    return 'سؤال حلو! جربي تسأليني عن: طريقة الطلب، الدفع، التوصيل، تتبع الطلب، أو اسم منتج معين.';
  };

  const ask = (q) => {
    setMessages((m) => [...m, { from: 'me', text: q }, { from: 'bot', text: answer(q) }]);
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="مساعدة المتجر"
        className="fixed bottom-20 md:bottom-6 right-4 z-40 w-14 h-14 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-2xl shadow-lg flex items-center justify-center"
      >
        💬
      </button>
      {open && (
        <div className="fixed bottom-36 md:bottom-24 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm bg-white rounded-3xl border border-sky-100 shadow-xl overflow-hidden fade-up">
          <div className="bg-sky-500 text-white px-4 py-3 font-bold">مساعدة الأماني 🤍</div>
          <div className="h-72 overflow-y-auto p-3 space-y-2 bg-sky-50/50">
            {messages.map((m, i) => (
              <div key={i} className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${m.from === 'me' ? 'bg-sky-500 text-white mr-auto' : 'bg-white border border-sky-100 text-slate-600'}`}>
                {m.text}
              </div>
            ))}
          </div>
          <div className="p-3 flex flex-wrap gap-1.5 border-t border-sky-100">
            {FAQS.map((f) => (
              <button key={f.q} onClick={() => ask(f.q)} className="text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 px-3 py-1.5 rounded-full">{f.q}</button>
            ))}
          </div>
          <div className="px-3 pb-3 text-center text-[11px] text-slate-400">
            أو <Link href="/track" className="text-sky-600 font-bold">تتبعي طلبك برقمه</Link>
          </div>
        </div>
      )}
    </>
  );
}
