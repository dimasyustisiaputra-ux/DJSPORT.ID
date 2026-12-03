-- Add-on produk (collar, long sleeve, big size, dll.). Sudah dijalankan di Supabase proyek djsport (2026-12-03).
create table public.addons (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  price integer not null default 0 check (price >= 0),
  image_url text,
  category_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.addons enable row level security;
create policy "lihat addon" on public.addons for select to public using (is_active or (select private.is_admin()));
create policy "admin tambah addon" on public.addons for insert to authenticated with check ((select private.is_admin()));
create policy "admin ubah addon" on public.addons for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin hapus addon" on public.addons for delete to authenticated using ((select private.is_admin()));
grant select on public.addons to anon, authenticated;
grant insert, update, delete on public.addons to authenticated;
-- Gambar add-on disimpan di bucket storage "banners" (kebijakan unggah admin sudah ada).
