'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { PRODUCTS, CATEGORIES, SETTINGS_SEED, DISCOUNT_CODES_SEED, SECRET_ROOM_SEED, MYSTERY_BOX_SEED, DEFAULT_WHATSAPP, DEFAULT_INSTAGRAM } from './seed';
import { supabase, isSupabaseConfigured } from './supabase';

// توحيد رقم الجوال للمقارنة: 0599123456 و +970599123456 و 00970599123456 كلها نفس الرقم
export function normalizePhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('970') || d.startsWith('972')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return d;
}

// قنوات التواصل من الإعدادات، مع القيم الافتراضية إن كانت فارغة
export function storeContact(settings) {
  return {
    whatsapp: (settings?.whatsapp || '').trim() || DEFAULT_WHATSAPP,
    instagram: (settings?.instagram || '').trim() || DEFAULT_INSTAGRAM,
    phone: (settings?.phone || '').trim()
  };
}

// رابط واتساب برقم دولي + رسالة جاهزة
export function waLink(number, text = '') {
  const d = String(number || '').replace(/\D/g, '');
  const intl = d.startsWith('970') || d.startsWith('972') ? d : d.startsWith('0') ? '970' + d.slice(1) : d;
  return 'https://wa.me/' + intl + (text ? '?text=' + encodeURIComponent(text) : '');
}

// رسوم التوصيل الفعلية على الطلب: تكلفة الشحن التي حددها الأدمن عند
// خروج الطلب، وإلا رسوم المنطقة المسجلة على الطلب وقت الدفع
export function orderDeliveryCharge(o) {
  if (!o) return 0;
  if (o.shippingCost != null && o.shippingCost !== '') return Number(o.shippingCost) || 0;
  return Number(o.deliveryFee) || 0;
}

// الإجمالي المعروض: المجموع الفرعي − الخصم + رسوم التوصيل الفعلية
// (بعد خصم مكافأة الملف الشخصي من التوصيل إن طُبّقت على الطلب)
export function orderDisplayTotal(o) {
  if (!o) return 0;
  const delivery = Math.max(0, orderDeliveryCharge(o) - (Number(o.profileDiscount) || 0));
  return (Number(o.subtotal) || 0) - (Number(o.discount) || 0) + delivery;
}

const LS_KEY = 'amani_store_v1';
const LS_USER = 'amani_user_v1';

const StoreContext = createContext(null);

export function useStore() {
  return useContext(StoreContext);
}

// رقم طلب مثل AM-7K2P9
function genOrderNumber() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return 'AM-' + s;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(PRODUCTS);
  const [categories, setCategories] = useState(CATEGORIES);
  const [settings, setSettings] = useState(SETTINGS_SEED);
  const [discountCodes, setDiscountCodes] = useState(DISCOUNT_CODES_SEED);
  const [secretRoom, setSecretRoom] = useState(SECRET_ROOM_SEED);
  const [mysteryBox, setMysteryBox] = useState(MYSTERY_BOX_SEED);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [user, setUser] = useState(null);
  const [subscribers, setSubscribers] = useState([]);
  const [messages, setMessages] = useState([]);
  const subscribersRef = useRef([]);
  useEffect(() => { subscribersRef.current = subscribers; }, [subscribers]);
  const ordersRef = useRef([]);
  useEffect(() => { ordersRef.current = orders; }, [orders]);
  const customersRef = useRef([]);
  useEffect(() => { customersRef.current = customers; }, [customers]);
  const userRef = useRef(null);
  useEffect(() => { userRef.current = user; }, [user]);
  const [toast, setToast] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [supaMode, setSupaMode] = useState(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  // تحميل البيانات المحلية عند أول تشغيل
  useEffect(() => {
    const local = loadLocal();
    if (local) {
      if (Array.isArray(local.products) && local.products.length) setProducts(local.products);
      if (Array.isArray(local.categories) && local.categories.length) setCategories(local.categories);
      if (local.settings) setSettings({ ...SETTINGS_SEED, ...local.settings });
      if (Array.isArray(local.discountCodes)) setDiscountCodes(local.discountCodes);
      if (local.secretRoom) setSecretRoom(local.secretRoom);
      if (local.mysteryBox) setMysteryBox(local.mysteryBox);
      if (Array.isArray(local.orders)) setOrders(local.orders);
      if (Array.isArray(local.customers)) setCustomers(local.customers);
      if (Array.isArray(local.subscribers)) setSubscribers(local.subscribers);
      if (Array.isArray(local.messages)) setMessages(local.messages);
    }
    try {
      const c = JSON.parse(localStorage.getItem('amani_cart_v1') || '[]');
      if (Array.isArray(c)) setCart(c);
      const f = JSON.parse(localStorage.getItem('amani_favs_v1') || '[]');
      if (Array.isArray(f)) setFavorites(f);
      const u = JSON.parse(localStorage.getItem(LS_USER) || 'null');
      if (u) setUser(u);
    } catch {}
    setLoaded(true);
  }, []);

  // جلب من Supabase عند توفر الإعدادات (ويبقى الـ seed احتياطاً)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    (async () => {
      try {
        const { data: prods } = await supabase.from('products').select('*').order('created_at', { ascending: false });
        if (prods && prods.length) {
          setProducts(prods.map((p) => ({
            id: p.id, name: p.name, brand: p.brand || '', category: p.category_id || p.category || 'makeup',
            price: p.price, oldPrice: p.old_price || null, stock: p.stock ?? 0,
            description: p.description || '', image: p.image_url || '', images: p.images || [],
            variants: p.variants || [], isNew: !!p.is_new, featured: !!p.featured, likes: p.likes || 0
          })));
        }
        const { data: cats } = await supabase.from('categories').select('*').order('sort_order');
        if (cats && cats.length) {
          setCategories(cats.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji || '🦋', soon: !!c.is_soon })));
        }
        const { data: st } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
        if (st) setSettings((prev) => ({ ...prev, ...st.data }));
        const { data: ords } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(200);        if (ords && ords.length) {
          setOrders(ords.map((o) => ({
            id: o.id, number: o.number, items: (o.order_items || []).map((i) => ({ productId: i.product_id, name: i.product_name, price: i.price, qty: i.qty, variant: i.variant || '' })),
            subtotal: o.subtotal, deliveryFee: o.delivery_fee || 0, discount: o.discount || 0, total: o.total,
            profileDiscount: o.profile_discount || 0, email: o.customer_email || '',
            deliveryPhone: o.delivery_phone || '', shippingCost: o.shipping_cost ?? null,
            name: o.customer_name, phone: o.customer_phone, area: o.area, address: o.address, notes: o.notes || '',
            paymentMethod: o.payment_method, receipt: o.receipt_url || '', transferName: o.transfer_name || '', transferAmount: o.transfer_amount || '',
            status: o.status, createdAt: o.created_at
          })));
        }
        const { data: subs } = await supabase.from('subscribers').select('*').order('created_at', { ascending: false });
        if (subs) setSubscribers(subs.map((s) => ({ id: s.id, email: s.email, name: s.name || '', source: s.source || 'footer', subscribedAt: s.created_at, active: s.active !== false })));
        const { data: msgs } = await supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(200);
        if (msgs) setMessages(msgs.map((m) => ({ id: m.id, name: m.name, phone: m.phone, email: m.email || '', message: m.message, read: !!m.read, createdAt: m.created_at })));
        setSupaMode(true);
      } catch (e) {
        // يبقى الوضع المحلي
      }
    })();
  }, []);

  // حفظ محلي تلقائي
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ products, categories, settings, discountCodes, secretRoom, mysteryBox, orders, customers, subscribers, messages }));
    } catch {}
  }, [loaded, products, categories, settings, discountCodes, secretRoom, mysteryBox, orders, customers, subscribers, messages]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem('amani_cart_v1', JSON.stringify(cart)); } catch {}
  }, [loaded, cart]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem('amani_favs_v1', JSON.stringify(favorites)); } catch {}
  }, [loaded, favorites]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(LS_USER, JSON.stringify(user)); } catch {}
  }, [loaded, user]);

  // ---- السلة ----
  const addToCart = useCallback((product, variantLabel = '', qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.variant === variantLabel);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(next[idx].qty + qty, product.stock || 99) };
        return next;
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, image: product.image || '', variant: variantLabel, qty }];
    });
    showToast('انضافت لسلتك ✓');
  }, [showToast]);

  const updateQty = useCallback((productId, variant, qty) => {
    setCart((prev) => qty <= 0
      ? prev.filter((i) => !(i.productId === productId && i.variant === variant))
      : prev.map((i) => (i.productId === productId && i.variant === variant ? { ...i, qty } : i)));
  }, []);

  const removeFromCart = useCallback((productId, variant) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variant === variant)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);

  // ---- المفضلة ----
  const toggleFav = useCallback((productId) => {
    setFavorites((prev) => {
      const has = prev.includes(productId);
      if (!has) setProducts((ps) => ps.map((p) => (p.id === productId ? { ...p, likes: (p.likes || 0) + 1 } : p)));
      return has ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  }, []);

  // ---- أكواد الخصم ----
  const validateDiscount = useCallback((code) => {
    const c = discountCodes.find((d) => d.code.trim().toLowerCase() === String(code || '').trim().toLowerCase() && d.active);
    if (!c) return null;
    if (c.expiresAt && new Date(c.expiresAt) < new Date()) return null;
    return c;
  }, [discountCodes]);

  // ---- الطلبات ----
  const placeOrder = useCallback(async (orderData) => {
    const number = genOrderNumber();
    const order = {
      id: 'o_' + Date.now().toString(36),
      number,
      status: 'new',
      createdAt: new Date().toISOString(),
      email: user?.email || '',
      ...orderData
    };
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    // خصم المخزون
    setProducts((prev) => prev.map((p) => {
      const item = orderData.items.find((i) => i.productId === p.id);
      return item ? { ...p, stock: Math.max(0, (p.stock || 0) - item.qty) } : p;
    }));
    // سجل الزبونة (حسب رقم الجوال — حتى للضيف) ونقاط الطلبات المكتملة
    // تُنشأ/تُحدَّث عبر reconcilePoints أدناه عند تغيّر الطلبات، فأي طلب
    // برقم جوال يعني زبون سابق، والنقاط تُمنح عند التوصيل فقط.
    // Supabase عند التفعيل
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.from('orders').insert({
          number, status: 'new', subtotal: orderData.subtotal, delivery_fee: orderData.deliveryFee || 0,
          discount: orderData.discount || 0, total: orderData.total, customer_name: orderData.name,
          customer_phone: orderData.phone, customer_email: user?.email || '',
          profile_discount: orderData.profileDiscount || 0,
          area: orderData.area, address: orderData.address,
          notes: orderData.notes || '', payment_method: orderData.paymentMethod,
          receipt_url: orderData.receipt || '', transfer_name: orderData.transferName || '',
          transfer_amount: orderData.transferAmount || null
        }).select('id').single();
        if (data) {
          await supabase.from('order_items').insert(orderData.items.map((i) => ({
            order_id: data.id, product_id: i.productId, product_name: i.name, price: i.price, qty: i.qty, variant: i.variant || ''
          })));
        }
      } catch {}
    }
    return order;
  }, [user]);

  // extra اختياري: حقول إضافية تُحفظ على الطلب (مثلاً deliveryPhone و shippingCost
  // عند خروج الطلب مع الدليفري) — تُحفظ محلياً وفي Supabase عند التفعيل.
  const updateOrderStatus = useCallback((orderId, status, extra) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status, ...(extra || {}) } : o)));
    if (isSupabaseConfigured && supabase) {
      const patch = { status };
      if (extra) {
        if (extra.deliveryPhone !== undefined) patch.delivery_phone = extra.deliveryPhone;
        if (extra.shippingCost !== undefined) patch.shipping_cost = extra.shippingCost;
      }
      supabase.from('orders').update(patch).eq('id', orderId).then(() => {});
    }
  }, []);

  const findOrder = useCallback((number) => {
    return orders.find((o) => o.number.trim().toUpperCase() === String(number || '').trim().toUpperCase()) || null;
  }, [orders]);

  // ---- القائمة البريدية ----
  // إضافة مشترك (بدون تكرار لنفس الإيميل) — ترجع 'ok' أو 'exists' أو 'invalid'
  const subscribeNewsletter = useCallback((email, name = '', source = 'footer') => {
    const clean = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return 'invalid';
    if (subscribersRef.current.some((s) => s.email === clean)) return 'exists';
    const sub = {
      id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      email: clean, name: (name || '').trim(), source,
      subscribedAt: new Date().toISOString(), active: true
    };
    setSubscribers((prev) => [...prev, sub]);
    if (isSupabaseConfigured && supabase) {
      supabase.from('subscribers').upsert({ email: clean, name: sub.name, source, active: true }, { onConflict: 'email' }).then(() => {});
    }
    return 'ok';
  }, []);

  const deleteSubscriber = useCallback((id) => {
    setSubscribers((prev) => prev.filter((s) => s.id !== id));
    if (isSupabaseConfigured && supabase) supabase.from('subscribers').delete().eq('id', id).then(() => {});
  }, []);

  // ---- صندوق الرسائل ----
  const sendMessage = useCallback(async (data) => {
    const msg = {
      id: 'msg_' + Date.now().toString(36),
      name: String(data.name || '').trim(), phone: String(data.phone || '').trim(),
      email: String(data.email || '').trim(), message: String(data.message || '').trim(),
      read: false, createdAt: new Date().toISOString()
    };
    setMessages((prev) => [msg, ...prev]);
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('messages').insert({ name: msg.name, phone: msg.phone, email: msg.email, message: msg.message }); } catch {}
    }
    return msg;
  }, []);

  const markMessageRead = useCallback((id) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
    if (isSupabaseConfigured && supabase) supabase.from('messages').update({ read: true }).eq('id', id).then(() => {});
  }, []);

  const deleteMessage = useCallback((id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (isSupabaseConfigured && supabase) supabase.from('messages').delete().eq('id', id).then(() => {});
  }, []);

  // ---- الحساب (Google عبر Supabase، أو حساب تجريبي محلي) ----
  const signInWithGoogle = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: typeof window !== 'undefined' ? window.location.origin + '/account' : undefined } });
      return;
    }
    return 'demo';
  }, []);

  // إنشاء ملف شخصي لأول مرة يمنح مكافأة لمرة واحدة: خصم من التوصيل
  // (قيمتها settings.profileReward، افتراضياً ₪1). إن كان للإيميل ملف
  // سابق نحافظ على حالة مكافأته (متاحة/مستخدمة) ولا نمنحها مرتين.
  const signInDemo = useCallback((name, email, phone = '') => {
    const em = String(email || '').trim().toLowerCase();
    const ph = String(phone || '').trim();
    const pn = normalizePhone(ph);
    const prevProfile = customersRef.current.find((c) => (c.email || '').toLowerCase() === em && c.hasProfile);
    const rewardUsed = prevProfile ? !!prevProfile.profileRewardUsed : false;
    const u = { name, email: em, points: 0, pointsOrderIds: [], phone: ph, demo: true, hasProfile: true, profileRewardUsed: rewardUsed };
    setUser(u);
    // اشتراك تلقائي في القائمة البريدية عند الدخول (بدون تكرار)
    subscribeNewsletter(em, name, 'account');
    // ربط الملف بسجل الزبونة (حسب الجوال أولاً، ثم الإيميل) وتثبيت حالة المكافأة
    if (pn || em) {
      setCustomers((prev) => {
        const idx = pn ? prev.findIndex((c) => normalizePhone(c.phone) === pn) : -1;
        const ei = idx < 0 && em ? prev.findIndex((c) => (c.email || '').toLowerCase() === em) : -1;
        const i = idx >= 0 ? idx : ei;
        if (i < 0) return prev;
        const next = [...prev];
        next[i] = { ...next[i], name: name || next[i].name, email: em || next[i].email, phone: ph || next[i].phone, hasProfile: true, profileRewardUsed: rewardUsed };
        return next;
      });
    }
    return u;
  }, [subscribeNewsletter]);

  // استهلاك مكافأة الملف الشخصي بعد تطبيقها على طلب (توصيله > 0):
  // تُعلَّم مستخدمة على الحساب وعلى كل سجل زبونة يملكه (جوال أو إيميل).
  const markProfileRewardUsed = useCallback(() => {
    const u = userRef.current;
    if (!u) return;
    setUser((cur) => (cur ? { ...cur, profileRewardUsed: true } : cur));
    const pn = normalizePhone(u.phone);
    const em = String(u.email || '').toLowerCase();
    setCustomers((prev) => {
      let changed = false;
      const next = prev.map((c) => {
        const ownPhone = pn && normalizePhone(c.phone) === pn;
        const ownEmail = em && (c.email || '').toLowerCase() === em;
        if ((ownPhone || ownEmail) && !c.profileRewardUsed) { changed = true; return { ...c, profileRewardUsed: true }; }
        return c;
      });
      return changed ? next : prev;
    });
  }, []);

  // سجل الزبونة حسب رقم جوالها (موحّد) — للتنبيه بالنقاط في الدفع والتتبع
  const findCustomerByPhone = useCallback((phone) => {
    const pn = normalizePhone(phone);
    if (!pn) return null;
    return customers.find((c) => normalizePhone(c.phone) === pn) || null;
  }, [customers]);

  // ربط الطلبات بسجلات الزبائن حسب رقم الجوال — حتى بدون ملف شخصي:
  // أي طلب برقم جوال يعني زبون سابق. عند التحميل أو تغيّر أي طلب نجمّع
  // الطلبات حسب الجوال الموحّد، ننشئ سجل الزبونة إن لم يوجد (ونحدّث عدد
  // طلباته)، ونمنح 10 نقاط عن كل طلب «تم التوصيل» لم تُمنح نقاطه من قبل
  // (pointsOrderIds يمنع التكرار حتى لو أعيد تشغيل الدالة أو حُدّثت
  // الصفحة). وإن كان صاحب الجوال مسجّل دخول، نزامن نقاط حسابه مع سجله.
  const reconcilePoints = useCallback((userObj) => {
    const pts = settings.pointsPerOrder || 10;
    const all = ordersRef.current;
    if (!all.length) return;
    const u = userObj || userRef.current;
    const groups = new Map();
    for (const o of all) {
      const pn = normalizePhone(o.phone);
      if (!pn) continue;
      if (!groups.has(pn)) groups.set(pn, []);
      groups.get(pn).push(o);
    }
    if (!groups.size) return;
    setCustomers((prev) => {
      let next = prev;
      let changed = false;
      const ensure = () => { if (!changed) { next = [...prev]; changed = true; } };
      groups.forEach((linked, pn) => {
        const newest = linked[0];
        const orderEmail = (linked.find((o) => o.email) || {}).email || '';
        // هل الجوال يخص المسجّل دخول؟ (نفس جواله، أو طلب باسمه إيميله)
        const owner = !!u && (normalizePhone(u.phone) === pn || (orderEmail && String(u.email || '').toLowerCase() === String(orderEmail).toLowerCase()));
        let idx = next.findIndex((c) => normalizePhone(c.phone) === pn);
        if (idx < 0 && owner && u.email) {
          idx = next.findIndex((c) => (c.email || '').toLowerCase() === String(u.email).toLowerCase());
        }
        const existing = idx >= 0 ? next[idx] : null;
        const awarded = new Set(existing?.pointsOrderIds || []);
        const toAward = linked.filter((o) => o.status === 'delivered' && !awarded.has(o.id));
        const rec = {
          ...(existing || { id: 'c_' + Date.now().toString(36), name: newest.name, email: '', phone: newest.phone, points: 0, pointsOrderIds: [] }),
          name: newest.name,
          phone: newest.phone,
          email: owner && u.email ? u.email : (orderEmail || existing?.email || ''),
          hasProfile: existing?.hasProfile || (owner && !!u.hasProfile) || false,
          // حالة المكافأة: المسجّل دخول مصدر الحقيقة عن نفسه، وإلا نحافظ على المسجّل
          profileRewardUsed: owner ? !!u.profileRewardUsed : !!existing?.profileRewardUsed,
          points: (existing?.points || 0) + toAward.length * pts,
          ordersCount: linked.length,
          pointsOrderIds: [...(existing?.pointsOrderIds || []), ...toAward.map((o) => o.id)]
        };
        const same = !!existing
          && existing.ordersCount === rec.ordersCount
          && existing.points === rec.points
          && (existing.pointsOrderIds || []).length === rec.pointsOrderIds.length
          && existing.name === rec.name
          && (existing.email || '') === rec.email
          && existing.phone === rec.phone
          && !!existing.hasProfile === !!rec.hasProfile
          && !!existing.profileRewardUsed === !!rec.profileRewardUsed;
        if (same) return;
        ensure();
        if (idx >= 0) next[idx] = rec; else next.push(rec);
      });
      return changed ? next : prev;
    });
    // مزامنة نقاط الحساب المسجّل مع سجل زبونته
    if (u && (u.phone || u.email)) {
      const pn = normalizePhone(u.phone);
      setUser((cur) => {
        if (!cur || cur.email !== u.email) return cur;
        const rec = customersRef.current.find((c) => pn && normalizePhone(c.phone) === pn)
          || customersRef.current.find((c) => (c.email || '').toLowerCase() === String(u.email).toLowerCase());
        if (!rec) return cur;
        const awarded = new Set(cur.pointsOrderIds || []);
        const linked = all.filter((o) => normalizePhone(o.phone) === pn);
        const toAward = linked.filter((o) => o.status === 'delivered' && !awarded.has(o.id));
        if (!toAward.length) {
          if ((cur.points || 0) === (rec.points || 0)) return cur;
          return { ...cur, points: rec.points || 0, pointsOrderIds: [...(rec.pointsOrderIds || [])] };
        }
        return { ...cur, points: (cur.points || 0) + toAward.length * pts, pointsOrderIds: [...(cur.pointsOrderIds || []), ...toAward.map((o) => o.id)] };
      });
    }
  }, [settings.pointsPerOrder]);

  // عند التحميل أو تغيّر أي طلب أو الحساب: اربط الطلبات بالزبائن وامنح النقاط
  useEffect(() => {
    if (!loaded) return;
    reconcilePoints(user);
  }, [loaded, user, orders, reconcilePoints]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) { try { await supabase.auth.signOut(); } catch {} }
    setUser(null);
  }, []);

  // استقبال جلسة Supabase Auth بعد العودة من Google
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const applySession = (sessionUser) => {
      if (!sessionUser) return;
      const em = sessionUser.email;
      // إن كان الحساب مفتوحاً أصلاً نحافظ على حالته (نقاطه ومكافأته)
      if (userRef.current?.email === em && userRef.current.profileRewardUsed !== undefined) return;
      const prevProfile = customersRef.current.find((c) => (c.email || '').toLowerCase() === String(em).toLowerCase() && c.hasProfile);
      const u = { name: sessionUser.user_metadata?.full_name || em, email: em, points: 0, pointsOrderIds: [], hasProfile: true, profileRewardUsed: prevProfile ? !!prevProfile.profileRewardUsed : false };
      setUser(u);
      // اشتراك تلقائي في القائمة البريدية عند الدخول (بدون تكرار)
      subscribeNewsletter(em, u.name, 'account');
    };
    supabase.auth.getSession().then(({ data }) => {
      applySession(data?.session?.user);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      applySession(session?.user);
    });
    return () => sub?.subscription?.unsubscribe();
  }, [subscribeNewsletter]);

  // ---- إدارة المتجر (لوحة الإدارة) ----
  const saveProduct = useCallback((product) => {
    setProducts((prev) => {
      const ex = prev.find((p) => p.id === product.id);
      return ex ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev];
    });
    if (isSupabaseConfigured && supabase) {
      supabase.from('products').upsert({
        id: product.id, name: product.name, brand: product.brand || '', category_id: product.category,
        price: product.price, old_price: product.oldPrice || null, stock: product.stock ?? 0,
        description: product.description || '', image_url: product.image || '', images: product.images || [],
        variants: product.variants || [], is_new: !!product.isNew, featured: !!product.featured, likes: product.likes || 0
      }).then(() => {});
    }
  }, []);

  const deleteProduct = useCallback((id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (isSupabaseConfigured && supabase) supabase.from('products').delete().eq('id', id).then(() => {});
  }, []);

  const saveCategory = useCallback((cat) => {
    setCategories((prev) => {
      const ex = prev.find((c) => c.id === cat.id);
      return ex ? prev.map((c) => (c.id === cat.id ? cat : c)) : [...prev, cat];
    });
    if (isSupabaseConfigured && supabase) {
      supabase.from('categories').upsert({ id: cat.id, name: cat.name, emoji: cat.emoji || '🦋', is_soon: !!cat.soon }).then(() => {});
    }
  }, []);

  const saveSettings = useCallback((next) => {
    setSettings(next);
    if (isSupabaseConfigured && supabase) {
      supabase.from('settings').upsert({ id: 1, data: next }).then(() => {});
    }
  }, []);

  const value = {
    products, categories, settings, discountCodes, secretRoom, mysteryBox,
    orders, customers, cart, favorites, user, toast, loaded, supaMode,
    subscribers, messages,
    showToast,
    setProducts, setCategories, setSettings: saveSettings, setDiscountCodes, setSecretRoom, setMysteryBox, setCustomers,
    addToCart, updateQty, removeFromCart, clearCart, cartCount, cartTotal,
    toggleFav, validateDiscount, placeOrder, updateOrderStatus, findOrder,
    signInWithGoogle, signInDemo, signOut, markProfileRewardUsed, findCustomerByPhone,
    subscribeNewsletter, deleteSubscriber, sendMessage, markMessageRead, deleteMessage,
    saveProduct, deleteProduct, saveCategory
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const ORDER_STATUSES = [
  { id: 'new', name: 'جديد' },
  { id: 'preparing', name: 'قيد التجهيز' },
  { id: 'out_for_delivery', name: 'في الطريق إليك' },
  { id: 'delivered', name: 'تم التوصيل' },
  { id: 'cancelled', name: 'ملغي' }
];

export function stockBadge(stock) {
  if (stock <= 0) return { text: 'نفذت الكمية', cls: 'bg-red-100 text-red-600' };
  if (stock === 1) return { text: 'آخر قطعة', cls: 'bg-amber-100 text-amber-700' };
  if (stock === 2) return { text: 'آخر قطعتين', cls: 'bg-amber-100 text-amber-700' };
  return null;
}

export function categoryEmoji(categories, id) {
  const c = categories.find((x) => x.id === id);
  return c ? c.emoji : '🦋';
}
