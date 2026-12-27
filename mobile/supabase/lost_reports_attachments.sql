-- Fitur foto bukti + dokumen lampiran.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor > New query > Run,
-- setelah lost_reports.sql dan lost_reports_location.sql.
-- Aman dijalankan ulang. Data lama tidak berubah.

-- 1. Kolom baru (boleh kosong, laporan lama tetap valid)
alter table public.lost_reports
  add column if not exists photo_path text,
  add column if not exists photo_width integer,
  add column if not exists photo_height integer,
  add column if not exists doc_path text,
  add column if not exists doc_name text,
  add column if not exists doc_size bigint,
  add column if not exists doc_mime text;

-- 2. Bucket privat untuk berkas (maksimal 10 MB per berkas)
insert into storage.buckets (id, name, public, file_size_limit)
values ('lost-attachments', 'lost-attachments', false, 10485760)
on conflict (id) do nothing;

-- 3. Aturan akses: tiap pengguna hanya boleh mengurus berkas di folder
--    bernama user id miliknya sendiri, misalnya <user_id>/123-foto.jpg
drop policy if exists "attachments insert own folder" on storage.objects;
drop policy if exists "attachments select own folder" on storage.objects;
drop policy if exists "attachments delete own folder" on storage.objects;

create policy "attachments insert own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'lost-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "attachments select own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lost-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "attachments delete own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'lost-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 4. Muat ulang skema API supaya kolom baru langsung terbaca
notify pgrst, 'reload schema';
