-- ============================================================
-- IT Assets Dashboard - Initial Schema
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ────────────────────────────────────────────────────────────
-- STORES
-- ────────────────────────────────────────────────────────────
create table stores (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  code        text not null unique,
  location    text,
  created_at  timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- PROFILES  (extends auth.users)
-- ────────────────────────────────────────────────────────────
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  role        text not null check (role in ('admin','manager','oe')),
  store_id    uuid references stores(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- Auto-create a bare profile row when a user signs up
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email), 'oe');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ────────────────────────────────────────────────────────────
-- ASSET CATEGORIES
-- ────────────────────────────────────────────────────────────
create table asset_categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  icon        text not null default 'package',
  created_at  timestamptz not null default now()
);

insert into asset_categories (name, icon) values
  ('PDA Scanner',        'scan-barcode'),
  ('Desktop',            'monitor'),
  ('Laptop',             'laptop'),
  ('Charging Port',      'zap'),
  ('Handheld Scanner',   'scan-line'),
  ('Scanning Printer',   'printer'),
  ('Barcode Printer',    'printer'),
  ('Network Switch',     'network'),
  ('UPS / Power Backup', 'battery'),
  ('Other',              'package');

-- ────────────────────────────────────────────────────────────
-- ASSETS
-- ────────────────────────────────────────────────────────────
create table assets (
  id            uuid primary key default uuid_generate_v4(),
  serial_number text not null unique,
  name          text,
  category_id   uuid not null references asset_categories(id),
  store_id      uuid not null references stores(id) on delete restrict,
  status        text not null default 'working'
                  check (status in ('working','damaged','under_repair','retired')),
  added_by      uuid references profiles(id) on delete set null,
  notes         text,
  purchase_date date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger assets_updated_at
  before update on assets
  for each row execute procedure update_updated_at();

-- ────────────────────────────────────────────────────────────
-- AUDITS
-- ────────────────────────────────────────────────────────────
create table audits (
  id            uuid primary key default uuid_generate_v4(),
  store_id      uuid not null references stores(id) on delete cascade,
  conducted_by  uuid references profiles(id) on delete set null,
  week_start    date not null,
  week_end      date not null,
  status        text not null default 'pending'
                  check (status in ('pending','in_progress','completed')),
  notes         text,
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

-- ────────────────────────────────────────────────────────────
-- AUDIT ITEMS
-- ────────────────────────────────────────────────────────────
create table audit_items (
  id          uuid primary key default uuid_generate_v4(),
  audit_id    uuid not null references audits(id) on delete cascade,
  asset_id    uuid not null references assets(id) on delete cascade,
  condition   text not null check (condition in ('working','damaged','missing','under_repair')),
  notes       text,
  checked_by  uuid references profiles(id) on delete set null,
  checked_at  timestamptz not null default now(),
  unique (audit_id, asset_id)
);

-- ────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ────────────────────────────────────────────────────────────
alter table profiles       enable row level security;
alter table stores         enable row level security;
alter table asset_categories enable row level security;
alter table assets         enable row level security;
alter table audits         enable row level security;
alter table audit_items    enable row level security;

-- Helper: get the calling user's role
create or replace function my_role()
returns text language sql security definer stable as $$
  select role from profiles where id = auth.uid();
$$;

-- Helper: get the calling user's store_id
create or replace function my_store_id()
returns uuid language sql security definer stable as $$
  select store_id from profiles where id = auth.uid();
$$;

-- profiles: users can read their own; admins/managers see all
create policy "profiles_select" on profiles for select
  using ( id = auth.uid() or my_role() in ('admin','manager') );

create policy "profiles_insert" on profiles for insert
  with check ( my_role() in ('admin','manager') or id = auth.uid() );

create policy "profiles_update" on profiles for update
  using ( my_role() in ('admin','manager') or id = auth.uid() );

-- stores: all authenticated users can read; only admin can mutate
create policy "stores_select" on stores for select
  using ( auth.uid() is not null );

create policy "stores_insert" on stores for insert
  with check ( my_role() = 'admin' );

create policy "stores_update" on stores for update
  using ( my_role() = 'admin' );

create policy "stores_delete" on stores for delete
  using ( my_role() = 'admin' );

-- asset_categories: all authenticated can read; only admin mutates
create policy "categories_select" on asset_categories for select
  using ( auth.uid() is not null );

create policy "categories_insert" on asset_categories for insert
  with check ( my_role() = 'admin' );

-- assets: OE sees only their store; managers/admins see all
create policy "assets_select" on assets for select
  using (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

create policy "assets_insert" on assets for insert
  with check (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

create policy "assets_update" on assets for update
  using (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

create policy "assets_delete" on assets for delete
  using ( my_role() in ('admin','manager') );

-- audits: same store-scoped rules
create policy "audits_select" on audits for select
  using (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

create policy "audits_insert" on audits for insert
  with check (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

create policy "audits_update" on audits for update
  using (
    my_role() in ('admin','manager')
    or store_id = my_store_id()
  );

-- audit_items: accessible if the parent audit is accessible
create policy "audit_items_select" on audit_items for select
  using (
    exists (
      select 1 from audits a
      where a.id = audit_id
        and (
          my_role() in ('admin','manager')
          or a.store_id = my_store_id()
        )
    )
  );

create policy "audit_items_insert" on audit_items for insert
  with check (
    exists (
      select 1 from audits a
      where a.id = audit_id
        and (
          my_role() in ('admin','manager')
          or a.store_id = my_store_id()
        )
    )
  );

create policy "audit_items_update" on audit_items for update
  using (
    exists (
      select 1 from audits a
      where a.id = audit_id
        and (
          my_role() in ('admin','manager')
          or a.store_id = my_store_id()
        )
    )
  );

-- ────────────────────────────────────────────────────────────
-- VIEWS (handy for dashboard queries)
-- ────────────────────────────────────────────────────────────

-- Asset counts by store + category + status
create or replace view asset_summary as
select
  s.id          as store_id,
  s.name        as store_name,
  s.code        as store_code,
  ac.name       as category,
  a.status,
  count(*)      as total
from assets a
join stores s  on s.id = a.store_id
join asset_categories ac on ac.id = a.category_id
group by s.id, s.name, s.code, ac.name, a.status;
