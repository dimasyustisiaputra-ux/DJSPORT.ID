import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";

/** Satu jenis di dalam add-on (mis. "Kerah Polo" di add-on Kerah). */
export type PilihanAddon = { id: string; name: string; price: number; image_url: string | null };
/** `pilihan` kosong = add-on biasa yang langsung dicentang. */
export type Addon = { id: string; name: string; price: number; image_url: string | null; pilihan: PilihanAddon[] };

/**
 * Add-on aktif untuk sebuah produk: add-on yang kategorinya mencakup kategori produk atau induknya.
 * Bila gagal (mis. tabel belum ada), kembalikan daftar kosong agar halaman produk tetap tampil.
 */
async function _getAddonsForProduct(productId: string): Promise<Addon[]> {
  const db = createPublicClient();
  const { data: p } = await db.from("products").select("category_id, addon_gratis, categories(parent_id)").eq("id", productId).maybeSingle();
  const kategori = [p?.category_id, (p?.categories as unknown as { parent_id: string | null } | null)?.parent_id].filter(Boolean) as string[];
  if (!kategori.length) return [];
  const { data, error } = await db
    .from("addons")
    .select("id, name, price, image_url, pilihan")
    .eq("is_active", true)
    .overlaps("category_ids", kategori)
    .order("sort_order")
    .order("name");
  if (error) {
    console.error("[addons]", error.message);
    return [];
  }
  const gratis = new Set((p?.addon_gratis ?? []) as string[]);
  // Pilihan tanpa harga sendiri memakai harga add-on; add-on yang digratiskan untuk produk ini = 0
  return (data as (Omit<Addon, "pilihan"> & { pilihan: (Omit<PilihanAddon, "price"> & { price: number | null })[] | null })[]).map((a) => ({
    ...a,
    price: gratis.has(a.id) ? 0 : a.price,
    pilihan: (a.pilihan ?? []).map((o) => ({ ...o, price: gratis.has(a.id) ? 0 : o.price ?? a.price })),
  }));
}

export const getAddonsForProduct = cache(_getAddonsForProduct);
