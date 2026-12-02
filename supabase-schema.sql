-- Execute este arquivo no SQL Editor do Supabase.
-- Cada usuário vê apenas seus próprios registros nesta primeira versão.
-- Para compartilhar um mesmo orçamento entre Bruno e Lilian, a próxima etapa
-- será adicionar grupo familiar + convites + políticas de acesso ao grupo.

create extension if not exists pgcrypto;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  entry_date date not null default current_date,
  category text not null,
  person text not null check (person in ('Bruno','Lilian','Compartilhado')),
  recurring boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(12,2) not null check (target_amount > 0),
  current_amount numeric(12,2) not null default 0 check (current_amount >= 0),
  due_date date,
  created_at timestamptz not null default now()
);

alter table public.entries enable row level security;
alter table public.goals enable row level security;

drop policy if exists "Users can read own entries" on public.entries;
create policy "Users can read own entries" on public.entries for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own entries" on public.entries;
create policy "Users can insert own entries" on public.entries for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete own entries" on public.entries;
create policy "Users can delete own entries" on public.entries for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can read own goals" on public.goals;
create policy "Users can read own goals" on public.goals for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert own goals" on public.goals;
create policy "Users can insert own goals" on public.goals for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete own goals" on public.goals;
create policy "Users can delete own goals" on public.goals for delete to authenticated using (auth.uid() = user_id);
