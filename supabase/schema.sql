-- ============================================================
-- مخطط قاعدة بيانات Supabase — متجر الأماني كوزماتك
-- طريقة الاستخدام:
--   1. أنشئي مشروعاً جديداً في https://supabase.com
--   2. من لوحة المشروع: SQL Editor ← New query ← الصقي هذا الملف كاملاً ← Run
--   3. أضيفي في ملف .env.local (أو في إعدادات الاستضافة):
--        NEXT_PUBLIC_SUPABASE_URL=...
--        NEXT_PUBLIC_SUPABASE_ANON_KEY=...
--   4. فعّلي Google Auth من: Authentication ← Providers ← Google
--      (لدخول الزبائن بحساب Google + نقاط الولاء)
--   5. أنشئي حزمتي تخزين (Storage) باسم: product-images و receipts
--      (اجعليهما Public من إعدادات الحزمة)
--
-- ملاحظات أمان:
--   - السياسات أدناه تسمح بالقراءة العامة للمنتجات والأقسام والإعدادات،
--     وبالإدخال العام للطلبات (لأن الشراء لا يتطلب حساباً).
--   - قبل الإطلاق الفعلي: قيّدي التعديل والحذف على المستخدمين المصرّح لهم
--     (Supabase Auth + جدول admins) — السياسات الحالية للتجربة والتطوير.
-- ============================================================

-- ---------- الأقسام ----------
create table if not exists categories (
  id text primary key,
  name text not null,
  emoji text default '🦋',
  is_soon boolean default false,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ---------- المنتجات ----------
create table if not exists products (
  id text primary key,
  name text not null,
  brand text default '',
  category_id text references categories(id),
  price numeric not null default 0,
  old_price numeric,
  stock int not null default 0,
  description text default '',
  image_url text default '',
  images jsonb default '[]'::jsonb,
  variants jsonb default '[]'::jsonb,
  is_new boolean default false,
  featured boolean default false,
  likes int default 0,
  created_at timestamptz default now()
);

-- ---------- الزبائن ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  phone text,
  points int default 0,
  orders_count int default 0,
  has_profile boolean default false,
  profile_reward_used boolean default false,
  created_at timestamptz default now()
);

-- ---------- سجل النقاط ----------
create table if not exists points (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete cascade,
  delta int not null,
  reason text default '',
  created_at timestamptz default now()
);

-- ---------- الطلبات ----------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  status text not null default 'new' check (status in ('new','preparing','out_for_delivery','delivered','cancelled')),
  subtotal numeric not null default 0,
  delivery_fee numeric default 0,
  delivery_phone text default '',
  shipping_cost numeric,
  discount numeric default 0,
  profile_discount numeric default 0,
  total numeric not null default 0,
  customer_name text not null,
  customer_phone text not null,
  customer_email text default '',
  area text,
  address text,
  notes text default '',
  payment_method text,
  receipt_url text default '',
  transfer_name text default '',
  transfer_amount numeric,
  discount_code text default '',
  created_at timestamptz default now()
);

-- ---------- عناصر الطلب ----------
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  product_id text,
  product_name text,
  price numeric not null default 0,
  qty int not null default 1,
  variant text default ''
);

-- ---------- أكواد الخصم ----------
create table if not exists discount_codes (
  id text primary key,
  code text unique not null,
  type text not null default 'percent' check (type in ('percent','fixed')),
  value numeric not null default 0,
  expires_at date,
  used_count int default 0,
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- الغرفة السرية ----------
create table if not exists secret_room (
  id int primary key,
  code text not null,
  title text,
  description text,
  offers jsonb default '[]'::jsonb,
  active boolean default true
);

-- ---------- إعدادات المتجر ----------
create table if not exists settings (
  id int primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- ---------- القائمة البريدية ----------
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text default '',
  source text default 'footer',
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- رسائل الزبائن ----------
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text default '',
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- ---------- سياسات الأمان (RLS) ----------
alter table categories enable row level security;
alter table products enable row level security;
alter table customers enable row level security;
alter table points enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table discount_codes enable row level security;
alter table secret_room enable row level security;
alter table settings enable row level security;
alter table subscribers enable row level security;
alter table messages enable row level security;

-- قراءة عامة للكتالوج والإعدادات
create policy "public read categories" on categories for select using (true);
create policy "public read products" on products for select using (true);
create policy "public read settings" on settings for select using (true);
create policy "public read secret_room" on secret_room for select using (true);
create policy "public read active discount codes" on discount_codes for select using (active = true);

-- الطلبات: أي زائر يستطيع إنشاء طلب وتتبعه برقمه
create policy "public insert orders" on orders for insert with check (true);
create policy "public read orders" on orders for select using (true);
create policy "public insert order_items" on order_items for insert with check (true);
create policy "public read order_items" on order_items for select using (true);

-- الزبائن والنقاط: إنشاء وقراءة من المتجر نفسه
create policy "public insert customers" on customers for insert with check (true);
create policy "public read customers" on customers for select using (true);
create policy "public insert points" on points for insert with check (true);
create policy "public read points" on points for select using (true);

-- القائمة البريدية: أي زائر يستطيع الاشتراك بإيميله
create policy "public insert subscribers" on subscribers for insert with check (true);
-- رسائل الزبائن: أي زائر يستطيع إرسال رسالة من نموذج التواصل
create policy "public insert messages" on messages for insert with check (true);

-- الإدارة (تطوير/تجربة): تعديل وحذف من لوحة الإدارة المحلية.
-- TODO قبل الإطلاق: استبدلي هذه السياسات بسياسات تتطلب مستخدماً مصرّحاً (Supabase Auth + is_admin).
create policy "manage products" on products for all using (true) with check (true);
create policy "manage categories" on categories for all using (true) with check (true);
create policy "manage orders" on orders for all using (true) with check (true);
create policy "manage order_items" on order_items for all using (true) with check (true);
create policy "manage customers" on customers for all using (true) with check (true);
create policy "manage points" on points for all using (true) with check (true);
create policy "manage discount_codes" on discount_codes for all using (true) with check (true);
create policy "manage secret_room" on secret_room for all using (true) with check (true);
create policy "manage settings" on settings for all using (true) with check (true);
create policy "manage subscribers" on subscribers for all using (true) with check (true);
create policy "manage messages" on messages for all using (true) with check (true);

-- ---------- حزم التخزين ----------
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', true) on conflict (id) do nothing;

create policy "public read product-images" on storage.objects for select using (bucket_id = 'product-images');
create policy "public upload product-images" on storage.objects for insert with check (bucket_id = 'product-images');
create policy "public read receipts" on storage.objects for select using (bucket_id = 'receipts');
create policy "public upload receipts" on storage.objects for insert with check (bucket_id = 'receipts');

-- ============================================================
-- البيانات الأولية (seed) — الأقسام والمنتجات الحقيقية
-- ============================================================

insert into categories (id, name, emoji, is_soon, sort_order) values ('makeup', 'مكياج', '💄', false, 0) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('skincare', 'العناية بالبشرة', '🧴', false, 1) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('hair', 'منتجات الشعر', '💇', false, 2) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('personal', 'العناية الشخصية', '🪥', false, 3) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('body', 'منتجات الجسم', '🧖', false, 4) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('perfumes', 'عطور', '🌸', false, 5) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('accessories', 'إكسسوارات', '👜', false, 6) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('mugs', 'اكواب', '☕', false, 7) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('gifts', 'هدايا', '🎁', false, 8) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('warmth', 'دفا ونعومة', '🧣', false, 9) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('sports', 'ملابس رياضة', '👟', false, 10) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;
insert into categories (id, name, emoji, is_soon, sort_order) values ('toys', 'ألعاب', '🧸', false, 11) on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, sort_order = excluded.sort_order;

insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxliszw9zsk8', 'دفتر ميكب فراشة', '', 'makeup', 350, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, true, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlis40v92ng', 'فير اند لافلي', '', 'skincare', 20, null, 13, '', '', '[]'::jsonb, '[]'::jsonb, true, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlipvkzlsxu', 'هايلايت رباعي مازموزيل', 'مازموزيل', 'makeup', 45, null, 0, '', '', '[]'::jsonb, '[]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlipc0k1z4u', 'بلاشر رباعي ماركة مازموزيل', 'مازموزيل', 'makeup', 45, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlinsz3l8i2', 'روج ماركة مازموزيل', 'مازموزيل', 'makeup', 40, null, 7, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlih393rbq3', 'مخمرية جورجينا', 'جورجينا', 'personal', 15, null, 6, '', '', '[]'::jsonb, '[]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlighdkslc8', 'قلم تحديد حواجب بني', '', 'makeup', 20, null, 31, '', '', '[]'::jsonb, '[]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlibmrl70kj', 'روج خشبي OG', 'OG', 'makeup', 35, null, 18, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, true, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxli8udltk4d', 'بارفيوم أطفال فروزن', '', 'perfumes', 15, null, 17, '', '', '[]'::jsonb, '[]'::jsonb, false, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxli47m1ntnq', 'سيروم سانتلا', '', 'skincare', 140, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlhk9qhbvpz', 'شنطة كروس نخب أول', '', 'accessories', 90, null, 14, '', '', '[]'::jsonb, '[]'::jsonb, false, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlhinayhmtf', 'شنطة كروس صيني ماركة', '', 'accessories', 130, null, 11, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlhhcrqym5z', 'شنطة كبيرة بيضاء ماركة', '', 'accessories', 160, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlhgnf536ow', 'شنطة كبيرة سودة ماركة', '', 'accessories', 160, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlheoig14oh', 'مضمضة كولجيت', 'كولجيت', 'personal', 25, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj63lp22q1c', 'روج توب فيس', 'توب فيس', 'makeup', 40, null, 5, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj62fuuy31n', 'مسكارة اسينس الاصليه', 'اسينس', 'makeup', 70, null, 11, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj611rvjdpt', 'دفتر شجلام', 'شجلام', 'makeup', 350, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5uk3tnqvf', 'اساس توب فيس', 'توب فيس', 'makeup', 90, null, 4, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5tunbfom8', 'بودرة فلومار', 'فلومار', 'makeup', 90, null, 9, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5ry9g6rum', 'بودرة لسيرا', 'لسيرا', 'makeup', 90, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5r60ssc26', 'ملقط حواجب', '', 'makeup', 45, null, 5, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5py672o3y', 'بودرة توب فيس', 'توب فيس', 'makeup', 90, null, 4, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5o4bccf8m', 'بودرة  اور ديناري', '', 'makeup', 70, null, 10, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5n02m8cqp', 'جلوس عادي', '', 'makeup', 20, null, 21, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5lwx7ns3m', 'مرطب شفايف', '', 'makeup', 15, null, 17, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5k8uziq3f', 'تنت', '', 'makeup', 20, null, 4, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5jqlren8u', 'العود الملكي', '', 'perfumes', 15, null, 10, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5ibkpn1it', 'اسبريه شيفون', '', 'perfumes', 20, null, 11, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5g2dlk6cf', 'سودو كريم', '', 'skincare', 50, null, 6, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5eflrz72d', 'لوشن جسم', '', 'body', 45, null, 3, '', '', '[]'::jsonb, '[]'::jsonb, false, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj58gxvoqk3', 'كريم يد', '', 'body', 25, null, 14, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj57rkblvvv', 'مرطب نتروجينا', '', 'skincare', 45, null, 2, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj56w7fw6pr', 'مقشر دوڤ', '', 'skincare', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj5641xb2rc', 'زبدة مارشميلو', '', 'body', 25, null, 0, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj55fs3iw1a', 'كعب الغزال', '', 'body', 20, null, 4, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj54q7k3qia', 'لوشن جسم بيبي باودر', '', 'body', 75, null, 5, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj53j3jbgfh', 'ماء ورد من نيڤيا', '', 'skincare', 60, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj52nruekpj', 'غسول ايڤا', '', 'skincare', 45, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj51zw90ek3', 'غسول بيرلي', 'بيرلي', 'skincare', 50, null, 3, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj512bxhjju', 'مرطب سيرافي اطفال', 'سيرافي', 'skincare', 60, null, 3, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj50eq217hy', 'غسول ليدي دول', 'ليدي', 'skincare', 50, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4zmnp563s', 'غسول love', '', 'skincare', 40, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4ylixm4qi', 'غسول مارشميلو', '', 'skincare', 40, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4xxpt609e', 'غسول ايس كريم', '', 'skincare', 40, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4xdi25rwc', 'غسول جورجينا', 'جورجينا', 'skincare', 40, null, 4, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4wqj4vzuq', 'غسول نيوتروجينا', 'نيوتروجينا', 'skincare', 60, null, 1, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4vyciez1n', 'مزيل مكياج جارني', 'جارني', 'makeup', 75, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4vakdic1k', 'غسول لايسرا', 'لايسرا', 'skincare', 65, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4uockpm9w', 'غسول فيتامين c', '', 'skincare', 110, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4txzt8tlb', 'غسول بيبي باودر', '', 'skincare', 60, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4stz5w6tn', 'مرطب سيرافي', 'سيرافي', 'skincare', 120, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4saoib7t9', 'غسول سيرافي', 'سيرافي', 'skincare', 180, null, 3, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxj4rl3xjml4', 'اسبريه عرق كلاسيك', '', 'personal', 15, null, 14, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdsnabc59m', 'جونسون بودرة', 'جونسون', 'personal', 25, null, 0, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdqxinnyhm', 'بودرة جونسون للأطفال', 'جونسون', 'personal', 25, null, 5, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdq462tnqx', 'كريم شعر بخاري', '', 'hair', 35, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, true, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdpn6dff3s', 'كريم شعر بخاري احمر', '', 'hair', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdhxi33f3m', 'كريم شعر بني', '', 'hair', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdg80lhzvy', 'كريم شعر ازرق', '', 'hair', 35, null, 21, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhde0orsemm', 'زيت شعر', '', 'hair', 25, null, 20, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdcax614kq', 'لوشن ليدي', 'ليدي', 'body', 35, null, 5, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdbda5wl8x', 'فيامين سي', '', 'makeup', 60, null, 9, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhdaq90sm7b', 'مرشوش ألن', '', 'perfumes', 70, null, 7, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd7gamuswp', 'عطر نسائي صغير', '', 'perfumes', 35, null, 4, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd6a4s4wzs', 'عطر رجالي', '', 'perfumes', 35, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd5ry7qnq9', 'عطر', '', 'perfumes', 35, null, 1, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd4ulz2i54', 'عطر اطفال مستورد', '', 'perfumes', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd41w7r4v2', 'عطر حريمي ميني', '', 'perfumes', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd3g32dwcb', 'عطر رجالي ميني', '', 'perfumes', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhd0elq1dzr', 'عطر ميني زهري', '', 'perfumes', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhczm9o6ukn', 'عطر ميني', '', 'perfumes', 35, null, 2, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxhctnt9lrkv', 'عطر ابراهيم القرشي الرجالي', 'ابراهيم القرشي', 'perfumes', 350, null, 6, '', '', '[]'::jsonb, '[]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;
insert into products (id, name, brand, category_id, price, old_price, stock, description, image_url, images, variants, is_new, featured, likes) values ('mxlqo9cq5gv4', 'روج خشبي', '', 'makeup', 30, null, 18, '', '', '[]'::jsonb, '[{"name": "اللون", "options": ["د(001)", "د(002)", "د(004)", "د(005)", "د(006)", "د(007)", "د(010)", "د(012)"]}]'::jsonb, false, false, 0) on conflict (id) do update set name = excluded.name, price = excluded.price, stock = excluded.stock, category_id = excluded.category_id;

insert into settings (id, data) values (1, '{"storeName": "متجر الأماني كوزماتك", "slogan": "جمالك.. بتفاصيلك", "whatsapp": "0599123456", "instagram": "amani_cosmetics", "phone": "", "heroTitle": "كل تفصيلة بتحبّيها... صارت أقرب إلكِ.", "heroSubtitle": "مستحضرات تجميل وعناية مختارة بعناية لتكمّل جمالك وأناقتك كل يوم.", "aboutText": "متجر الأماني كوزماتك — لمسات مختارة بعناية لتكمّل جمالك وأناقتك كل يوم. نوصل طلبك لباب البيت في كل مناطق قطاع غزة.", "privacyText": "نحترم خصوصيتك: نستخدم اسمك ورقم جوالك وعنوانك فقط لتجهيز طلبك وتوصيله، ولا نشارك بياناتك مع أي طرف ثالث.", "bankAccount": "", "palpayWallet": "", "deliveryAreas": [{"id": "gaza", "name": "غزة", "fee": null}, {"id": "north", "name": "الشمال", "fee": null}, {"id": "middle", "name": "الوسطى", "fee": null}, {"id": "khan", "name": "خانيونس", "fee": null}, {"id": "rafah", "name": "رفح", "fee": null}], "pointsPerOrder": 10, "pointsValue": 1, "profileReward": 1}'::jsonb) on conflict (id) do update set data = excluded.data;
insert into secret_room (id, code, title, description, offers, active) values (1, 'AMANI', 'عروض الغرفة السرية 🤫', 'عروض مخفية خاصة بمتابعاتنا — الكود يُنشر في ستوري الإنستغرام.', '[{"id": "sr1", "text": "خصم 15% على كل منتجات المكياج — أدخلي كود AMANI10 عند الدفع", "active": true}]'::jsonb, true) on conflict (id) do update set code = excluded.code, title = excluded.title, description = excluded.description, offers = excluded.offers, active = excluded.active;
insert into discount_codes (id, code, type, value, expires_at, used_count, active) values ('dc1', 'AMANI10', 'percent', 10, null, 0, true) on conflict (id) do update set code = excluded.code, type = excluded.type, value = excluded.value, active = excluded.active;

-- تم — بعد التشغيل: المنتجات والأقسام والإعدادات جاهزة في Supabase.
-- ملاحظة: صور المنتجات تُرفع لاحقاً إلى حزمة product-images، ثم يُوضع رابط كل صورة في حقل image_url من لوحة الإدارة.