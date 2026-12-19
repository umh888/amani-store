'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useStore, ORDER_STATUSES, stockBadge, orderDeliveryCharge, orderDisplayTotal } from '../../lib/store';

const SECTIONS = [
  { id: 'dash', name: 'لوحة التحكم', icon: '📊' },
  { id: 'products', name: 'المنتجات', icon: '💄' },
  { id: 'categories', name: 'الأقسام', icon: '🗂️' },
  { id: 'orders', name: 'الطلبات', icon: '📦' },
  { id: 'discounts', name: 'أكواد الخصم', icon: '🎟️' },
  { id: 'secret', name: 'الغرفة السرية', icon: '🔒' },
  { id: 'mystery', name: 'البوكس الغامض', icon: '🎁' },
  { id: 'customers', name: 'الزبائن والنقاط', icon: '⭐' },
  { id: 'newsletter', name: 'القائمة البريدية', icon: '✉️' },
  { id: 'messages', name: 'الرسائل', icon: '💬' },
  { id: 'content', name: 'المحتوى والصفحات', icon: '📝' },
  { id: 'notify', name: 'الإشعارات والمساعدة', icon: '🔔' },
  { id: 'settings', name: 'الإعدادات', icon: '⚙️' }
];

const ACCENTS = [
  { id: 'sky', name: 'سماوي (الافتراضي)', main: '#0ea5e9', dark: '#0284c7' },
  { id: 'rose', name: 'وردي', main: '#f43f5e', dark: '#e11d48' },
  { id: 'violet', name: 'بنفسجي', main: '#8b5cf6', dark: '#7c3aed' },
  { id: 'emerald', name: 'أخضر', main: '#10b981', dark: '#059669' }
];

const inputCls = 'w-full px-3 py-2.5 rounded-xl border border-sky-200 bg-white outline-none focus:border-sky-400 text-sm';
const btnPrimary = 'bg-sky-500 hover:bg-sky-600 text-white font-bold px-5 py-2.5 rounded-full text-sm';
const btnGhost = 'border border-sky-200 text-sky-600 font-bold px-4 py-2 rounded-full text-sm';

export default function AdminPage() {
  const store = useStore();
  const { products, categories, settings, discountCodes, secretRoom, mysteryBox, orders, customers,
    subscribers, messages,
    setSettings, setDiscountCodes, setSecretRoom, setMysteryBox, setCustomers,
    saveProduct, deleteProduct, saveCategory, updateOrderStatus, showToast,
    deleteSubscriber, markMessageRead, deleteMessage } = store;
  const [section, setSection] = useState('dash');
  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const unreadCount = messages.filter((m) => !m.read).length;

  // تذكّر دخول الإدارة طوال الجلسة (نفس التبويب): يُطلب الـ PIN مرة
  // واحدة، ويُطلب من جديد عند إغلاق التبويب أو تسجيل الخروج.
  useEffect(() => {
    try { if (sessionStorage.getItem('amani_admin_auth_v1') === '1') setAuthed(true); } catch {}
  }, []);
  const grantAuth = () => {
    try { sessionStorage.setItem('amani_admin_auth_v1', '1'); } catch {}
    setAuthed(true);
  };
  const revokeAuth = () => {
    try { sessionStorage.removeItem('amani_admin_auth_v1'); } catch {}
    setAuthed(false);
  };

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto px-4 pt-16">
        <div className="bg-white rounded-[2rem] border border-sky-100 p-8 shadow-sm text-center">
          <div className="text-5xl mb-3">🔐</div>
          <h1 className="text-xl font-black text-slate-700">لوحة إدارة المتجر</h1>
          <p className="text-sm text-slate-400 mt-1">هذه الصفحة لصاحبة المتجر فقط</p>
          <form onSubmit={(e) => { e.preventDefault(); if (pin === (settings.adminPin || '1234')) grantAuth(); else setPinErr('الرمز غير صحيح'); }} className="mt-5">
            <input value={pin} onChange={(e) => setPin(e.target.value)} type="password" inputMode="numeric" placeholder="رمز الدخول" dir="ltr" className="w-full px-4 py-3 rounded-full border border-sky-200 outline-none text-center font-bold tracking-widest" />
            {pinErr && <p className="text-rose-500 text-sm font-bold mt-2">{pinErr}</p>}
            <button className="w-full mt-3 bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 rounded-full">دخول</button>
          </form>
        </div>
      </div>
    );
  }

  const sec = SECTIONS.find((s) => s.id === section);
  return (
    <div className="max-w-6xl mx-auto px-4 pt-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-black text-slate-700">لوحة الإدارة 🦋</h1>
        <div className="flex gap-2">
          <Link href="/" className={btnGhost}>عرض المتجر ↗</Link>
          <button onClick={revokeAuth} className={btnGhost}>خروج</button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 pb-2">
        {SECTIONS.map((s) => (
          <button key={s.id} onClick={() => setSection(s.id)} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold ${section === s.id ? 'bg-sky-500 text-white' : 'bg-white border border-sky-200 text-slate-600'}`}>
            {s.icon} {s.name}
            {s.id === 'messages' && unreadCount > 0 && <span className="inline-block mr-1 bg-rose-500 text-white text-[11px] font-black px-2 py-0.5 rounded-full">{unreadCount}</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {section === 'dash' && <Dashboard />}
        {section === 'products' && <ProductsSection />}
        {section === 'categories' && <CategoriesSection />}
        {section === 'orders' && <OrdersSection />}
        {section === 'discounts' && <DiscountsSection />}
        {section === 'secret' && <SecretSection />}
        {section === 'mystery' && <MysterySection />}
        {section === 'customers' && <CustomersSection />}
        {section === 'newsletter' && <NewsletterSection />}
        {section === 'messages' && <MessagesSection />}
        {section === 'content' && <ContentSection />}
        {section === 'notify' && <NotifySection />}
        {section === 'settings' && <SettingsSection />}
      </div>
    </div>
  );

  // ---------- 1. لوحة التحكم ----------
  function Dashboard() {
    const today = new Date().toDateString();
    const month = new Date().getMonth();
    const valid = orders.filter((o) => o.status !== 'cancelled');
    const todayOrders = valid.filter((o) => new Date(o.createdAt).toDateString() === today);
    const monthOrders = valid.filter((o) => new Date(o.createdAt).getMonth() === month);
    const revenue = (list) => list.reduce((s, o) => s + orderDisplayTotal(o), 0);
    const best = useMemo(() => {
      const map = {};
      valid.forEach((o) => o.items.forEach((i) => { map[i.name] = (map[i.name] || 0) + i.qty; }));
      return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
    }, [valid]);
    const mostLiked = [...products].sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 5);
    const lowStock = products.filter((p) => p.stock <= 2);

    const Card = ({ title, value, sub }) => (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <div className="text-sm text-slate-400 font-bold">{title}</div>
        <div className="text-3xl font-black text-sky-600 mt-1">{value}</div>
        {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      </div>
    );

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card title="مبيعات اليوم" value={`₪${revenue(todayOrders)}`} sub={`${todayOrders.length} طلب اليوم`} />
          <Card title="مبيعات الشهر" value={`₪${revenue(monthOrders)}`} sub={`${monthOrders.length} طلب هذا الشهر`} />
          <Card title="كل الطلبات" value={orders.length} sub={`${valid.length} غير ملغي`} />
          <Card title="المنتجات" value={products.length} sub={`${products.filter((p) => p.stock <= 0).length} نفذت الكمية`} />
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
            <h3 className="font-black text-slate-700 mb-3">🏆 الأكثر مبيعاً</h3>
            {best.length === 0 ? <p className="text-sm text-slate-400">لا توجد مبيعات بعد</p> : best.map(([n, q]) => (
              <div key={n} className="flex justify-between text-sm py-1.5 border-b border-sky-50"><span className="text-slate-600">{n}</span><span className="font-bold">× {q}</span></div>
            ))}
          </div>
          <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
            <h3 className="font-black text-slate-700 mb-3">♥ الأكثر إعجاباً</h3>
            {mostLiked.filter((p) => (p.likes || 0) > 0).length === 0 ? <p className="text-sm text-slate-400">لا توجد إعجابات بعد — الزبائن بيضغطوا القلب على المنتجات</p> : mostLiked.filter((p) => (p.likes || 0) > 0).map((p) => (
              <div key={p.id} className="flex justify-between text-sm py-1.5 border-b border-sky-50"><span className="text-slate-600">{p.name}</span><span className="font-bold text-rose-500">♥ {p.likes}</span></div>
            ))}
          </div>
          <div className="bg-white rounded-3xl border border-amber-100 p-5 shadow-sm">
            <h3 className="font-black text-slate-700 mb-3">⚠️ تنبيهات نقص المخزون</h3>
            {lowStock.length === 0 ? <p className="text-sm text-slate-400">كل المنتجات متوفرة</p> : lowStock.slice(0, 8).map((p) => (
              <div key={p.id} className="flex justify-between text-sm py-1.5 border-b border-amber-50">
                <span className="text-slate-600">{p.name}</span>
                <span className={`font-bold ${p.stock <= 0 ? 'text-red-500' : 'text-amber-600'}`}>{p.stock <= 0 ? 'نفذت' : `باقي ${p.stock}`}</span>
              </div>
            ))}
            {lowStock.length > 8 && <p className="text-xs text-slate-400 mt-2">+ {lowStock.length - 8} منتج آخر — شوفي قسم المنتجات</p>}
          </div>
        </div>
      </div>
    );
  }

  // ---------- 2. المنتجات ----------
  function ProductsSection() {
    const [q, setQ] = useState('');
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(null);

    const list = products.filter((p) => !q || p.name.includes(q) || (p.brand || '').includes(q));
    const startEdit = (p) => {
      setEditing(p ? p.id : 'new');
      setForm(p ? { ...p, variantsText: (p.variants || []).map((v) => v.options.join(',')).join(' | '), imagesText: (p.images || []).join('\n') }
        : { id: 'p_' + Date.now().toString(36), name: '', brand: '', category: categories[0]?.id || 'makeup', price: 0, oldPrice: '', stock: 0, description: '', image: '', imagesText: '', variantsText: '', isNew: false, featured: false, likes: 0 });
    };
    const save = () => {
      if (!form.name.trim() || !form.price) { showToast('اكتبي الاسم والسعر'); return; }
      const variants = form.variantsText.trim()
        ? [{ name: 'اللون', options: form.variantsText.split(',').map((s) => s.trim()).filter(Boolean) }]
        : [];
      const images = form.imagesText.split('\n').map((s) => s.trim()).filter(Boolean);
      saveProduct({ ...form, price: Number(form.price), oldPrice: form.oldPrice ? Number(form.oldPrice) : null, stock: Number(form.stock) || 0, variants, images, image: images[0] || form.image || '' });
      setEditing(null); setForm(null); showToast('تم حفظ المنتج ✓');
    };

    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <h2 className="font-black text-slate-700 text-lg">المنتجات ({products.length})</h2>
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحثي بالاسم أو الماركة..." className={inputCls + ' !w-56'} />
            <button onClick={() => startEdit(null)} className={btnPrimary}>+ منتج جديد</button>
          </div>
        </div>

        {editing && form && (
          <div className="mt-4 bg-sky-50 rounded-3xl p-4 grid sm:grid-cols-2 gap-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسم المنتج *" className={inputCls} />
            <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="الماركة" className={inputCls} />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} type="number" min="0" placeholder="السعر ₪ *" className={inputCls} />
              <input value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} type="number" min="0" placeholder="السعر القديم ₪" className={inputCls} />
              <input value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} type="number" min="0" placeholder="الكمية" className={inputCls} />
            </div>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="الوصف (مكونات، طريقة استخدام...)" rows={2} className={inputCls + ' sm:col-span-2'} />
            <textarea value={form.imagesText} onChange={(e) => setForm({ ...form, imagesText: e.target.value })} placeholder="روابط الصور — رابط في كل سطر (تُرفع الصور لـ Supabase Storage لاحقاً)" rows={2} className={inputCls + ' sm:col-span-2'} dir="ltr" />
            <input value={form.variantsText} onChange={(e) => setForm({ ...form, variantsText: e.target.value })} placeholder="متغيرات اللون — افصلي بفاصلة: د(001)، د(002)..." className={inputCls + ' sm:col-span-2'} />
            <label className="flex items-center gap-2 text-sm font-bold text-slate-600"><input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} /> شارة «جديد»</label>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-600"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> منتج مميز (الرئيسية)</label>
            <div className="sm:col-span-2 flex gap-2">
              <button onClick={save} className={btnPrimary}>حفظ المنتج</button>
              <button onClick={() => { setEditing(null); setForm(null); }} className={btnGhost}>إلغاء</button>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {list.map((p) => {
            const b = stockBadge(p.stock);
            return (
              <div key={p.id} className="border border-sky-100 rounded-2xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-700 leading-snug">{p.name}{p.isNew && <span className="text-[10px] bg-sky-100 text-sky-600 rounded-full px-2 py-0.5 mr-1">جديد</span>}</div>
                    <div className="text-xs text-slate-500 mt-1">{categories.find((c) => c.id === p.category)?.name || p.category} • <b>₪{p.price}</b>{p.oldPrice ? <span className="text-slate-400 line-through mr-1">₪{p.oldPrice}</span> : ''} • المخزون: {b ? <span className={`font-bold px-2 py-0.5 rounded-full ${b.cls}`}>{b.text}</span> : <b>{p.stock}</b>} • ♥ {p.likes || 0}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => startEdit(p)} className="bg-sky-500 text-white text-sm font-bold px-4 py-2 rounded-full">تعديل</button>
                    <button onClick={() => { if (confirm(`حذف «${p.name}»؟`)) { deleteProduct(p.id); showToast('تم الحذف'); } }} className="bg-rose-50 text-rose-500 text-sm font-bold px-4 py-2 rounded-full">حذف</button>
                  </div>
                </div>
              </div>
            );
          })}
          {list.length === 0 && <p className="text-center text-slate-400 py-6">لا توجد منتجات مطابقة</p>}
        </div>
      </div>
    );
  }

  // ---------- 3. الأقسام ----------
  function CategoriesSection() {
    const [newName, setNewName] = useState('');
    const [newEmoji, setNewEmoji] = useState('🦋');
    const move = (idx, dir) => {
      const next = [...categories];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return;
      [next[idx], next[j]] = [next[j], next[idx]];
      next.forEach((c, i) => saveCategory({ ...c, sort: i }));
      // حفظ الترتيب محلياً مباشرة
      store.setCategories(next);
    };
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg mb-1">الأقسام ({categories.length})</h2>
        <p className="text-xs text-slate-400 mb-4">رتّبي الأقسام بالأسهم، وأخفي القسم الفارغ بشارة «قريباً». الأقسام الفارغة تظهر في الرئيسية بشارة «قريباً».</p>
        <div className="space-y-2">
          {categories.map((c, i) => {
            const count = products.filter((p) => p.category === c.id).length;
            return (
              <div key={c.id} className="flex items-center gap-3 bg-sky-50/60 rounded-2xl px-4 py-3">
                <span className="text-2xl">{c.emoji}</span>
                <span className="font-bold text-slate-700 grow">{c.name} <span className="text-xs text-slate-400 font-normal">({count} منتج)</span></span>
                <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <input type="checkbox" checked={count === 0} disabled={count > 0} onChange={(e) => saveCategory({ ...c, soon: e.target.checked })} />
                  قريباً
                </label>
                <button onClick={() => move(i, -1)} disabled={i === 0} className="w-8 h-8 rounded-full bg-white border border-sky-200 font-bold disabled:opacity-30">↑</button>
                <button onClick={() => move(i, 1)} disabled={i === categories.length - 1} className="w-8 h-8 rounded-full bg-white border border-sky-200 font-bold disabled:opacity-30">↓</button>
              </div>
            );
          })}
        </div>
        <div className="flex gap-2 mt-4">
          <input value={newEmoji} onChange={(e) => setNewEmoji(e.target.value)} placeholder="🦋" className={inputCls + ' !w-16 text-center'} />
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم قسم جديد" className={inputCls + ' grow'} />
          <button onClick={() => { if (!newName.trim()) return; saveCategory({ id: 'cat_' + Date.now().toString(36), name: newName.trim(), emoji: newEmoji || '🦋', soon: false }); setNewName(''); showToast('تمت إضافة القسم ✓'); }} className={btnPrimary}>إضافة قسم</button>
        </div>
      </div>
    );
  }

  // ---------- 5. أكواد الخصم ----------
  function DiscountsSection() {
    const [code, setCode] = useState('');
    const [type, setType] = useState('percent');
    const [value, setValue] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">أكواد الخصم</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="الكود — مثال AMANI20" dir="ltr" className={inputCls + ' !w-44'} />
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls + ' !w-36'}>
            <option value="percent">نسبة %</option>
            <option value="fixed">مبلغ ثابت ₪</option>
          </select>
          <input value={value} onChange={(e) => setValue(e.target.value)} type="number" min="1" placeholder={type === 'percent' ? 'النسبة %' : 'المبلغ ₪'} className={inputCls + ' !w-32'} />
          <input value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} type="date" className={inputCls + ' !w-44'} />
          <button onClick={() => { if (!code.trim() || !value) { showToast('اكتبي الكود والقيمة'); return; } setDiscountCodes([...discountCodes, { id: 'dc_' + Date.now().toString(36), code: code.trim(), type, value: Number(value), expiresAt, usedCount: 0, active: true }]); setCode(''); setValue(''); setExpiresAt(''); showToast('تمت إضافة الكود ✓'); }} className={btnPrimary}>إضافة كود</button>
        </div>
        <div className="mt-4 space-y-2">
          {discountCodes.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 bg-sky-50/60 rounded-2xl px-4 py-3 text-sm">
              <span className="font-black text-sky-600" dir="ltr">{d.code}</span>
              <span className="text-slate-600">{d.type === 'percent' ? `خصم ${d.value}%` : `خصم ₪${d.value}`}</span>
              {d.expiresAt && <span className="text-slate-400">ينتهي {d.expiresAt}</span>}
              <span className="text-slate-400">استُخدم {d.usedCount || 0} مرة</span>
              <label className="mr-auto flex items-center gap-1 font-bold text-slate-600 text-xs"><input type="checkbox" checked={d.active} onChange={(e) => setDiscountCodes(discountCodes.map((x) => x.id === d.id ? { ...x, active: e.target.checked } : x))} /> مفعّل</label>
              <button onClick={() => setDiscountCodes(discountCodes.filter((x) => x.id !== d.id))} className="text-rose-500 font-bold">حذف</button>
            </div>
          ))}
          {discountCodes.length === 0 && <p className="text-slate-400 text-sm">لا توجد أكواد بعد</p>}
        </div>
      </div>
    );
  }

  // ---------- 6. الغرفة السرية ----------
  function SecretSection() {
    const [offer, setOffer] = useState('');
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">🔒 الغرفة السرية</h2>
        <p className="text-xs text-slate-400 mt-1">العروض المخفية تظهر فقط لمن يدخل الكود — انشري الكود في ستوري الإنستغرام.</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <div>
            <label className="text-sm font-bold text-slate-600">الكود الحالي</label>
            <input value={secretRoom.code} onChange={(e) => setSecretRoom({ ...secretRoom, code: e.target.value.toUpperCase() })} dir="ltr" className={inputCls + ' mt-1 text-center font-black tracking-widest'} />
          </div>
          <div>
            <label className="text-sm font-bold text-slate-600">عنوان الغرفة</label>
            <input value={secretRoom.title} onChange={(e) => setSecretRoom({ ...secretRoom, title: e.target.value })} className={inputCls + ' mt-1'} />
          </div>
          <textarea value={secretRoom.description} onChange={(e) => setSecretRoom({ ...secretRoom, description: e.target.value })} rows={2} placeholder="وصف الغرفة" className={inputCls + ' sm:col-span-2'} />
          <label className="flex items-center gap-2 text-sm font-bold text-slate-600"><input type="checkbox" checked={secretRoom.active} onChange={(e) => setSecretRoom({ ...secretRoom, active: e.target.checked })} /> الغرفة مفعّلة</label>
        </div>
        <h3 className="font-black text-slate-700 mt-5 mb-2">العروض المخفية</h3>
        <div className="space-y-2">
          {secretRoom.offers.map((o) => (
            <div key={o.id} className="flex items-center gap-3 bg-sky-50/60 rounded-2xl px-4 py-3 text-sm">
              <span className="grow text-slate-600">{o.text}</span>
              <label className="flex items-center gap-1 text-xs font-bold text-slate-500"><input type="checkbox" checked={o.active} onChange={(e) => setSecretRoom({ ...secretRoom, offers: secretRoom.offers.map((x) => x.id === o.id ? { ...x, active: e.target.checked } : x) })} /> ظاهر</label>
              <button onClick={() => setSecretRoom({ ...secretRoom, offers: secretRoom.offers.filter((x) => x.id !== o.id) })} className="text-rose-500 font-bold">حذف</button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <input value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="نص عرض جديد..." className={inputCls + ' grow'} />
          <button onClick={() => { if (!offer.trim()) return; setSecretRoom({ ...secretRoom, offers: [...secretRoom.offers, { id: 'sr_' + Date.now().toString(36), text: offer.trim(), active: true }] }); setOffer(''); showToast('تمت إضافة العرض ✓'); }} className={btnPrimary}>إضافة عرض</button>
        </div>
      </div>
    );
  }

  // ---------- 7. البوكس الغامض ----------
  function MysterySection() {
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">🎁 البوكس الغامض</h2>
        <p className="text-xs text-slate-400 mt-1">بوكس مفاجأة حسب ذوق الزبونة وميزانيتها — فعّليه عند الجاهزية.</p>
        <div className="grid gap-3 mt-4 max-w-xl">
          <label className="flex items-center gap-2 font-bold text-slate-700"><input type="checkbox" checked={mysteryBox.active} onChange={(e) => setMysteryBox({ ...mysteryBox, active: e.target.checked })} /> البوكس مفعّل (يظهر زر الطلب في الرئيسية)</label>
          <input value={mysteryBox.title} onChange={(e) => setMysteryBox({ ...mysteryBox, title: e.target.value })} placeholder="العنوان" className={inputCls} />
          <textarea value={mysteryBox.description} onChange={(e) => setMysteryBox({ ...mysteryBox, description: e.target.value })} rows={2} placeholder="الوصف" className={inputCls} />
          <input value={mysteryBox.budgets.join(', ')} onChange={(e) => setMysteryBox({ ...mysteryBox, budgets: e.target.value.split(',').map((s) => Number(s.trim())).filter(Boolean) })} placeholder="الميزانيات — مثال: 50, 100, 150, 200" dir="ltr" className={inputCls} />
          <button onClick={() => showToast('تم حفظ إعدادات البوكس ✓')} className={btnPrimary + ' w-fit'}>حفظ</button>
        </div>
      </div>
    );
  }

  // ---------- 8. الزبائن والنقاط ----------
  function CustomersSection() {
    const [delta, setDelta] = useState({});
    const adjust = (c, d) => {
      const next = Math.max(0, (c.points || 0) + d);
      setCustomers(customers.map((x) => x.id === c.id ? { ...x, points: next } : x));
      showToast(`نقاط ${c.name}: ${next}`);
    };
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">الزبائن ونقاط الولاء ⭐</h2>
        <p className="text-xs text-slate-400 mt-1">الزبائن يظهرون هنا تلقائياً من رقم الجوال — حتى بدون ملف شخصي. النقاط تُضاف تلقائياً ({settings.pointsPerOrder} نقطة) مع كل طلب مكتمل، ويمكنك إضافتها أو خصمها يدوياً هنا. كل نقطة = ₪{settings.pointsValue} خصم.</p>
        {customers.length === 0 && <p className="text-slate-400 text-sm mt-4">لا توجد زبائن بعد — تظهر الزبونة هنا بعد أول طلب برقم جوالها، حتى بدون ملف شخصي.</p>}
        <div className="mt-4 space-y-2">
          {customers.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 bg-sky-50/60 rounded-2xl px-4 py-3 text-sm">
              <span className="font-bold text-slate-700">{c.name}</span>
              <span className="text-slate-400" dir="ltr">{c.email}</span>
              {c.phone && <span className="text-slate-400" dir="ltr">{c.phone}</span>}
              <span className="text-slate-500">{c.ordersCount || 0} طلب</span>
              <span className="font-black text-amber-600">⭐ {c.points || 0} نقطة</span>
              {c.hasProfile && c.profileRewardUsed === false && <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">🎁 خصم ملف متاح</span>}
              {!c.hasProfile && <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">بدون ملف شخصي</span>}
              <span className="mr-auto flex items-center gap-1">
                <input value={delta[c.id] || ''} onChange={(e) => setDelta({ ...delta, [c.id]: e.target.value })} type="number" placeholder="±" className="w-16 px-2 py-1.5 rounded-xl border border-sky-200 text-center text-sm" />
                <button onClick={() => { const d = Number(delta[c.id] || 0); if (d) adjust(c, d); }} className={btnGhost}>تطبيق</button>
                <button onClick={() => adjust(c, 10)} className={btnGhost}>+10</button>
                <button onClick={() => adjust(c, -10)} className={btnGhost}>−10</button>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------- 9. القائمة البريدية ----------
  function NewsletterSection() {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [selected, setSelected] = useState([]);
    const [sending, setSending] = useState(false);
    const [sendNote, setSendNote] = useState('');
    const activeSubs = subscribers.filter((s) => s.active !== false);
    const newProducts = products.filter((p) => p.isNew);
    const toggleProduct = (id) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

    const copyAll = async () => {
      const text = activeSubs.map((s) => s.email).join(', ');
      if (!text) { showToast('لا يوجد مشتركون بعد'); return; }
      try {
        await navigator.clipboard.writeText(text);
        showToast(`تم نسخ ${activeSubs.length} إيميل ✓`);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); showToast(`تم نسخ ${activeSubs.length} إيميل ✓`); } catch { showToast('انسخي الإيميلات من القائمة'); }
        document.body.removeChild(ta);
      }
    };

    const send = async () => {
      const emails = activeSubs.map((s) => s.email);
      if (!subject.trim() || !body.trim()) { showToast('اكتبي الموضوع ونص الرسالة'); return; }
      if (emails.length === 0) { showToast('لا يوجد مشتركون بعد'); return; }
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const picked = selected.map((id) => products.find((p) => p.id === id)).filter(Boolean);
      const finalBody = body.trim() + (picked.length
        ? '\n\n🆕 منتجات جديدة:\n' + picked.map((p) => `• ${p.name} — ₪${p.price} — ${origin}/product/${p.id}`).join('\n')
        : '') + '\n\n— متجر الأماني كوزماتك 🦋';
      setSending(true);
      setSendNote('');
      try {
        const res = await fetch('/api/send-newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: subject.trim(), body: finalBody, emails })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          showToast(`تم إرسال النشرة إلى ${data.sent} مشترك ✓`);
          setSubject(''); setBody(''); setSelected([]);
        } else if (data.error === 'resend_not_configured') {
          setSendNote('⚠️ الإرسال بنقرة واحدة غير مفعّل بعد — أضيفي مفتاح RESEND_API_KEY في متغيرات البيئة (التفاصيل في README). حالياً: انسخي الإيميلات بالزر أعلاه وأرسلي النشرة يدوياً من بريدك.');
        } else {
          setSendNote('تعذّر الإرسال — جرّبي مجدداً، أو انسخي الإيميلات والنص وأرسليها يدوياً.');
        }
      } catch {
        setSendNote('تعذّر الوصول لمسار الإرسال — النشر الحالي ثابت ولا يشغّل مسارات API. انسخي الإيميلات بالزر أعلاه وأرسلي النشرة يدوياً من بريدك.');
      }
      setSending(false);
    };

    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">✉️ القائمة البريدية ({activeSubs.length})</h2>
        <p className="text-xs text-slate-400 mt-1">كل حساب يسجّل دخول في المتجر يُضاف إيميله هنا تلقائياً، إضافة لمن يشترك من صندوق الاشتراك في التذييل والرئيسية.</p>

        <div className="mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-sm text-amber-700 leading-relaxed">
          <b>الإرسال بنقرة واحدة:</b> يعمل بعد إضافة مفتاح Resend (<code dir="ltr">RESEND_API_KEY</code>) في متغيرات البيئة — وحتى ذلك الحين انسخي الإيميلات بالزر أدناه وأرسلي النشرة يدوياً من بريدك. (النشر الحالي ثابت ولا يشغّل مسار API — التفاصيل في README).
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={copyAll} className={btnPrimary}>📋 نسخ كل الإيميلات ({activeSubs.length})</button>
        </div>

        <h3 className="font-black text-slate-700 mt-6 mb-2">كتابة نشرة جديدة</h3>
        <div className="grid gap-3">
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع النشرة — مثال: وصلت تشكيلة جديدة 🌸" className={inputCls} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="نص الرسالة..." className={inputCls} />
          {newProducts.length > 0 && (
            <div>
              <p className="text-sm font-bold text-slate-600 mb-2">🆕 إدراج منتجات جديدة في النشرة (اختياري):</p>
              <div className="flex flex-wrap gap-2">
                {newProducts.map((p) => (
                  <button key={p.id} onClick={() => toggleProduct(p.id)} className={`px-3 py-1.5 rounded-full text-xs font-bold border ${selected.includes(p.id) ? 'bg-sky-500 text-white border-sky-500' : 'bg-white border-sky-200 text-slate-600'}`}>
                    {p.name} — ₪{p.price}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <button onClick={send} disabled={sending} className={btnPrimary}>{sending ? 'جارِ الإرسال...' : `إرسال النشرة إلى ${activeSubs.length} مشترك`}</button>
            {sendNote && <p className="text-sm text-amber-700 bg-amber-50 rounded-2xl p-3 mt-3 leading-relaxed">{sendNote}</p>}
          </div>
        </div>

        <h3 className="font-black text-slate-700 mt-6 mb-2">المشتركون</h3>
        {activeSubs.length === 0 && <p className="text-slate-400 text-sm">لا يوجد مشتركون بعد — تظهر هنا الإيميلات من صندوق الاشتراك ومن دخول الحسابات.</p>}
        <div className="space-y-2">
          {activeSubs.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 bg-sky-50/60 rounded-2xl px-4 py-3 text-sm">
              <span className="font-bold text-slate-700">{s.name || '—'}</span>
              <span className="text-slate-500" dir="ltr">{s.email}</span>
              <span className="text-xs text-slate-400">المصدر: {s.source === 'account' ? 'دخول حساب' : s.source === 'footer' ? 'صندوق الاشتراك' : s.source} • {new Date(s.subscribedAt).toLocaleDateString('ar')}</span>
              <button onClick={() => { if (confirm(`حذف ${s.email} من القائمة؟`)) { deleteSubscriber(s.id); showToast('تم الحذف'); } }} className="text-rose-500 font-bold mr-auto">حذف</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------- 10. الرسائل ----------
  function MessagesSection() {
    const [openId, setOpenId] = useState(null);
    const sorted = [...messages].sort((a, b) => (Number(a.read) - Number(b.read)) || (new Date(b.createdAt) - new Date(a.createdAt)));
    const waNumber = (phone) => {
      const d = String(phone || '').replace(/[^0-9]/g, '');
      if (d.startsWith('0')) return '970' + d.slice(1);
      return d;
    };
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">💬 صندوق الرسائل ({messages.length}) {unreadCount > 0 && <span className="text-sm bg-rose-500 text-white px-2.5 py-0.5 rounded-full">{unreadCount} غير مقروءة</span>}</h2>
        <p className="text-xs text-slate-400 mt-1">رسائل الزبائن من نموذج «تواصلي معنا» — غير المقروءة أولاً. ردي عبر واتساب أو إيميل.</p>
        {sorted.length === 0 && <p className="text-center text-slate-400 py-8">لا توجد رسائل بعد</p>}
        <div className="mt-4 space-y-2">
          {sorted.map((m) => (
            <div key={m.id} className={`border rounded-3xl overflow-hidden ${m.read ? 'border-sky-100' : 'border-sky-300 bg-sky-50/50'}`}>
              <button
                onClick={() => { setOpenId(openId === m.id ? null : m.id); if (!m.read) markMessageRead(m.id); }}
                className="w-full flex flex-wrap items-center gap-3 px-4 py-3 text-right hover:bg-sky-50/50"
              >
                {!m.read && <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />}
                <span className="font-bold text-slate-700">{m.name}</span>
                <span className="text-sm text-slate-400" dir="ltr">{m.phone}</span>
                <span className="text-sm text-slate-500 truncate max-w-[220px]">{m.message}</span>
                <span className="text-xs text-slate-400 mr-auto">{new Date(m.createdAt).toLocaleString('ar')}</span>
              </button>
              {openId === m.id && (
                <div className="border-t border-sky-100 p-4 bg-white text-sm">
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">{m.message}</p>
                  <p className="text-slate-400 mt-2">من: {m.name} • جوال: <span dir="ltr">{m.phone}</span>{m.email ? <> • إيميل: <span dir="ltr">{m.email}</span></> : ''}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <a
                      href={`https://wa.me/${waNumber(m.phone)}?text=${encodeURIComponent(`هلا ${m.name} 🌸 بخصوص رسالتك في متجر الأماني كوزماتك: `)}`}
                      target="_blank" rel="noreferrer"
                      className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-full text-sm"
                    >💬 رد عبر واتساب</a>
                    {m.email && (
                      <a
                        href={`mailto:${m.email}?subject=${encodeURIComponent('رد من متجر الأماني كوزماتك')}&body=${encodeURIComponent(`هلا ${m.name} 🌸\n\nبخصوص رسالتك: "${m.message}"\n\n`) }`}
                        className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-4 py-2 rounded-full text-sm"
                      >✉️ رد عبر الإيميل</a>
                    )}
                    <button onClick={() => { if (confirm('حذف هذه الرسالة؟')) { deleteMessage(m.id); setOpenId(null); showToast('تم الحذف'); } }} className="bg-rose-50 text-rose-500 font-bold px-4 py-2 rounded-full text-sm">حذف الرسالة</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------- 9. المحتوى والصفحات ----------
  function ContentSection() {
    const [local, setLocal] = useState(settings);
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">المحتوى والصفحات 📝</h2>
        <div className="grid gap-3 mt-4">
          <div><label className="text-sm font-bold text-slate-600">عنوان الـ Hero (الرئيسية)</label>
            <input value={local.heroTitle} onChange={(e) => setLocal({ ...local, heroTitle: e.target.value })} className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">نص الـ Hero</label>
            <input value={local.heroSubtitle} onChange={(e) => setLocal({ ...local, heroSubtitle: e.target.value })} className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">نص «عن المتجر»</label>
            <textarea value={local.aboutText} onChange={(e) => setLocal({ ...local, aboutText: e.target.value })} rows={3} className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">سياسة الخصوصية</label>
            <textarea value={local.privacyText} onChange={(e) => setLocal({ ...local, privacyText: e.target.value })} rows={3} className={inputCls + ' mt-1'} /></div>
          <button onClick={() => { setSettings(local); showToast('تم حفظ المحتوى ✓'); }} className={btnPrimary + ' w-fit'}>حفظ المحتوى</button>
        </div>
      </div>
    );
  }

  // ---------- 10. الإشعارات والمساعدة ----------
  function NotifySection() {
    const [ann, setAnn] = useState(settings.announcement || '');
    const pending = orders.filter((o) => o.status === 'new');
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm space-y-5">
        <div>
          <h2 className="font-black text-slate-700 text-lg">🔔 الإشعارات والمساعدة</h2>
          <p className="text-xs text-slate-400 mt-1">طلبات جديدة بانتظار التحقق من الدفع: <b className="text-sky-600">{pending.length}</b> — راجعيها من قسم الطلبات.</p>
        </div>
        <div>
          <h3 className="font-black text-slate-700">📣 شريط إعلان أعلى المتجر</h3>
          <p className="text-xs text-slate-400">يظهر فوق الهيدر في كل الصفحات — مثال: «خصم 10% هذا الأسبوع بكود AMANI10».</p>
          <div className="flex gap-2 mt-2">
            <input value={ann} onChange={(e) => setAnn(e.target.value)} placeholder="نص الإعلان (اتركيه فارغاً لإخفائه)" className={inputCls + ' grow'} />
            <button onClick={() => { setSettings({ ...settings, announcement: ann.trim() }); showToast('تم حفظ الإعلان ✓'); }} className={btnPrimary}>نشر</button>
          </div>
        </div>
        <div>
          <h3 className="font-black text-slate-700">💬 مساعدة المتجر</h3>
          <p className="text-sm text-slate-500 leading-relaxed">المساعدة الحالية تجيب بإجابات جاهزة عن: طريقة الطلب، الدفع، التوصيل، تتبع الطلب، النقاط، وأسماء المنتجات. لربطها بذكاء اصطناعي (Gemini) أضيفي مفتاح API في ملف <code dir="ltr">.env.local</code> باسم <code dir="ltr">GEMINI_API_KEY</code> ثم فعّلي الربط من الكود في <code dir="ltr">components/Assistant.js</code> — المفتاح لا يُحفظ أبداً داخل لوحة الإدارة.</p>
        </div>
        <div>
          <h3 className="font-black text-slate-700">📲 إشعارات Push</h3>
          <p className="text-sm text-slate-500 leading-relaxed">غير مفعّلة بعد في هذه النسخة — تحتاج خدمة إشعارات (مثل OneSignal أو Firebase Cloud Messaging) وتُربط عند النشر. حتى ذلك الحين، الزبونة تتابع طلبها من صفحة التتبع برقم الطلب.</p>
        </div>
      </div>
    );
  }

  // ---------- 11. الإعدادات ----------
  function SettingsSection() {
    const [local, setLocal] = useState(settings);
    const setAreaFee = (id, fee) => setLocal({ ...local, deliveryAreas: local.deliveryAreas.map((a) => a.id === id ? { ...a, fee: fee === '' ? null : Number(fee) } : a) });
    return (
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
        <h2 className="font-black text-slate-700 text-lg">⚙️ الإعدادات</h2>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <div><label className="text-sm font-bold text-slate-600">اسم المتجر</label>
            <input value={local.storeName} onChange={(e) => setLocal({ ...local, storeName: e.target.value })} className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">الشعار (slogan)</label>
            <input value={local.slogan} onChange={(e) => setLocal({ ...local, slogan: e.target.value })} className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">واتساب</label>
            <input value={local.whatsapp} onChange={(e) => setLocal({ ...local, whatsapp: e.target.value })} placeholder="0599123456" dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">إنستغرام</label>
            <input value={local.instagram} onChange={(e) => setLocal({ ...local, instagram: e.target.value })} placeholder="amani_cosmetics" dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">هاتف</label>
            <input value={local.phone} onChange={(e) => setLocal({ ...local, phone: e.target.value })} dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">رمز دخول لوحة الإدارة</label>
            <input value={local.adminPin || '1234'} onChange={(e) => setLocal({ ...local, adminPin: e.target.value })} type="password" dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">حساب بنك فلسطين (يُعرض للزبونة بعد اختيار الدفع)</label>
            <input value={local.bankAccount} onChange={(e) => setLocal({ ...local, bankAccount: e.target.value })} dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">محفظة PalPay (تُعرض للزبونة بعد اختيار الدفع)</label>
            <input value={local.palpayWallet} onChange={(e) => setLocal({ ...local, palpayWallet: e.target.value })} dir="ltr" className={inputCls + ' mt-1 text-right'} /></div>
          <div><label className="text-sm font-bold text-slate-600">نقاط كل طلب مكتمل</label>
            <input value={local.pointsPerOrder} onChange={(e) => setLocal({ ...local, pointsPerOrder: Number(e.target.value) || 0 })} type="number" min="0" className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">قيمة النقطة بالشيكل</label>
            <input value={local.pointsValue} onChange={(e) => setLocal({ ...local, pointsValue: Number(e.target.value) || 0 })} type="number" min="0" className={inputCls + ' mt-1'} /></div>
          <div><label className="text-sm font-bold text-slate-600">خصم إنشاء الملف الشخصي من التوصيل (₪ — لمرة واحدة)</label>
            <input value={local.profileReward ?? 1} onChange={(e) => setLocal({ ...local, profileReward: Number(e.target.value) || 0 })} type="number" min="0" className={inputCls + ' mt-1'} /></div>
        </div>

        <h3 className="font-black text-slate-700 mt-6 mb-2">🚚 مناطق التوصيل وأسعارها</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {local.deliveryAreas.map((a) => (
            <div key={a.id} className="flex items-center gap-2 bg-sky-50/60 rounded-2xl px-4 py-3">
              <span className="font-bold text-slate-700 grow">{a.name}</span>
              <span className="text-sm text-slate-400">₪</span>
              <input value={a.fee ?? ''} onChange={(e) => setAreaFee(a.id, e.target.value)} type="number" min="0" placeholder="TODO — السعر" className="w-24 px-2 py-1.5 rounded-xl border border-sky-200 text-center text-sm" />
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-1">المناطق بدون سعر تظهر للزبونة «رسوم التوصيل تُحدد لاحقاً» ولا تُضاف للإجمالي.</p>

        <h3 className="font-black text-slate-700 mt-6 mb-2">🎨 اللون الرئيسي للمتجر</h3>
        <div className="flex flex-wrap gap-2">
          {ACCENTS.map((a) => (
            <button key={a.id} onClick={() => setLocal({ ...local, accent: a.id })} className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 text-sm font-bold ${local.accent === a.id || (!local.accent && a.id === 'sky') ? 'border-slate-700 bg-white' : 'border-sky-100 bg-white text-slate-500'}`}>
              <span className="w-4 h-4 rounded-full" style={{ background: a.main }} /> {a.name}
            </button>
          ))}
        </div>

        <h3 className="font-black text-slate-700 mt-6 mb-2">🗄️ قاعدة البيانات (Supabase)</h3>
        <div className="bg-sky-50 rounded-2xl p-4 text-sm text-slate-600 leading-relaxed">
          {store.supaMode
            ? '✓ متصل بـ Supabase — المنتجات والطلبات تُقرأ وتُكتب في قاعدة البيانات.'
            : 'الوضع الحالي: بيانات محلية تجريبية. للربط بـ Supabase: أنشئي مشروعاً في supabase.com، نفّذي ملف supabase/schema.sql في SQL Editor، ثم أضيفي NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في ملف .env.local (أو في إعدادات الاستضافة عند النشر) — التفاصيل في README.'}
        </div>

        <button onClick={() => { setSettings(local); showToast('تم حفظ الإعدادات ✓'); }} className={btnPrimary + ' mt-5'}>حفظ كل الإعدادات</button>
      </div>
    );
  }
}

// ---------- 4. الطلبات ----------
function OrdersSection() {
  // يعيش على مستوى الملف (وليس داخل AdminPage) حتى تبقى هويته
  // ثابتة بين عمليات إعادة الرسم — وإلا كان React يفكّ تركيب القسم
  // كاملاً عند كل تحديث للمتجر فتنهار البطاقة المفتوحة ويقفز التمرير للأعلى.
  const { orders, updateOrderStatus, showToast } = useStore();
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [smsNote, setSmsNote] = useState({});
  // خانة «أرسل SMS للمشتري» لكل طلب — غير مفعّلة افتراضياً،
  // والرسالة تُرسل فقط إذا فعّلها الأدمن بنفسه لذلك الطلب.
  const [sendSms, setSendSms] = useState({});
  // بيانات الدليفري لكل طلب — تُعبأ عند خروج الطلب، وتُحفظ عليه.
  // رقم الدليفري اختياري، وتكلفة الشحن تُعبأ مسبقاً من رسوم التوصيل
  // المسجلة على الطلب إن وُجدت، ويمكن تعديلها أو تركها فارغة.
  const [deliveryInfo, setDeliveryInfo] = useState({});
  // زر «📩 أبلغ المشتري»: طلب قيد الإبلاغ الآن + طلبات تم إبلاغ
  // مشتريها بنجاح (لمنع إرسال الرسالة مرتين لنفس الطلب بالخطأ).
  const [notifying, setNotifying] = useState({});
  const [notified, setNotified] = useState({});
  // مرجع لقسم «بيانات الدليفري» في تفاصيل الطلب المفتوح — بعد قبول
  // الدفع نمرّر العرض إليه تلقائياً ليكون الإجراء التالي أمام الأدمن.
  const deliveryRef = useRef(null);
  const seedDeliveryInfo = (o) => {
    setDeliveryInfo((p) => (p[o.id] ? p : {
      ...p,
      [o.id]: {
        phone: o.deliveryPhone || '',
        cost: o.shippingCost != null ? String(o.shippingCost) : (o.deliveryFee ? String(o.deliveryFee) : ''),
      },
    }));
  };
  const list = orders.filter((o) => filter === 'all' || o.status === filter);
  const open = orders.find((o) => o.id === openId);
  // تغيير الحالة + إرسال SMS (اختياري) عند «في الطريق إليك».
  // «في الطريق إليك» خطوة اختيارية: يمكن الانتقال من «تجهيز» إلى
  // «تم التوصيل» مباشرة دون المرور بها، فلا يوجد تسلسل إجباري.
  // الإرسال لا يوقف تحديث الحالة أبداً: إن فشل أو كان Twilio غير مضبوط،
  // يبقى الطلب بالحالة الجديدة وتظهر ملاحظة واضحة فقط.
  const changeStatus = async (o, status) => {
    // عند «في الطريق إليك»: احفظ بيانات الدليفري على الطلب أولاً
    // (حتى لو لم تُفعّل خانة الـ SMS — الحفظ مستقل عن الإرسال).
    let extra;
    if (status === 'out_for_delivery') {
      const info = deliveryInfo[o.id] || {};
      const phone = String(info.phone || '').trim();
      const costNum = info.cost === '' || info.cost == null ? null : Number(info.cost);
      extra = {
        deliveryPhone: phone,
        shippingCost: Number.isFinite(costNum) && costNum > 0 ? costNum : null,
      };
    }
    updateOrderStatus(o.id, status, extra);
    if (status !== 'out_for_delivery' || !sendSms[o.id]) return;
    setSmsNote((p) => ({ ...p, [o.id]: 'جارٍ إرسال رسالة SMS للزبونة…' }));
    try {
      const itemsSummary = (o.items || []).map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} × ${i.qty}`).join('، ');
      const res = await fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: o.phone, orderNumber: o.number, items: itemsSummary,
          shippingCost: extra?.shippingCost, deliveryPhone: extra?.deliveryPhone,
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setSmsNote((p) => ({ ...p, [o.id]: '✓ تم إرسال رسالة SMS للزبونة بأن الطلب في الطريق إليك' }));
        setSendSms((p) => ({ ...p, [o.id]: false }));
        showToast('تم إرسال SMS للزبونة ✓');
      } else if (data.error === 'sms_not_configured') {
        setSmsNote((p) => ({ ...p, [o.id]: '⚠️ لم تُرسل الرسالة — Twilio غير مضبوط بعد (أضيفي مفاتيح Twilio في إعدادات الاستضافة لتفعيل الإرسال). تم تحديث حالة الطلب فقط.' }));
      } else {
        setSmsNote((p) => ({ ...p, [o.id]: '⚠️ تعذّر إرسال الرسالة — تم تحديث حالة الطلب فقط.' }));
      }
    } catch {
      setSmsNote((p) => ({ ...p, [o.id]: '⚠️ تعذّر إرسال الرسالة — تم تحديث حالة الطلب فقط.' }));
    }
  };
  // زر «📩 أبلغ المشتري» — الإبلاغ أولاً، ثم النقل تلقائياً:
  // يحفظ بيانات الدليفري، يرسل الـ SMS، وإن نجح فقط يغيّر الحالة
  // إلى «في الطريق إليك». إن فشل الإرسال (Twilio غير مضبوط، أو خطأ
  // شبكة، أو خطأ من الـ API) لا تتغير الحالة إطلاقاً، وتظهر ملاحظة
  // واضحة بالسبب حتى يعرف الأدمن أن المشتري لم يُبلَّغ ويمكنه إعادة
  // المحاولة. (عكس مسار القائمة المنسدلة، حيث تغيير الحالة لا يتوقف
  // أبداً على الـ SMS.)
  const notifyBuyer = async (o) => {
    if (notifying[o.id] || notified[o.id] || o.smsSent) return;
    const info = deliveryInfo[o.id] || {};
    const phone = String(info.phone || '').trim();
    const costNum = info.cost === '' || info.cost == null ? null : Number(info.cost);
    const extra = {
      deliveryPhone: phone,
      shippingCost: Number.isFinite(costNum) && costNum > 0 ? costNum : null,
    };
    // 1) احفظ بيانات الدليفري على الطلب أولاً (دون تغيير الحالة).
    updateOrderStatus(o.id, o.status, extra);
    setNotifying((p) => ({ ...p, [o.id]: true }));
    setSmsNote((p) => ({ ...p, [o.id]: 'جارٍ إرسال رسالة SMS للمشتري…' }));
    try {
      const itemsSummary = (o.items || []).map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} × ${i.qty}`).join('، ');
      const res = await fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: o.phone, orderNumber: o.number, items: itemsSummary,
          shippingCost: extra.shippingCost, deliveryPhone: extra.deliveryPhone,
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        // 2) نجح الإرسال → انقل الطلب إلى «في الطريق إليك» تلقائياً،
        // وعلّمه كمُبلَّغ حتى لا يُرسل له مرتين بالخطأ.
        updateOrderStatus(o.id, 'out_for_delivery', { ...extra, smsSent: true });
        setNotified((p) => ({ ...p, [o.id]: true }));
        setSmsNote((p) => ({ ...p, [o.id]: '✓ تم إبلاغ المشتري — الطلب الآن في الطريق إليك' }));
        showToast('تم إبلاغ المشتري ✓ — الطلب في الطريق إليك');
      } else if (data.error === 'sms_not_configured') {
        setSmsNote((p) => ({ ...p, [o.id]: '⚠️ لم تُرسل الرسالة — Twilio غير مضبوط بعد (أضيفي مفاتيح Twilio في إعدادات الاستضافة لتفعيل الإرسال). بقيت حالة الطلب «قيد التجهيز» — أبلغي المشتري بعد ضبط Twilio.' }));
      } else {
        setSmsNote((p) => ({ ...p, [o.id]: '⚠️ تعذّر إرسال الرسالة — بقيت حالة الطلب «قيد التجهيز». جرّبي مجدداً.' }));
      }
    } catch {
      setSmsNote((p) => ({ ...p, [o.id]: '⚠️ تعذّر إرسال الرسالة — تحققي من الاتصال وجرّبي مجدداً. بقيت حالة الطلب «قيد التجهيز».' }));
    } finally {
      setNotifying((p) => ({ ...p, [o.id]: false }));
    }
  };
  return (
    <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-sm">
      <h2 className="font-black text-slate-700 text-lg">الطلبات ({orders.length})</h2>
      <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
        <button onClick={() => setFilter('all')} className={`px-4 py-1.5 rounded-full text-sm font-bold whitespace-nowrap ${filter === 'all' ? 'bg-sky-500 text-white' : 'bg-sky-50 text-slate-600'}`}>الكل</button>
        {ORDER_STATUSES.map((s) => (
          <button key={s.id} onClick={() => setFilter(s.id)} className={`px-4 py-1.5 rounded-full text-sm font-bold whitespace-nowrap ${filter === s.id ? 'bg-sky-500 text-white' : 'bg-sky-50 text-slate-600'}`}>{s.name} ({orders.filter((o) => o.status === s.id).length})</button>
        ))}
      </div>

      {list.length === 0 && <p className="text-center text-slate-400 py-8">لا توجد طلبات هنا بعد</p>}
      <div className="mt-3 space-y-2">
        {list.map((o) => (
          <div key={o.id} className="border border-sky-100 rounded-3xl overflow-hidden">
            <button onClick={() => { const opening = openId !== o.id; if (opening) seedDeliveryInfo(o); setOpenId(opening ? o.id : null); }} className="w-full flex flex-wrap items-center gap-3 px-4 py-3 text-right hover:bg-sky-50/50">
              <span className="font-black text-sky-600" dir="ltr">{o.number}</span>
              <span className="font-bold text-slate-700">{o.name}</span>
              <span className="text-sm text-slate-400">{o.area} • {o.items.length} منتج</span>
              <span className="font-black text-slate-700 mr-auto">₪{orderDisplayTotal(o)}</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-100 text-sky-700">{(ORDER_STATUSES.find((s) => s.id === o.status) || {}).name}</span>
            </button>
            {openId === o.id && (
              <div className="border-t border-sky-100 p-4 bg-sky-50/40 text-sm">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <b className="text-slate-700">بيانات الزبونة:</b>
                    <p className="text-slate-500 mt-1 leading-relaxed">{o.name}<br />جوال: <span dir="ltr">{o.phone}</span><br />{o.area} — {o.address}{o.notes ? <><br />ملاحظات: {o.notes}</> : ''}{o.deliveryPhone ? <><br />رقم الدليفري: <span dir="ltr">{o.deliveryPhone}</span></> : ''}</p>
                    <p className="text-slate-500 mt-2">تاريخ الطلب: {new Date(o.createdAt).toLocaleString('ar')}</p>
                  </div>
                  <div>
                    <b className="text-slate-700">المنتجات:</b>
                    {o.items.map((i, idx) => <p key={idx} className="text-slate-500 py-0.5">{i.name}{i.variant ? ` (${i.variant})` : ''} × {i.qty} — ₪{i.price * i.qty}</p>)}
                    <p className="font-bold text-slate-700 mt-1">المجموع الفرعي ₪{o.subtotal} • التوصيل ₪{Math.max(0, orderDeliveryCharge(o) - (o.profileDiscount || 0))}{o.profileDiscount ? ` (خصم ملف شخصي −₪${o.profileDiscount})` : ''}{o.discount ? ` • خصم ₪${o.discount}` : ''} • <span className="text-sky-600">الإجمالي ₪{orderDisplayTotal(o)}</span></p>
                  </div>
                </div>
                {/* التحقق من الدفع */}
                <div className="mt-4 bg-white rounded-2xl border border-sky-100 p-4">
                  <b className="text-slate-700">التحقق من الدفع — {o.paymentMethod === 'bank' ? 'بنك فلسطين' : 'محفظة PalPay'}</b>
                  {o.receipt ? (
                    <div className="mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={o.receipt} alt="إيصال التحويل" className="w-40 h-40 object-cover rounded-2xl border border-sky-100" />
                    </div>
                  ) : (
                    <p className="text-slate-500 mt-2">بدون صورة إيصال — بيانات التحويل البديلة:</p>
                  )}
                  {(o.transferName || o.transferAmount != null) && (
                    <p className="text-slate-600 mt-1">حوّلت باسم: <b>{o.transferName || '—'}</b> • المبلغ: <b>₪{o.transferAmount ?? '—'}</b> {o.transferAmount === o.total ? <span className="text-emerald-600 font-bold">✓ يطابق الإجمالي</span> : <span className="text-amber-600 font-bold">⚠️ لا يطابق الإجمالي (₪{o.total})</span>}</p>
                  )}
                  <div className="flex flex-wrap gap-2 mt-3">
                    {o.status === 'new' ? (
                      <button onClick={() => { updateOrderStatus(o.id, 'preparing'); showToast('تم قبول الدفع — الطلب قيد التجهيز ✓'); setTimeout(() => deliveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200); }} className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-full text-sm">✓ قبول الدفع وتجهيز الطلب</button>
                    ) : (o.status === 'preparing' || o.status === 'out_for_delivery' || o.status === 'delivered') ? (
                      <span className="bg-emerald-100 text-emerald-700 font-bold px-4 py-2 rounded-full text-sm inline-flex items-center">✓ مقبول — جاري التجهيز</span>
                    ) : null}
                    {o.status === 'preparing' && (
                      <button onClick={() => { changeStatus(o, 'out_for_delivery'); showToast('الطلب في الطريق إليك 🚚'); }} className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-4 py-2 rounded-full text-sm">🚚 في الطريق إليك</button>
                    )}
                    <button onClick={() => { if (confirm('رفض الطلب وإلغاؤه؟')) { updateOrderStatus(o.id, 'cancelled'); showToast('تم إلغاء الطلب'); } }} className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-4 py-2 rounded-full text-sm">✕ رفض / إلغاء الطلب</button>
                  </div>
                </div>
                {/* بيانات الدليفري — تُملأ عند خروج الطلب مع الدليفري */}
                <div ref={deliveryRef} className="mt-3 bg-white rounded-2xl border border-sky-100 p-4">
                  <b className="text-slate-700">بيانات الدليفري</b>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
                      رقم الدليفري
                      <input type="tel" dir="ltr" value={(deliveryInfo[o.id] || {}).phone ?? ''} onChange={(e) => setDeliveryInfo((p) => ({ ...p, [o.id]: { ...(p[o.id] || { phone: '', cost: '' }), phone: e.target.value } }))} placeholder="059XXXXXXX" className={inputCls + ' !w-44'} />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-bold text-slate-500">
                      تكلفة الشحن (₪)
                      <input type="number" min="0" dir="ltr" value={(deliveryInfo[o.id] || {}).cost ?? ''} onChange={(e) => setDeliveryInfo((p) => ({ ...p, [o.id]: { ...(p[o.id] || { phone: '', cost: '' }), cost: e.target.value } }))} placeholder="مثال: 10" className={inputCls + ' !w-32'} />
                    </label>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">تُحفظ هاتان القيمتان على الطلب عند اختيار «في الطريق إليك»، وتُضافان لرسالة الـ SMS إن وُجدتا. إن تركتهما فارغتين تُرسل الرسالة بدونهما.</p>
                  {o.status === 'preparing' && (
                    <button
                      onClick={() => notifyBuyer(o)}
                      disabled={!!notifying[o.id] || !!notified[o.id] || !!o.smsSent}
                      className="mt-3 w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 text-white font-black px-4 py-3 rounded-full text-base"
                    >
                      {notifying[o.id] ? 'جارٍ الإبلاغ…' : (notified[o.id] || o.smsSent) ? '✓ تم الإبلاغ' : '📩 أبلغ المشتري'}
                    </button>
                  )}
                  {o.status === 'preparing' && !(notified[o.id] || o.smsSent) && (
                    <p className="text-xs text-slate-400 mt-2">اضغطي الزر فيُرسل للزبونة رسالة SMS بأن طلبها في الطريق إليك (بمحتوى الطلب وتكلفة الشحن ورقم الدليفري إن كتبتِهما)، ثم تتحول حالة الطلب تلقائياً إلى «في الطريق إليك». إن فشل الإرسال لا تتغير الحالة، وتظهر هنا ملاحظة بالسبب.</p>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-700 text-sm">تغيير الحالة:</span>
                  <select value={o.status} onChange={(e) => { changeStatus(o, e.target.value); showToast('تم تحديث حالة الطلب — تتبع الزبونة تحدّث ✓'); }} className={inputCls + ' !w-48'}>
                    {ORDER_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <label className="flex items-center gap-1.5 text-sm font-bold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={!!sendSms[o.id]} onChange={(e) => setSendSms((p) => ({ ...p, [o.id]: e.target.checked }))} className="w-4 h-4 accent-sky-500" />
                    📩 أرسل SMS للمشتري
                  </label>
                  <span className="text-xs text-slate-400">تغيير الحالة يحدّث صفحة تتبع الزبونة فوراً. «في الطريق إليك» خطوة اختيارية — يمكنك الانتقال من «تجهيز» إلى «تم التوصيل» مباشرة. الرسالة تُرسل فقط عند تفعيل «أرسل SMS للمشتري» قبل اختيار «في الطريق إليك». رقم الدليفري وتكلفة الشحن اختياريان ويُضافان للرسالة إن كتبتهما.</span>
                </div>
                {smsNote[o.id] && <p className="mt-2 text-sm font-bold text-slate-600">{smsNote[o.id]}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
