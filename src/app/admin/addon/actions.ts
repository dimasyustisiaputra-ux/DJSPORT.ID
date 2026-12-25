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

type PilihanTersimpan = { id: string; name: string; price: number | null; image_url: string | null };
type BerisiGambar = { image_url: string | null; pilihan: PilihanTersimpan[] | null } | null;
const MAKS_PILIHAN = 40;

/** Semua file gambar milik sebuah add-on: gambar utama + gambar setiap pilihan */
function semuaGambar(a: BerisiGambar) {
  return [a?.image_url ?? null, ...(a?.pilihan ?? []).map((o) => o.image_url)].map(pathGambar).filter((p): p is string => !!p);
}

/** Baca daftar pilihan (JSON dari form). Harga kosong = ikut harga add-on. */
function bacaPilihan(v: FormDataEntryValue | null): { pilihan: PilihanTersimpan[] } | { error: string } {
  let mentah: unknown;
  try {
    mentah = JSON.parse(String(v ?? "[]"));
  } catch {
    return { error: "Daftar pilihan tidak terbaca. Muat ulang halaman lalu coba lagi." };
  }
  if (!Array.isArray(mentah)) return { error: "Daftar pilihan tidak terbaca. Muat ulang halaman lalu coba lagi." };
  if (mentah.length > MAKS_PILIHAN) return { error: `Maksimal ${MAKS_PILIHAN} pilihan per add-on.` };
  const pilihan: PilihanTersimpan[] = [];
  for (const [i, o] of (mentah as Record<string, unknown>[]).entries()) {
    const name = String(o?.name ?? "").trim().slice(0, 60);
    if (!name) return { error: `Nama pilihan ke-${i + 1} wajib diisi.` };
    const teks = String(o?.price ?? "").trim();
    const price = teks ? parseRupiah(teks) : null;
    if (teks && price === null) return { error: `Harga pilihan "${name}" tidak valid.` };
    pilihan.push({ id: String(o?.id || crypto.randomUUID()), name, price, image_url: String(o?.image_url ?? "").trim() || null });
  }
  return { pilihan };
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

  const hasil = bacaPilihan(formData.get("pilihan"));
  if ("error" in hasil) return { error: hasil.error };

  const data = { name, price, image_url, category_ids, is_active, pilihan: hasil.pilihan };
  if (id) {
    const { data: lama } = await supabase.from("addons").select("image_url, pilihan").eq("id", id).single();
    const { error } = await supabase.from("addons").update(data).eq("id", id);
    if (error) return { error: error.message };
    const dipakai = semuaGambar(data);
    const usang = semuaGambar(lama as BerisiGambar).filter((p) => !dipakai.includes(p));
    if (usang.length) await supabase.storage.from("banners").remove(usang);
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
  const { data } = await supabase.from("addons").select("image_url, pilihan").eq("id", id).single();
  const { error } = await supabase.from("addons").delete().eq("id", id);
  const file = semuaGambar(data as BerisiGambar);
  if (!error && file.length) await supabase.storage.from("banners").remove(file);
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
