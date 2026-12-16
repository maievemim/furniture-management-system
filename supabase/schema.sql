-- =========================================================
-- schema.sql : ฐานข้อมูลทั้งหมดของระบบจัดวางเฟอร์นิเจอร์เสมือนจริง
-- วิธีใช้: Supabase Dashboard → SQL Editor → วางทั้งไฟล์ → Run
-- รันซ้ำได้ (ใช้ if not exists / or replace / drop policy if exists)
-- ทุกการเปลี่ยน schema ต้องแก้ในไฟล์นี้ด้วย
-- =========================================================

create extension if not exists vector;

-- ---------- products : ข้อมูลสินค้าและขนาดจริง (ซม.) ----------
create table if not exists public.products (
  id            bigint generated always as identity primary key,
  sku           text not null unique,
  name          text not null,
  price         numeric(10,2) not null check (price >= 0),
  width_cm      numeric(7,1) not null check (width_cm  > 0),
  depth_cm      numeric(7,1) not null check (depth_cm  > 0),
  height_cm     numeric(7,1) not null check (height_cm > 0),
  model_path    text,          -- path ใน bucket models เช่น 'glb/sofa-01.glb'
  thumbnail_url text,
  embedding     vector(512),   -- CLIP สำหรับค้นหาด้วยรูป (ฟีเจอร์เสริม)
  created_at    timestamptz not null default now()
);

-- ---------- rooms : ห้องที่บันทึก id ใช้เป็นลิงก์แชร์ ----------
create table if not exists public.rooms (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default 'ห้องของฉัน',
  width_m    numeric(5,2) not null check (width_m  between 1 and 30),
  length_m   numeric(5,2) not null check (length_m between 1 and 30),
  height_m   numeric(5,2) not null check (height_m between 2 and 6),
  created_at timestamptz not null default now()
);

-- ---------- room_items : ตำแหน่งเฟอร์นิเจอร์แต่ละชิ้น (ไม่เก็บราคา) ----------
create table if not exists public.room_items (
  id         bigint generated always as identity primary key,
  room_id    uuid   not null references public.rooms(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete restrict,
  x          numeric(6,3) not null default 0,   -- เมตร
  z          numeric(6,3) not null default 0,   -- เมตร
  rotation_y smallint not null default 0 check (rotation_y in (0, 90, 180, 270)),
  created_at timestamptz not null default now()
);
create index if not exists room_items_room_id_idx    on public.room_items(room_id);
create index if not exists room_items_product_id_idx on public.room_items(product_id);

-- ---------- products.category : ประเภทสินค้า (หน้าแคตตาล็อกแยกตามประเภท) ----------
-- key ต้องตรงกับ src/lib/categories.js · เพิ่มแบบ alter เพื่อให้รันซ้ำบนฐานข้อมูลเดิมได้
alter table public.products add column if not exists category text not null default 'other';
do $$
begin
  -- สร้างใหม่ทุกครั้ง เพื่อให้รายการประเภทตรงกับ src/lib/categories.js (เพิ่ม 'sofa' 16 ธ.ค. 2569)
  alter table public.products drop constraint if exists products_category_check;
  alter table public.products add constraint products_category_check
    check (category in ('table', 'chair', 'sofa', 'bed', 'storage', 'other'));
end $;
-- แยกโซฟาออกจากหมวดเก้าอี้ (เดิมรวมกันเป็น "เก้าอี้และโซฟา")
update public.products set category = 'sofa' where category = 'chair' and name ~ 'โซฟา';
-- สินค้าที่ยังไม่มีประเภท เดาจากชื่อ (ลำดับเดียวกับ guessCategory: เตียง → โต๊ะ → โซฟา → เก้าอี้ → ตู้/ชั้นวาง)
update public.products set category = case
    when name ~ 'เตียง' then 'bed'
    when name ~ 'โต๊ะ' then 'table'
    when name ~ 'โซฟา' then 'sofa'
    when name ~ '(เก้าอี้|สตูล|อาร์มแชร์|ออตโตมัน|ม้านั่ง)' then 'chair'
    when name ~ '(ตู้|ชั้น|ลิ้นชัก)' then 'storage'
    else 'other'
  end
where category = 'other';
create index if not exists products_category_idx on public.products(category);

-- ---------- view : ความนิยมสินค้า ----------
create or replace view public.product_popularity
with (security_invoker = true) as
select p.id, p.sku, p.name, count(ri.id)::int as placed_count
from public.products p
left join public.room_items ri on ri.product_id = p.id
group by p.id, p.sku, p.name
order by placed_count desc;

-- ---------- function : ค้นหาสินค้าที่รูปคล้ายที่สุด ----------
create or replace function public.match_products(query_embedding vector(512), match_count int default 5)
returns table (id bigint, sku text, name text, price numeric, thumbnail_url text, similarity float)
language sql stable
as $$
  select p.id, p.sku, p.name, p.price, p.thumbnail_url,
         1 - (p.embedding <=> query_embedding) as similarity
  from public.products p
  where p.embedding is not null
  order by p.embedding <=> query_embedding
  limit match_count;
$$;

-- ---------- สิทธิ์ระดับตาราง (GRANT) ----------
-- โปรเจกต์ Supabase รุ่นใหม่ไม่ให้สิทธิ์ anon/authenticated กับตารางใหม่อัตโนมัติ
-- ต้อง GRANT เองก่อน แล้ว RLS ด้านล่างจะคุมอีกชั้นว่าแถวไหนทำอะไรได้
grant usage on schema public to anon, authenticated;
grant select on public.products, public.rooms, public.room_items, public.product_popularity to anon, authenticated;
grant insert on public.rooms, public.room_items to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function public.match_products(vector, int) to anon, authenticated;

-- ---------- Row Level Security ----------
alter table public.products   enable row level security;
alter table public.rooms      enable row level security;
alter table public.room_items enable row level security;

-- products: ทุกคนอ่าน, เฉพาะผู้ที่ล็อกอิน (แอดมิน) เขียน
drop policy if exists "products_read_all"    on public.products;
drop policy if exists "products_write_admin" on public.products;
create policy "products_read_all"    on public.products for select using (true);
create policy "products_write_admin" on public.products for all
  to authenticated using (true) with check (true);

-- rooms / room_items: ทุกคนสร้างและอ่านได้ (เปิดไว้สำหรับเดโม)
drop policy if exists "rooms_read_all"   on public.rooms;
drop policy if exists "rooms_insert_all" on public.rooms;
create policy "rooms_read_all"   on public.rooms for select using (true);
create policy "rooms_insert_all" on public.rooms for insert with check (true);

drop policy if exists "room_items_read_all"   on public.room_items;
drop policy if exists "room_items_insert_all" on public.room_items;
create policy "room_items_read_all"   on public.room_items for select using (true);
create policy "room_items_insert_all" on public.room_items for insert with check (true);

-- ---------- Storage bucket models (public) ----------
-- model/vnd.usdz+zip: ไฟล์ .usdz สำหรับ AR บน iPhone (Quick Look ต้องได้ MIME นี้) เก็บที่ usdz/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('models', 'models', true, 5242880,
        array['model/gltf-binary', 'model/vnd.usdz+zip', 'application/octet-stream', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "models_read_all"     on storage.objects;
drop policy if exists "models_write_admin"  on storage.objects;
drop policy if exists "models_update_admin" on storage.objects;
drop policy if exists "models_delete_admin" on storage.objects;
create policy "models_read_all"     on storage.objects for select using (bucket_id = 'models');
create policy "models_write_admin"  on storage.objects for insert to authenticated with check (bucket_id = 'models');
create policy "models_update_admin" on storage.objects for update to authenticated using (bucket_id = 'models');
create policy "models_delete_admin" on storage.objects for delete to authenticated using (bucket_id = 'models');

-- ---------- แบบสอบถามความพึงพอใจ + แบบประเมิน IOC (16 ธ.ค. 2569 ตามไฟล์ "แบบประเมิน ปอม.pdf") ----------
-- รุ่นเดิม (survey_responses 12 ข้อ + device, expert_reviews 19 ข้อ) ใช้คำถามคนละชุด
-- ลบทิ้งเฉพาะเมื่อยังเป็นรุ่นเดิมและไม่มีข้อมูล (ตรวจแล้ว 16 ธ.ค. ว่าว่างทั้งสองตาราง) ถ้ามีข้อมูลจะไม่ลบ
-- ใช้ execute (dynamic SQL) เพื่อไม่ให้ PostgreSQL ตรวจชื่อตารางที่ไม่มีแล้วตอนรันซ้ำ
do $$
declare
  has_rows boolean;
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'survey_responses' and column_name = 'device') then
    execute 'select exists (select 1 from public.survey_responses)' into has_rows;
    if has_rows then
      raise exception 'survey_responses รุ่นเดิมมีข้อมูลอยู่ ไม่ลบให้: ลบหรือเปลี่ยนชื่อตารางเดิมก่อน แล้วรันไฟล์นี้ใหม่';
    end if;
    execute 'drop table public.survey_responses';
  end if;
  if to_regclass('public.expert_reviews') is not null then
    execute 'select exists (select 1 from public.expert_reviews)' into has_rows;
    if not has_rows then
      execute 'drop table public.expert_reviews';
    end if;
  end if;
end $$;

-- survey_responses : แบบสอบถามความพึงพอใจ 3 ส่วน (ไม่เก็บชื่อหรือข้อมูลติดต่อ)
-- ตัวเลือกต้องตรงกับ DEMOGRAPHICS ใน src/lib/survey.js · scores = คะแนน 1–5 เรียงตามข้อ (20 ข้อ 4 ด้าน)
create table if not exists public.survey_responses (
  id                 bigint generated always as identity primary key,
  gender             text not null check (gender in ('ชาย', 'หญิง')),
  occupation         text not null check (occupation in ('นักเรียน/นักศึกษา', 'ข้าราชการ', 'พนักงานบริษัท', 'ธุรกิจส่วนตัว', 'อื่นๆ')),
  age_range          text not null check (age_range in ('ต่ำกว่า 18 ปี', '18–20 ปี', '21–30 ปี', '31 ปีขึ้นไป')),
  furniture_interest text not null check (furniture_interest in ('เก้าอี้', 'โต๊ะ', 'โซฟา', 'อื่นๆ')),
  arranged_before    text not null check (arranged_before in ('เคย', 'ไม่เคย')),
  used_similar_app   text not null check (used_similar_app in ('เคย', 'ไม่เคย')),
  scores             smallint[] not null
                     check (array_length(scores, 1) = 20 and 1 <= all(scores) and 5 >= all(scores)),
  impressed          text check (char_length(impressed) <= 1000),  -- สิ่งที่ประทับใจ / เป็นประโยชน์
  improve            text check (char_length(improve) <= 1000),    -- สิ่งที่ควรปรับปรุง / เพิ่มเติม
  created_at         timestamptz not null default now()
);

grant insert on public.survey_responses to anon, authenticated;
grant select on public.survey_responses to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter table public.survey_responses enable row level security;
-- ทุกคนส่งแบบประเมินได้ แต่เฉพาะแอดมิน (ล็อกอิน) อ่านผลได้
drop policy if exists "survey_insert_all"  on public.survey_responses;
drop policy if exists "survey_read_admin"  on public.survey_responses;
create policy "survey_insert_all" on public.survey_responses for insert with check (true);
create policy "survey_read_admin" on public.survey_responses for select to authenticated using (true);

-- ioc_reviews : ผู้เชี่ยวชาญตรวจความสอดคล้องของข้อคำถาม (IOC) ทุกข้อของแบบสอบถาม
-- ratings = +1 / 0 / -1 เรียงตาม IOC_ITEMS ใน src/lib/survey.js (6 + 20 + 2 = 28 ข้อ)
-- suggestions = ข้อเสนอแนะรายข้อ (ช่องว่างเป็น null) ชื่อ/ตำแหน่งไม่บังคับ
create table if not exists public.ioc_reviews (
  id            bigint generated always as identity primary key,
  reviewer_name text check (char_length(reviewer_name) <= 100),
  position      text check (char_length(position) <= 150),
  ratings       smallint[] not null
                check (array_length(ratings, 1) = 28 and -1 <= all(ratings) and 1 >= all(ratings)),
  suggestions   text[] not null check (array_length(suggestions, 1) = 28),
  comment       text check (char_length(comment) <= 2000),
  created_at    timestamptz not null default now()
);

grant insert on public.ioc_reviews to anon, authenticated;
grant select on public.ioc_reviews to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
alter table public.ioc_reviews enable row level security;
-- ผู้เชี่ยวชาญส่งได้โดยไม่ต้องล็อกอิน แต่เฉพาะแอดมินอ่านผลได้
drop policy if exists "ioc_insert_all" on public.ioc_reviews;
drop policy if exists "ioc_read_admin" on public.ioc_reviews;
create policy "ioc_insert_all" on public.ioc_reviews for insert with check (true);
create policy "ioc_read_admin" on public.ioc_reviews for select to authenticated using (true);

-- ---------- orders / order_items : สั่งซื้อสินค้า (เดโม ไม่มีการชำระเงินจริง) ----------
-- ลูกค้าไม่ต้องสมัครสมาชิก · สร้างคำสั่งซื้อได้ทางฟังก์ชัน place_order เท่านั้น (คำนวณราคาจากตาราง products เอง
-- ลูกค้าส่งราคามาเองไม่ได้) · id เป็น uuid ใช้เป็นลิงก์ดูคำสั่งซื้อ (/order/:id) เหมือนลิงก์แชร์ห้อง
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  customer_name  text not null check (char_length(customer_name) between 2 and 100),
  phone          text not null check (phone ~ '^0[0-9]{8,9}$'),
  address_line   text not null check (char_length(address_line) between 5 and 300),
  subdistrict    text not null check (char_length(subdistrict) between 1 and 100),
  district       text not null check (char_length(district) between 1 and 100),
  province       text not null check (char_length(province) between 1 and 100),
  postal_code    text not null check (postal_code ~ '^[0-9]{5}$'),
  note           text check (char_length(note) <= 500),
  payment_method text not null check (payment_method in ('transfer', 'promptpay', 'cod')),
  status         text not null default 'pending' check (status in ('pending', 'paid', 'shipped', 'cancelled')),
  total          numeric(12,2) not null check (total >= 0),
  created_at     timestamptz not null default now()
);

-- unit_price = ราคา ณ ตอนสั่งซื้อ (ราคาสินค้าเปลี่ยนภายหลังได้ แต่ยอดของคำสั่งซื้อเดิมต้องไม่เปลี่ยน)
create table if not exists public.order_items (
  id         bigint generated always as identity primary key,
  order_id   uuid   not null references public.orders(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete restrict,
  qty        int    not null check (qty between 1 and 99),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);

alter table public.orders      enable row level security;
alter table public.order_items enable row level security;
-- ไม่มี policy ให้ anon: ลูกค้าอ่าน/เขียนตารางตรง ๆ ไม่ได้ ใช้ฟังก์ชันด้านล่างแทน · แอดมินอ่านและเปลี่ยนสถานะได้
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
drop policy if exists "orders_admin_read"   on public.orders;
drop policy if exists "orders_admin_update" on public.orders;
drop policy if exists "order_items_admin_read" on public.order_items;
create policy "orders_admin_read"   on public.orders for select to authenticated using (true);
create policy "orders_admin_update" on public.orders for update to authenticated using (true) with check (true);
create policy "order_items_admin_read" on public.order_items for select to authenticated using (true);

-- สร้างคำสั่งซื้อ: customer = ข้อมูลลูกค้า/ที่อยู่/วิธีชำระ, items = [{ "product_id": 1, "qty": 2 }, ...]
-- คืน { id, total } · ราคาและยอดรวมคิดจากตาราง products ในฐานข้อมูลเท่านั้น
create or replace function public.place_order(customer jsonb, items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  order_total numeric(12,2);
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 or jsonb_array_length(items) > 50 then
    raise exception 'ตะกร้าว่างหรือมีสินค้ามากเกินไป';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(items) as i(product_id bigint, qty int)
    left join products p on p.id = i.product_id
    where p.id is null or i.qty is null or i.qty not between 1 and 99
  ) then
    raise exception 'มีสินค้าในตะกร้าที่ไม่มีอยู่แล้ว หรือจำนวนไม่ถูกต้อง';
  end if;

  select sum(p.price * i.qty) into order_total
  from jsonb_to_recordset(items) as i(product_id bigint, qty int)
  join products p on p.id = i.product_id;

  insert into orders (customer_name, phone, address_line, subdistrict, district, province, postal_code, note, payment_method, total)
  values (
    trim(customer->>'customer_name'), customer->>'phone', trim(customer->>'address_line'),
    trim(customer->>'subdistrict'), trim(customer->>'district'), trim(customer->>'province'),
    customer->>'postal_code', nullif(trim(coalesce(customer->>'note', '')), ''),
    customer->>'payment_method', order_total
  )
  returning id into new_id;

  insert into order_items (order_id, product_id, qty, unit_price)
  select new_id, p.id, i.qty, p.price
  from jsonb_to_recordset(items) as i(product_id bigint, qty int)
  join products p on p.id = i.product_id;

  return jsonb_build_object('id', new_id, 'total', order_total);
end;
$$;

-- ดูคำสั่งซื้อจากลิงก์ /order/:id (ต้องรู้ uuid) คืนข้อมูลคำสั่งซื้อ + รายการสินค้า หรือ null
create or replace function public.get_order(order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', o.id, 'customer_name', o.customer_name, 'phone', o.phone,
    'address_line', o.address_line, 'subdistrict', o.subdistrict, 'district', o.district,
    'province', o.province, 'postal_code', o.postal_code, 'note', o.note,
    'payment_method', o.payment_method, 'status', o.status, 'total', o.total, 'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_id', oi.product_id, 'sku', p.sku, 'name', p.name, 'qty', oi.qty,
        'unit_price', oi.unit_price, 'thumbnail_url', p.thumbnail_url
      ) order by oi.id)
      from order_items oi join products p on p.id = oi.product_id
      where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  from orders o where o.id = order_id;
$$;

-- จำลองการชำระเงิน (เดโม): เปลี่ยนสถานะ pending → paid ได้เฉพาะคำสั่งซื้อที่ไม่ใช่เก็บเงินปลายทาง
create or replace function public.simulate_payment(order_id uuid)
returns text
language sql
security definer
set search_path = public
as $$
  update orders set status = 'paid'
  where id = order_id and status = 'pending' and payment_method <> 'cod'
  returning status;
$$;

grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;
grant execute on function public.get_order(uuid) to anon, authenticated;
grant execute on function public.simulate_payment(uuid) to anon, authenticated;

-- ---------- จัดการบัญชีผู้ดูแล (/admin/admins) ----------
-- ผู้ใช้ที่ล็อกอินทุกคนคือแอดมิน (ไม่มีระบบสมาชิกลูกค้า) ฟังก์ชันเหล่านี้จึงเรียกได้เฉพาะผู้ที่ล็อกอินแล้ว
-- เขียน auth.users ผ่าน security definer แทนการใช้ service_role key ในหน้าเว็บ
-- เปลี่ยนรหัสผ่านของตัวเองไม่ต้องใช้ฟังก์ชัน: หน้าเว็บเรียก supabase.auth.updateUser()

create or replace function public.admin_list_users()
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'ต้องเข้าสู่ระบบก่อน'; end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at
    from auth.users u
    where u.deleted_at is null
    order by u.created_at;
end;
$$;

create or replace function public.admin_create_user(new_email text, new_password text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_email text := lower(trim(new_email));
  new_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then raise exception 'ต้องเข้าสู่ระบบก่อน'; end if;
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'รูปแบบอีเมลไม่ถูกต้อง'; end if;
  if char_length(coalesce(new_password, '')) < 8 then raise exception 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'; end if;
  if exists (select 1 from auth.users where lower(email) = clean_email) then
    raise exception 'อีเมลนี้มีบัญชีอยู่แล้ว';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', clean_email,
    extensions.crypt(new_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), new_id, new_id::text,
    jsonb_build_object('sub', new_id::text, 'email', clean_email, 'email_verified', true),
    'email', now(), now(), now()
  );
  return new_id;
end;
$$;

-- ลบบัญชีของตัวเองไม่ได้ (กันไม่ให้ระบบไม่มีแอดมินเหลือ)
create or replace function public.admin_delete_user(target_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'ต้องเข้าสู่ระบบก่อน'; end if;
  if target_id = auth.uid() then raise exception 'ลบบัญชีที่กำลังใช้งานอยู่ไม่ได้'; end if;
  delete from auth.users where id = target_id;
  if not found then raise exception 'ไม่พบบัญชีนี้'; end if;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_create_user(text, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_create_user(text, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
