create table if not exists public.app_settings (
  id text primary key default 'main',
  couple_name text not null,
  seed_version text not null,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_settings_singleton check (id = 'main')
);

create table if not exists public.purchase_items (
  id text primary key,
  phase text not null,
  category text not null,
  name text not null,
  quantity numeric not null default 1,
  average_price numeric not null default 0,
  notes text not null default '',
  source_url text,
  location text not null default 'Indefinido',
  purchased boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.grocery_items (
  id text primary key,
  name text not null,
  category text not null,
  quantity numeric not null default 1,
  unit text not null default 'un.',
  estimated_price numeric not null default 0,
  recurrence text not null default 'Mensal',
  checked boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_entries (
  id text primary key,
  label text not null,
  owner text not null,
  type text not null,
  category text not null,
  amount numeric not null default 0,
  due_day integer,
  fixed boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  title text not null,
  assignee text not null,
  category text not null,
  priority text not null default 'Média',
  due_date date,
  done boolean not null default false,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_app_settings_updated_at on public.app_settings;
create trigger touch_app_settings_updated_at
before update on public.app_settings
for each row execute function public.touch_updated_at();

drop trigger if exists touch_purchase_items_updated_at on public.purchase_items;
create trigger touch_purchase_items_updated_at
before update on public.purchase_items
for each row execute function public.touch_updated_at();

drop trigger if exists touch_grocery_items_updated_at on public.grocery_items;
create trigger touch_grocery_items_updated_at
before update on public.grocery_items
for each row execute function public.touch_updated_at();

drop trigger if exists touch_budget_entries_updated_at on public.budget_entries;
create trigger touch_budget_entries_updated_at
before update on public.budget_entries
for each row execute function public.touch_updated_at();

drop trigger if exists touch_tasks_updated_at on public.tasks;
create trigger touch_tasks_updated_at
before update on public.tasks
for each row execute function public.touch_updated_at();

alter table public.app_settings enable row level security;
alter table public.purchase_items enable row level security;
alter table public.grocery_items enable row level security;
alter table public.budget_entries enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Allow app access to settings" on public.app_settings;
create policy "Allow app access to settings"
on public.app_settings for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow app access to purchase items" on public.purchase_items;
create policy "Allow app access to purchase items"
on public.purchase_items for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow app access to grocery items" on public.grocery_items;
create policy "Allow app access to grocery items"
on public.grocery_items for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow app access to budget entries" on public.budget_entries;
create policy "Allow app access to budget entries"
on public.budget_entries for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Allow app access to tasks" on public.tasks;
create policy "Allow app access to tasks"
on public.tasks for all
to anon, authenticated
using (true)
with check (true);
