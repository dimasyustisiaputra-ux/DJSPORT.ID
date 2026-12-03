import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";

export type Addon = { id: string; name: string; price: number; image_url: string | null };

/**
 * Add-on aktif untuk sebuah produk: add-on yang kategorinya mencakup kategori produk atau induknya.
 * Bila gagal (mis. tabel belum ada), kembalikan daftar kosong agar halaman produk tetap tampil.
 */
async function _getAddonsForProduct(productId: string): Promise<Addon[]> {
  const db = createPublicClient();
  const { data: p } = await db.from("products").select("category_id, categories(parent_id)").eq("id", productId).maybeSingle();
  const kategori = [p?.category_id, (p?.categories as unknown as { parent_id: string | null } | null)?.parent_id].filter(Boolean) as string[];
  if (!kategori.length) return [];
  const { data, error } = await db
    .from("addons")
    .select("id, name, price, image_url")
    .eq("is_active", true)
    .overlaps("category_ids", kategori)
    .order("sort_order")
    .order("name");
  if (error) {
    console.error("[addons]", error.message);
    return [];
  }
  return data as Addon[];
}

export const getAddonsForProduct = cache(_getAddonsForProduct);
