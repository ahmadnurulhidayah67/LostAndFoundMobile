-- Modul 6. Jalankan SEKALI di Supabase Dashboard > SQL Editor.
create table if not exists public.push_tokens (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  token text not null,
  platform text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table public.push_tokens enable row level security;

create policy "select own tokens" on public.push_tokens
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own tokens" on public.push_tokens
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own tokens" on public.push_tokens
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own tokens" on public.push_tokens
  for delete to authenticated using ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
