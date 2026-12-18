import twilio from 'twilio';

// إرسال رسالة SMS للزبونة عند خروج طلبها مع الدليفري.
// يعمل فقط عند ضبط مفاتيح Twilio في متغيرات البيئة:
// TWILIO_ACCOUNT_SID و TWILIO_AUTH_TOKEN و TWILIO_FROM_NUMBER.
// بدونها يرجع 501 (sms_not_configured) ولا يتعطل المتجر —
// تغيير حالة الطلب ينجح دائماً، والإرسال خطوة اختيارية بعده.

// توحيد رقم الجوال الفلسطيني إلى صيغة E.164:
// 05xxxxxxxx → +9705xxxxxxxx ، 9705xxxxxxxx → +9705xxxxxxxx ،
// 009705xxxxxxxx → +9705xxxxxxxx ، و +9705xxxxxxxx يبقى كما هو.
export function normalizePalestinianPhone(raw) {
  let p = String(raw || '').replace(/[\s\-()]/g, '');
  if (p.startsWith('+')) return p;
  if (p.startsWith('00970')) return '+' + p.slice(2);
  if (p.startsWith('970')) return '+' + p;
  if (p.startsWith('0')) return '+970' + p.slice(1);
  return p;
}

// بناء نص الرسالة: محتوى الطلب + تكلفة الشحن + رقم الدليفري (كلٌّ إن وُجد فقط).
// بلا أي عنصر إضافي يبقى النص القديم كما هو تماماً.
export function buildSmsBody({ orderNumber, items, shippingCost, deliveryPhone }) {
  const cost = Number(shippingCost);
  const hasCost = Number.isFinite(cost) && cost > 0;
  const hasDelivery = !!(deliveryPhone && String(deliveryPhone).trim());
  const hasItems = !!(items && String(items).trim());
  if (!hasItems && !hasCost && !hasDelivery) {
    return `طلبك من متجر الأماني كوزماتك في الطريق إليك مع الدليفري 🚚 رقم الطلب: ${orderNumber}`;
  }
  const parts = [hasItems
    ? `طلبك (${String(items).trim()}) في الطريق إليك مع الدليفري 🚚`
    : `طلبك من متجر الأماني كوزماتك في الطريق إليك مع الدليفري 🚚`];
  if (hasCost) parts.push(`تكلفة الشحن: ₪${cost}`);
  if (hasDelivery) parts.push(`رقم الدليفري: ${String(deliveryPhone).trim()}`);
  parts.push(`رقم الطلب: ${orderNumber}`);
  return parts.join(' — ');
}

export async function POST(req) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    return Response.json(
      { ok: false, error: 'sms_not_configured', message: 'مفاتيح Twilio غير مضبوطة (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER).' },
      { status: 501 }
    );
  }

  let data;
  try {
    data = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
  const { to, orderNumber, items, shippingCost, deliveryPhone } = data || {};
  if (!to || !orderNumber) {
    return Response.json({ ok: false, error: 'missing_fields' }, { status: 400 });
  }

  const toE164 = normalizePalestinianPhone(to);
  const body = buildSmsBody({ orderNumber, items, shippingCost, deliveryPhone });
  try {
    const client = twilio(sid, token);
    const msg = await client.messages.create({ to: toE164, from, body });
    return Response.json({ ok: true, sid: msg.sid, to: toE164 });
  } catch (e) {
    return Response.json(
      { ok: false, error: 'send_failed', message: String(e?.message || e) },
      { status: 500 }
    );
  }
}
