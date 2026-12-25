-- Add-on yang digratiskan khusus untuk sebuah produk (mis. Elite Jersey: semua krah gratis).
-- Isi: daftar id add-on; semua pilihan di dalam add-on itu tampil "Free" di produk tersebut.
alter table public.products add column if not exists addon_gratis uuid[] not null default '{}';
notify pgrst, 'reload schema';
