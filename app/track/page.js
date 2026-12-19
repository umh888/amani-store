'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore, ORDER_STATUSES, orderDeliveryCharge, orderDisplayTotal, normalizePhone } from '../../lib/store';

const STATUS_FLOW = ['new', 'preparing', 'out_for_delivery', 'delivered'];

function TrackInner() {
  const { findOrder, orders, settings, findCustomerByPhone } = useStore();
  const params = useSearchParams();
  const [num, setNum] = useState(params.get('num') || '');
  const [order, setOrder] = useState(null);
  const [searched, setSearched] = useState(false);

  const search = (e) => {
    e && e.preventDefault();
    const o = findOrder(num);
    setOrder(o);
    setSearched(true);
  };

  const statusName = (id) => (ORDER_STATUSES.find((s) => s.id === id) || {}).name || id;
  const stepIdx = order ? STATUS_FLOW.indexOf(order.status) : -1;

  // نقاط الزبون حسب جوال الطلب — حتى بدون ملف شخصي
  const trackCust = order ? findCustomerByPhone(order.phone) : null;
  const trackPoints = trackCust ? (trackCust.points || 0) : 0;
  const trackOrdersCount = trackCust?.ordersCount
    ?? (order ? orders.filter((o) => normalizePhone(o.phone) === normalizePhone(order.phone)).length : 0);

  return (
    <div className="max-w-xl mx-auto px-4 pt-8">
      <div className="bg-white rounded-[2rem] border border-sky-100 p-6 shadow-sm text-center">
        <div className="text-4xl mb-2">📦</div>
        <h1 className="text-2xl font-black text-slate-700">تتبع الطلب</h1>
        <p className="text-sm text-slate-400 mt-1">اكتبي رقم طلبك (مثال AM-XXXXX) بدون تسجيل دخول</p>
        <form onSubmit={search} className="mt-5 flex gap-2">
          <input
            value={num}
            onChange={(e) => setNum(e.target.value.toUpperCase())}
            placeholder="AM-XXXXX"
            dir="ltr"
            className="grow px-4 py-3 rounded-full border border-sky-200 outline-none focus:border-sky-400 font-bold tracking-wider text-center"
          />
          <button type="submit" className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-6 rounded-full">ابحثي 🔍</button>
        </form>
      </div>

      {searched && !order && (
        <div className="mt-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-3xl p-4 text-center font-bold text-sm">
          ما لقينا طلب بهذا الرقم — تأكدي من الرقم وحاولي مرة ثانية.
        </div>
      )}

      {order && (
        <div className="mt-4 bg-white rounded-[2rem] border border-sky-100 p-6 shadow-sm fade-up">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-slate-400 font-bold">رقم الطلب</div>
              <div className="text-xl font-black text-sky-600" dir="ltr">{order.number}</div>
            </div>
            <span className={`font-bold text-sm px-3 py-1.5 rounded-full ${order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : order.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-sky-100 text-sky-700'}`}>
              {statusName(order.status)}
            </span>
          </div>

          {order.status !== 'cancelled' && (
            <div className="mt-5 flex items-center">
              {STATUS_FLOW.map((s, i) => (
                <div key={s} className="flex items-center grow last:grow-0">
                  <div className="flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${i <= stepIdx ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {i <= stepIdx ? '✓' : i + 1}
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 mt-1 whitespace-nowrap">{statusName(s)}</span>
                  </div>
                  {i < STATUS_FLOW.length - 1 && <div className={`h-1 grow mx-1 rounded ${i < stepIdx ? 'bg-sky-500' : 'bg-slate-100'}`} />}
                </div>
              ))}
            </div>
          )}
          {order.status === 'cancelled' && (
            <p className="mt-4 text-sm text-red-500 font-bold">هذا الطلب ملغي — تواصلي معنا على واتساب إذا كان فيه خطأ.</p>
          )}

          <div className="mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-sm font-bold text-amber-700 text-center">
            {trackPoints > 0
              ? `⭐ عندك ${trackPoints} نقطة ولاء من طلباتك السابقة — كل نقطة = ₪${settings.pointsValue} خصم`
              : `🌸 هاد ${trackOrdersCount <= 1 ? 'أول طلب إلك معنا' : 'طلب إلك معنا'} — بتوصلك ${settings.pointsPerOrder} نقطة بس يتم التوصيل`}
          </div>

          <div className="mt-5 border-t border-sky-50 pt-4 text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-400">الاسم</span><span className="font-bold text-slate-700">{order.name}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">المنطقة</span><span className="font-bold text-slate-700">{order.area}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">تاريخ الطلب</span><span className="font-bold text-slate-700">{new Date(order.createdAt).toLocaleDateString('ar')}</span></div>
            {(order.deliveryPhone || order.shippingCost != null) && (
              <div className="mt-2 bg-sky-50 rounded-2xl p-3 space-y-1">
                <div className="font-bold text-slate-700">🚚 بيانات التوصيل:</div>
                {order.deliveryPhone && <div className="flex justify-between"><span className="text-slate-400">رقم الدليفري</span><span className="font-bold text-slate-700" dir="ltr">{order.deliveryPhone}</span></div>}
                {order.shippingCost != null && <div className="flex justify-between"><span className="text-slate-400">تكلفة الشحن</span><span className="font-bold text-slate-700">₪{order.shippingCost}</span></div>}
              </div>
            )}
            <div className="mt-2 font-bold text-slate-700">المنتجات:</div>
            {order.items.map((i, idx) => (
              <div key={idx} className="flex justify-between text-slate-500"><span>{i.name}{i.variant ? ` (${i.variant})` : ''} × {i.qty}</span><span>₪{i.price * i.qty}</span></div>
            ))}
            <div className="flex justify-between text-slate-500"><span>المجموع الفرعي</span><span>₪{order.subtotal}</span></div>
            <div className="flex justify-between text-slate-500"><span>رسوم التوصيل</span><span>{orderDeliveryCharge(order) > 0 ? `₪${orderDeliveryCharge(order)}` : 'تُحدد لاحقاً'}</span></div>
            {order.discount ? <div className="flex justify-between text-emerald-600 font-bold"><span>الخصم</span><span>− ₪{order.discount}</span></div> : null}
            {order.profileDiscount ? <div className="flex justify-between text-emerald-600 font-bold"><span>خصم ملف شخصي 🎁</span><span>− ₪{order.profileDiscount}</span></div> : null}
            <div className="flex justify-between font-black text-slate-700 border-t border-sky-50 pt-2"><span>الإجمالي</span><span className="text-sky-600">₪{orderDisplayTotal(order)}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-slate-400">جارٍ تحميل صفحة التتبع…</div>}>
      <TrackInner />
    </Suspense>
  );
}
