'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore, storeContact, waLink, normalizePhone } from '../../lib/store';

// ضغط صورة الإيصال قبل الحفظ (حتى لا تثقل التخزين المحلي)
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1000;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function CheckoutPage() {
  const { cart, cartTotal, settings, validateDiscount, placeOrder, showToast, orders, user, findCustomerByPhone, markProfileRewardUsed } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [receipt, setReceipt] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [useAlt, setUseAlt] = useState(false);
  const [transferName, setTransferName] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);

  // بعد نجاح الطلب تتبدّل الصفحة كلها لشاشة التأكيد على نفس الرابط —
  // نرجّع التمرير لفوق حتى يشوف الزبون التأكيد ورقم الطلب، مش الفوتر.
  useEffect(() => {
    if (done) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [done]);

  const areaObj = settings.deliveryAreas.find((a) => a.id === area);
  const deliveryFee = areaObj && areaObj.fee != null ? areaObj.fee : 0;
  const feeKnown = areaObj && areaObj.fee != null;
  const discount = useMemo(() => {
    if (!applied) return 0;
    return applied.type === 'percent' ? Math.round(cartTotal * applied.value / 100) : Math.min(applied.value, cartTotal);
  }, [applied, cartTotal]);

  // زبون سابق؟ تنبيه فوري بمجرد كتابة جوال له طلبات سابقة (حتى بدون ملف شخصي)
  const normPhone = normalizePhone(phone);
  const phoneOrders = useMemo(() => (normPhone.length >= 7 ? orders.filter((o) => normalizePhone(o.phone) === normPhone) : []), [orders, normPhone]);
  const custRecord = normPhone.length >= 7 ? findCustomerByPhone(phone) : null;
  const isReturning = phoneOrders.length > 0;
  const returnPoints = custRecord
    ? (custRecord.points || 0)
    : phoneOrders.filter((o) => o.status === 'delivered').length * (settings.pointsPerOrder || 10);

  // مكافأة الملف الشخصي: خصم لمرة واحدة من التوصيل (افتراضياً ₪1)؛
  // تُستهلك فقط إن خفّضت التوصيل فعلاً، وإن كانت رسوم التوصيل 0 تبقى محفوظة لطلب لاحق
  const rewardAmount = settings.profileReward ?? 1;
  const rewardAvailable = !!user && user.profileRewardUsed === false;
  const profileDiscount = rewardAvailable && deliveryFee > 0 ? Math.min(rewardAmount, deliveryFee) : 0;
  const deliveryShown = deliveryFee - profileDiscount;
  const total = cartTotal + deliveryShown - discount;

  const applyCode = () => {
    const c = validateDiscount(code);
    if (!c) { showToast('الكود غير صحيح أو منتهي'); return; }
    setApplied(c);
    showToast('تم تطبيق الخصم ✓');
  };

  const onReceipt = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const url = await fileToDataUrl(f);
      setReceipt(url);
      setReceiptName(f.name);
    } catch {
      showToast('تعذر قراءة الصورة');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!name.trim() || !phone.trim() || !area || !address.trim() || !paymentMethod) {
      showToast('عبّي الحقول المطلوبة *');
      return;
    }
    if (!useAlt && !receipt) { showToast('ارفعي صورة إشعار التحويل'); return; }
    if (useAlt && (!transferName.trim() || !transferAmount)) { showToast('اكتبي اسم المحوّل والمبلغ'); return; }
    setBusy(true);
    const order = await placeOrder({
      items: cart.map((i) => ({ productId: i.productId, name: i.name, price: i.price, qty: i.qty, variant: i.variant || '' })),
      subtotal: cartTotal, deliveryFee, discount, total, profileDiscount,
      name: name.trim(), phone: phone.trim(), area: areaObj.name, address: address.trim(), notes: notes.trim(),
      paymentMethod, receipt, transferName: useAlt ? transferName.trim() : '', transferAmount: useAlt ? Number(transferAmount) : null,
      discountCode: applied ? applied.code : ''
    });
    if (profileDiscount > 0) markProfileRewardUsed();
    setBusy(false);
    setDone(order);
  };

  if (done) {
    const contact = storeContact(settings);
    const doneCust = findCustomerByPhone(done.phone);
    const donePoints = doneCust ? (doneCust.points || 0) : 0;
    const shareOrder = async () => {
      const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/track?num=${done.number}`;
      const text = `طلبي من متجر الأماني كوزماتك — رقم الطلب ${done.number} — الإجمالي ₪${done.total}`;
      try {
        if (navigator.share) { await navigator.share({ title: 'طلبي — متجر الأماني', text, url }); return; }
      } catch {}
      try { await navigator.clipboard.writeText(url); showToast('تم نسخ رابط تتبع الطلب ✓'); } catch { showToast('رابط التتبع: ' + url); }
    };
    return (
      <div className="max-w-xl mx-auto px-4 pt-12 text-center">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-2xl font-black text-slate-700">تم استلام طلبك!</h1>
        <p className="text-slate-500 mt-3 leading-relaxed">
          شكراً {done.name} — طلبك قيد المراجعة، وبنتأكد من التحويل وبنجهزه للتوصيل.
          احتفظي برقم طلبك لتتبعه:
        </p>
        <div className="mt-5 bg-white border-2 border-dashed border-sky-300 rounded-3xl py-5 px-4">
          <div className="text-xs text-slate-400 font-bold">رقم الطلب</div>
          <div className="text-3xl font-black text-sky-600 tracking-wider" dir="ltr">{done.number}</div>
          <div className="text-sm text-slate-500 mt-1">الإجمالي: ₪{done.total} — {done.paymentMethod === 'bank' ? 'بنك فلسطين' : 'محفظة PalPay'}</div>
        </div>
        <div className="mt-4 bg-amber-50 border border-amber-100 rounded-3xl p-4 text-sm font-bold text-amber-700">
          {donePoints > 0
            ? `⭐ عندك ${donePoints} نقطة ولاء من طلباتك السابقة — كل نقطة = ₪${settings.pointsValue}`
            : `🌸 هاد أول طلب إلك معنا — بتوصلك ${settings.pointsPerOrder} نقطة بس يتم التوصيل`}
        </div>
        {done.profileDiscount > 0 && (
          <div className="mt-3 bg-emerald-50 border border-emerald-100 rounded-3xl p-4 text-sm font-bold text-emerald-700">
            🎁 تم استخدام خصم ملفك الشخصي (₪{done.profileDiscount} من التوصيل) على هاد الطلب
          </div>
        )}
        <div className="flex flex-wrap gap-2 justify-center mt-6">
          <Link href={`/track?num=${done.number}`} className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-6 py-3 rounded-full">تتبعي طلبك</Link>
          <a href={waLink(contact.whatsapp, `هلا 🌸 أنا ${done.name} — طلبي رقم ${done.number} — الإجمالي ₪${done.total}`)} target="_blank" rel="noreferrer" className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-full">💬 واتساب المتجر</a>
          <button onClick={shareOrder} className="border border-sky-200 text-sky-600 font-bold px-6 py-3 rounded-full">مشاركة الطلب ↗</button>
          <Link href="/shop" className="border border-sky-200 text-sky-600 font-bold px-6 py-3 rounded-full">كمّلي تسوّق</Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-16 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-2xl font-black text-slate-700">سلتك فاضية</h1>
        <Link href="/shop" className="inline-block mt-6 bg-sky-500 text-white font-bold px-8 py-3 rounded-full">تسوّقي الآن</Link>
      </div>
    );
  }

  const inputCls = 'w-full px-4 py-3 rounded-2xl border border-sky-200 bg-white outline-none focus:border-sky-400 text-sm';

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6">
      <h1 className="text-2xl font-black text-slate-700">كمّلي طلبك</h1>
      <form onSubmit={submit} className="mt-5 space-y-5">
        {/* معلوماتك */}
        <section className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
          <h2 className="font-black text-slate-700 mb-3">معلوماتك</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم الكامل *" className={inputCls} />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال * — مثال 0599123456" dir="ltr" className={inputCls + ' text-right'} />
          </div>
          {isReturning && (
            <div className="mt-3 bg-pink-50 border border-pink-100 rounded-2xl p-3 text-sm font-bold text-pink-700">
              {returnPoints > 0
                ? `أهلاً بعودتك! 🌸 أنت زبون سابق — عندك ${returnPoints} نقطة من طلباتك السابقة`
                : `أهلاً بعودتك! 🌸 أنت زبون سابق — لسا ما عندك نقاط، بتوصلك ${settings.pointsPerOrder} نقطة مع كل طلب مكتمل`}
            </div>
          )}
        </section>

        {/* عنوان التوصيل */}
        <section className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
          <h2 className="font-black text-slate-700 mb-3">عنوان التوصيل</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <select value={area} onChange={(e) => setArea(e.target.value)} className={inputCls}>
              <option value="">اختاري المنطقة *</option>
              {settings.deliveryAreas.map((a) => (
                <option key={a.id} value={a.id}>{a.name}{a.fee != null ? ` — توصيل ₪${a.fee}` : ''}</option>
              ))}
            </select>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="العنوان بالتفصيل * — الحي، الشارع، علامة قريبة" className={inputCls} />
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظات (اختياري)" rows={2} className={inputCls + ' mt-3'} />
        </section>

        {/* طريقة الدفع */}
        <section className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
          <h2 className="font-black text-slate-700 mb-3">طريقة الدفع *</h2>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setPaymentMethod('bank')} className={`py-4 rounded-2xl border-2 font-bold ${paymentMethod === 'bank' ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-sky-100 text-slate-600'}`}>
              🏦 بنك فلسطين
            </button>
            <button type="button" onClick={() => setPaymentMethod('palpay')} className={`py-4 rounded-2xl border-2 font-bold ${paymentMethod === 'palpay' ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-sky-100 text-slate-600'}`}>
              👛 محفظة PalPay
            </button>
          </div>
          {paymentMethod && (
            <div className="mt-3 bg-sky-50 rounded-2xl p-3 text-sm text-slate-600 leading-relaxed">
              {paymentMethod === 'bank'
                ? (settings.bankAccount ? `حوّلي على حساب بنك فلسطين: ${settings.bankAccount}` : 'رقم حساب بنك فلسطين يُعرض هنا بعد إضافته من لوحة الإدارة ← الإعدادات.')
                : (settings.palpayWallet ? `حوّلي على محفظة PalPay: ${settings.palpayWallet}` : 'رقم محفظة PalPay يُعرض هنا بعد إضافته من لوحة الإدارة ← الإعدادات.')}
            </div>
          )}

          {/* إثبات الدفع */}
          <div className="mt-4">
            <div className="font-bold text-slate-700 text-sm mb-2">📎 ارفعي إشعار التحويل {!useAlt && '*'}</div>
            <label className="inline-block bg-white border-2 border-dashed border-sky-300 text-sky-600 font-bold text-sm px-5 py-3 rounded-full cursor-pointer">
              {receiptName ? `✓ ${receiptName}` : 'ارفعي صورة الإيصال'}
              <input type="file" accept="image/*" className="hidden" onChange={onReceipt} />
            </label>
            {receipt && (
              <div className="mt-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={receipt} alt="إيصال التحويل" className="w-32 h-32 object-cover rounded-2xl border border-sky-100" />
              </div>
            )}
            <button type="button" onClick={() => setUseAlt(!useAlt)} className="block mt-3 text-sm font-bold text-sky-600 underline">
              واجهتي مشكلة برفع الإشعار؟
            </button>
            {useAlt && (
              <div className="mt-2 bg-amber-50 border border-amber-100 rounded-2xl p-3">
                <p className="text-sm text-slate-600 mb-2">ولا يهمك، اكتبيلنا باسم مين حوّلتي والمبلغ، وبنتأكد من التحويل بأنفسنا.</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input value={transferName} onChange={(e) => setTransferName(e.target.value)} placeholder="حوّلتيهم باسم مين؟ *" className={inputCls} />
                  <input value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} type="number" min="0" placeholder="المبلغ اللي حوّلتيه (₪) *" className={inputCls} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ملخص الطلب */}
        <section className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
          <h2 className="font-black text-slate-700 mb-3">ملخص الطلب</h2>
          {cart.map((i) => (
            <div key={i.productId + i.variant} className="flex justify-between text-sm py-1.5 border-b border-sky-50">
              <span className="text-slate-600">{i.name}{i.variant ? ` (${i.variant})` : ''} × {i.qty}</span>
              <span className="font-bold text-slate-700">₪{i.price * i.qty}</span>
            </div>
          ))}
          <div className="mt-3 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="عندك كود خصم؟" className={inputCls + ' grow'} />
            <button type="button" onClick={applyCode} className="px-5 rounded-2xl bg-sky-100 text-sky-700 font-bold text-sm">تطبيق</button>
          </div>
          {applied && <div className="text-sm text-emerald-600 font-bold mt-2">✓ تم تطبيق كود {applied.code} — خصم {applied.type === 'percent' ? `${applied.value}%` : `₪${applied.value}`}</div>}
          <div className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500"><span>المجموع الفرعي</span><span>₪{cartTotal}</span></div>
            <div className="flex justify-between text-slate-500"><span>رسوم التوصيل</span><span>{area ? (feeKnown ? (profileDiscount > 0 ? <><s className="text-slate-300">₪{deliveryFee}</s> ₪{deliveryShown}</> : `₪${deliveryFee}`) : 'تُحدد لاحقاً') : 'اختاري المنطقة'}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>الخصم</span><span>− ₪{discount}</span></div>}
            {profileDiscount > 0 && <div className="flex justify-between text-emerald-600 font-bold"><span>خصم ملف شخصي 🎁</span><span>− ₪{profileDiscount}</span></div>}
            {rewardAvailable && profileDiscount === 0 && <div className="text-xs text-amber-600 font-bold">🎁 خصم ملفك الشخصي (₪{rewardAmount} من التوصيل) محفوظ — بيتطبق على أول طلب فيه رسوم توصيل</div>}
            <div className="flex justify-between font-black text-lg text-slate-700 border-t border-sky-100 pt-2"><span>الإجمالي</span><span className="text-sky-600">₪{total}</span></div>
          </div>
          <button type="submit" disabled={busy} className="w-full mt-4 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-bold py-4 rounded-full text-lg">
            {busy ? 'جارِ تأكيد الطلب...' : 'تأكيد الطلب ✓'}
          </button>
          <p className="text-[11px] text-slate-400 text-center mt-2">بالضغط على «تأكيد الطلب» أنتِ توافقين على سياسة الخصوصية الخاصة بالمتجر.</p>
        </section>
      </form>
    </div>
  );
}
