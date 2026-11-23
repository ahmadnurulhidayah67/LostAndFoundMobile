-- Jalankan di Supabase Dashboard > SQL Editor > New query > Run

-- 1. Tabel laporan kehilangan
create table if not exists public.lost_reports (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null default auth.uid(),
  title text not null,
  description text not null default '',
  location text not null,
  contact text not null default '',
  status text not null default 'Proses Dicari'
    check (status in ('Proses Dicari', 'Selesai')),
  created_at timestamptz not null default now()
);

-- 2. Aktifkan Row Level Security
alter table public.lost_reports enable row level security;

-- 3. Isolasi CRUD: hanya pemilik baris (auth.uid()) yang boleh akses
create policy "select own reports" on public.lost_reports
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "insert own reports" on public.lost_reports
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "update own reports" on public.lost_reports
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "delete own reports" on public.lost_reports
  for delete to authenticated
  using ((select auth.uid()) = user_id);
