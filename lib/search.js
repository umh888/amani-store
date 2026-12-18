// بحث عربي بسيط: مطابقة كلمة كاملة أو بداية كلمة.
// «روج» يطابق «روج» ولا يطابق «نيتروجينا» لأنها كلمة مختلفة لا تبدأ بـ«روج».

export function normalizeAr(s) {
  return (s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, '') // تشكيل
    .replace(/\u0640/g, '') // تطويل
    .replace(/[أإآٱ]/g, 'ا') // أشكال الألف
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function tokenize(s) {
  return normalizeAr(s)
    .split(/[^a-z0-9\u0600-\u06FF]+/u)
    .filter(Boolean);
}

// هل كل كلمات البحث موجودة في المنتج (اسم + ماركة + اسم القسم)؟
// كلمة البحث تطابق كلمة كاملة أو بداية كلمة في المنتج.
export function matchesSearch(product, queryTokens, catName) {
  if (!queryTokens.length) return true;
  const hay = tokenize(`${product.name} ${product.brand || ''} ${catName || ''}`);
  return queryTokens.every((qt) => hay.some((w) => w === qt || w.startsWith(qt)));
}
