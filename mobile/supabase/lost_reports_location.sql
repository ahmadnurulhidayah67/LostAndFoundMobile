-- Modul 5. Jalankan SEKALI di Supabase Dashboard > SQL Editor,
-- setelah lost_reports.sql. Kolom boleh null, jadi data lama tetap aman.
alter table public.lost_reports
  add column if not exists latitude double precision
    check (latitude between -90 and 90),
  add column if not exists longitude double precision
    check (longitude between -180 and 180),
  add column if not exists location_accuracy double precision;
