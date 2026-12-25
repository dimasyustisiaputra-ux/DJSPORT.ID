import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { AddonManager, type AdminAddon } from "@/components/admin/addon-manager";

export const metadata: Metadata = { title: "Add On — Admin DJSport" };

export default async function AdminAddonPage() {
  const { supabase } = await requireAdmin();
  const [{ data: addons }, { data: kategori }] = await Promise.all([
    supabase.from("addons").select("id, name, price, image_url, category_ids, is_active, pilihan").order("sort_order").order("name"),
    supabase.from("categories").select("id, name, parent_id").order("sort_order").order("name"),
  ]);
  // Kategori utama diikuti sub-kategorinya, untuk pilihan "tampil di kategori"
  const semua = kategori ?? [];
  const pilihan = semua
    .filter((c) => !c.parent_id)
    .flatMap((c) => [
      { id: c.id as string, name: c.name as string, sub: false },
      ...semua.filter((s) => s.parent_id === c.id).map((s) => ({ id: s.id as string, name: s.name as string, sub: true })),
    ]);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold uppercase">Add On</h1>
      <p className="mb-6 mt-1 text-sm text-muted">
        Add-on (mis. collar, long sleeve, big size) tampil sebagai pilihan bergambar di bawah deskripsi produk. Saat dipilih pengunjung, harganya
        ditambahkan ke harga produk dan ikut tertulis di pesan WhatsApp. Pilih kategori tempat setiap add-on tampil; memilih kategori utama
        berarti berlaku juga untuk semua sub-kategorinya. Satu add-on bisa punya beberapa pilihan, mis. Kerah dengan 10 jenis; pengunjung memilih
        salah satu.
      </p>
      <AddonManager addons={(addons ?? []) as AdminAddon[]} kategori={pilihan} />
    </div>
  );
}
