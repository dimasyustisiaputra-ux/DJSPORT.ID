"use server";

import { revalidatePath } from "next/cache";
import { parseRupiah, requireAdmin } from "@/lib/admin";

export type AddonState = { error?: string; ok?: string };

function segarkan() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/addon");
}

/** URL publik Supabase Storage -> path file di bucket "banners" */
function pathGambar(url: string | null) {
  if (!url) return null;
  const i = url.indexOf("/banners/");
  return i === -1 ? null : decodeURIComponent(url.slice(i + "/banners/".length));
}

export async function simpanAddon(id: string | null, _prev: AddonState, formData: FormData): Promise<AddonState> {
  const { supabase } = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const price = parseRupiah(formData.get("price"));
  const image_url = String(formData.get("image_url") ?? "").trim() || null;
  const category_ids = formData.getAll("category_ids").map(String).filter(Boolean);
  const is_active = formData.get("is_active") === "on";
  if (!name) return { error: "Nama add-on wajib diisi." };
  if (price === null) return { error: "Harga add-on wajib diisi (boleh 0)." };
  if (!category_ids.length) return { error: "Pilih minimal satu kategori tempat add-on ini tampil." };

  const data = { name, price, image_url, category_ids, is_active };
  if (id) {
    const { data: lama } = await supabase.from("addons").select("image_url").eq("id", id).single();
    const { error } = await supabase.from("addons").update(data).eq("id", id);
    if (error) return { error: error.message };
    const usang = lama?.image_url && lama.image_url !== image_url ? pathGambar(lama.image_url) : null;
    if (usang) await supabase.storage.from("banners").remove([usang]);
  } else {
    const { data: akhir } = await supabase.from("addons").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("addons").insert({ ...data, sort_order: (akhir?.sort_order ?? 0) + 1 });
    if (error) return { error: error.message };
  }
  segarkan();
  return { ok: id ? "Add-on disimpan." : `"${name}" ditambahkan.` };
}

export async function hapusAddon(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("addons").select("image_url").eq("id", id).single();
  await supabase.from("addons").delete().eq("id", id);
  const file = pathGambar(data?.image_url ?? null);
  if (file) await supabase.storage.from("banners").remove([file]);
  segarkan();
}

/** Tukar urutan dengan add-on di atas/bawahnya. */
export async function geserAddon(id: string, arah: -1 | 1) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("addons").select("id").order("sort_order").order("name");
  const ids = (data ?? []).map((a) => a.id);
  const i = ids.indexOf(id);
  const j = i + arah;
  if (i === -1 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((aid, n) => supabase.from("addons").update({ sort_order: n + 1 }).eq("id", aid)));
  segarkan();
}
