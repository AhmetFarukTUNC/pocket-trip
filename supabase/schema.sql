create table if not exists public.user_trip_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  trips jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_trip_data enable row level security;

drop policy if exists "Users can read their own trips" on public.user_trip_data;
drop policy if exists "Users can create their own trips" on public.user_trip_data;
drop policy if exists "Users can update their own trips" on public.user_trip_data;

create policy "Users can read their own trips"
  on public.user_trip_data
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own trips"
  on public.user_trip_data
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own trips"
  on public.user_trip_data
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.user_trip_budgets (
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id bigint not null,
  budget numeric not null default 0 check (budget >= 0),
  currency text not null default 'TRY' check (currency ~ '^[A-Z]{3}$'),
  expenses jsonb not null default '[]'::jsonb check (jsonb_typeof(expenses) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (user_id, trip_id)
);

grant select, insert, update, delete on public.user_trip_budgets to authenticated;

alter table public.user_trip_budgets enable row level security;

drop policy if exists "Users can read their own trip budgets" on public.user_trip_budgets;
drop policy if exists "Users can create their own trip budgets" on public.user_trip_budgets;
drop policy if exists "Users can update their own trip budgets" on public.user_trip_budgets;
drop policy if exists "Users can delete their own trip budgets" on public.user_trip_budgets;

create policy "Users can read their own trip budgets"
  on public.user_trip_budgets
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own trip budgets"
  on public.user_trip_budgets
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own trip budgets"
  on public.user_trip_budgets
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own trip budgets"
  on public.user_trip_budgets
  for delete
  to authenticated
  using (auth.uid() = user_id);
