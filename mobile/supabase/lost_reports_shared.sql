-- Laporan bisa dilihat user lain (hanya lihat).
-- Jalankan di Supabase Dashboard > SQL Editor, SETELAH lost_reports.sql,
-- lost_reports_location.sql, dan lost_reports_attachments.sql.
-- Aman dijalankan ulang.

-- 1. Bersihkan fitur "diselesaikan user lain" kalau versi lama sempat dijalankan
drop function if exists public.resolve_lost_report(uuid);
drop trigger if exists lost_reports_resolved_info on public.lost_reports;
drop function if exists public.set_resolved_info();

-- 2. Semua user yang login boleh MELIHAT semua laporan.
--    Policy insert, update, delete tetap hanya untuk pemilik.
drop policy if exists "select own reports" on public.lost_reports;
drop policy if exists "select all reports" on public.lost_reports;
create policy "select all reports" on public.lost_reports
  for select to authenticated
  using (true);

-- 3. Foto dan dokumen yang terpasang di laporan boleh dibaca user lain.
--    Unggah dan hapus berkas tetap hanya di folder sendiri.
drop policy if exists "attachments select shared reports" on storage.objects;
create policy "attachments select shared reports" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lost-attachments'
    and exists (
      select 1 from public.lost_reports r
      where (r.photo_path = objects.name or r.doc_path = objects.name)
        and r.user_id::text = (storage.foldername(objects.name))[1]
    )
  );

notify pgrst, 'reload schema';
