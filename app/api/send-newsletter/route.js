import { Resend } from 'resend';

// إرسال نشرة بريدية عبر Resend.
// يعمل فقط عند وجود مفتاح RESEND_API_KEY في متغيرات البيئة.
// مهم: النشر الحالي للمتجر ثابت (static export — Netlify Drop) ولا يشغّل
// مسارات API، فهذا المسار يعمل فقط عند نشر المتجر على استضافة تشغّل
// Next.js كخادم (Vercel أو Netlify مع Next.js Runtime). وحتى ذلك الحين،
// الإرسال اليدوي هو البديل: نسخ الإيميلات من لوحة الإدارة وإرسال النشرة من البريد.

export async function POST(req) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return Response.json(
      { ok: false, error: 'resend_not_configured', message: 'مفتاح Resend غير مضبوط (RESEND_API_KEY).' },
      { status: 501 }
    );
  }

  let data;
  try {
    data = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
  const { subject, body, emails } = data || {};
  const list = Array.isArray(emails) ? emails.filter(Boolean) : [];
  if (!subject || !body || list.length === 0) {
    return Response.json({ ok: false, error: 'missing_fields' }, { status: 400 });
  }

  const resend = new Resend(key);
  // عنوان المرسل: يفضّل دومين موثّق في Resend عبر RESEND_FROM،
  // وإلا يُستخدم عنوان الاختبار الافتراضي من Resend.
  const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
  try {
    await resend.emails.send({
      from,
      to: from,
      bcc: list,
      subject,
      text: body
    });
    return Response.json({ ok: true, sent: list.length });
  } catch (e) {
    return Response.json(
      { ok: false, error: 'send_failed', message: String(e?.message || e) },
      { status: 500 }
    );
  }
}
