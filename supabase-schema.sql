-- Execute no SQL Editor do Supabase DEPOIS de criar as duas contas Auth.
-- Veja README.md para vincular os UUIDs de Bruno e Lilian ao mesmo grupo.

create extension if not exists pgcrypto;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Bruno e Lilian',
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  person text not null check (person in ('Bruno','Lilian')),
  primary key (household_id,user_id),
  unique (user_id)
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  entry_date date not null default current_date,
  category text not null,
  person text not null check (person in ('Bruno','Lilian')),
  recurring boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(12,2) not null check (target_amount > 0),
  current_amount numeric(12,2) not null default 0 check (current_amount >= 0),
  due_date date,
  created_at timestamptz not null default now()
);

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.entries enable row level security;
alter table public.goals enable row level security;

create or replace function public.is_household_member(target_household uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.household_members hm where hm.household_id=target_household and hm.user_id=auth.uid()); $$;

drop policy if exists "Members can view own household" on public.households;
create policy "Members can view own household" on public.households for select to authenticated using (public.is_household_member(id));

drop policy if exists "Members can view household members" on public.household_members;
create policy "Members can view household members" on public.household_members for select to authenticated using (public.is_household_member(household_id));

drop policy if exists "Members can read household entries" on public.entries;
create policy "Members can read household entries" on public.entries for select to authenticated using (public.is_household_member(household_id));
drop policy if exists "Members can insert household entries" on public.entries;
create policy "Members can insert household entries" on public.entries for insert to authenticated with check (auth.uid()=user_id and public.is_household_member(household_id));
drop policy if exists "Members can delete household entries" on public.entries;
create policy "Members can delete household entries" on public.entries for delete to authenticated using (public.is_household_member(household_id));

drop policy if exists "Members can read household goals" on public.goals;
create policy "Members can read household goals" on public.goals for select to authenticated using (public.is_household_member(household_id));
drop policy if exists "Members can insert household goals" on public.goals;
create policy "Members can insert household goals" on public.goals for insert to authenticated with check (auth.uid()=user_id and public.is_household_member(household_id));
drop policy if exists "Members can delete household goals" on public.goals;
create policy "Members can delete household goals" on public.goals for delete to authenticated using (public.is_household_member(household_id));

-- Crie o grupo e adicione os dois usuários depois de obter seus UUIDs em
-- Authentication > Users. Substitua os dois UUIDs abaixo antes de executar:
-- insert into public.households (id,name) values ('11111111-1111-1111-1111-111111111111','Bruno e Lilian');
-- insert into public.household_members (household_id,user_id,person) values
-- ('11111111-1111-1111-1111-111111111111','UUID_DO_BRUNO','Bruno'),
-- ('11111111-1111-1111-1111-111111111111','UUID_DA_LILIAN','Lilian');
