-- Pilihan di dalam add-on (mis. Kerah: 10 jenis, Big Size: 3 jenis).
-- Isi: [{ "id": "uuid", "name": "Kerah Polo", "price": 27000 | null, "image_url": "https://…" | null }, …]
-- price null = sama dengan harga add-on. Daftar kosong = add-on biasa tanpa pilihan.
alter table public.addons add column if not exists pilihan jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
