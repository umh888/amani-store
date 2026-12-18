'use client';

import { useStore, storeContact, waLink } from '../../lib/store';

export default function PrivacyPage() {
  const { settings } = useStore();
  const contact = storeContact(settings);
  return (
    <div className="max-w-3xl mx-auto px-4 pt-8">
      <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm">
        <h1 className="text-2xl font-black text-slate-700">سياسة الخصوصية</h1>
        <p className="text-slate-500 leading-loose mt-4 whitespace-pre-line">{settings.privacyText}</p>
        <div className="mt-6 space-y-4 text-sm text-slate-500 leading-relaxed">
          <p><b className="text-slate-700">البيانات اللي بنجمعها:</b> اسمك، رقم جوالك، عنوان التوصيل، وتفاصيل طلبك — فقط لتجهيز الطلب وتوصيله.</p>
          <p><b className="text-slate-700">الدفع:</b> التحويل يتم عبر بنك فلسطين أو محفظة PalPay، وصورة إشعار التحويل تُستخدم فقط للتحقق من الدفع.</p>
          <p><b className="text-slate-700">التتبع:</b> صفحة تتبع الطلب تعرض الاسم الأول والمنطقة والمنتجات وحالة الطلب فقط — بدون رقم الجوال أو العنوان.</p>
          <p><b className="text-slate-700">الحساب والنقاط:</b> عند الدخول بحساب Google بناخد اسمك وإيميلك بس، وما بننشر إشي باسمك. النقاط تُستخدم للخصومات داخل المتجر فقط.</p>
          <p><b className="text-slate-700">حذف بياناتك:</b> تواصلي معنا على <a href={waLink(contact.whatsapp, 'هلا 🌸 بدي أطلب حذف حسابي وبياناتي من متجر الأماني كوزماتك')} target="_blank" rel="noreferrer" className="text-emerald-600 font-bold underline">واتساب ({contact.whatsapp})</a> لطلب حذف حسابك وبياناتك في أي وقت.</p>
        </div>
      </div>
    </div>
  );
}
