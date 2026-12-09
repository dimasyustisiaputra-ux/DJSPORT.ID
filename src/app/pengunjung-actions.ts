"use server";

import { headers } from "next/headers";
import { kirimLeadKeKonvexa } from "@/lib/konvexa";
import { getLeadKonvexaId } from "@/lib/settings";

export type HasilDataPengunjung = { ok: true } | { ok: false; pesan: string; kolom?: "nama" | "wa" | "kota" };

/** Form pop-up data pengunjung: diteruskan ke Konvexa sebagai lead (landing page yang dipilih di Admin → Pengaturan). */
export async function kirimDataPengunjung(input: {
  nama: string;
  wa: string;
  kota: string;
  url: string;
  utm: Record<string, string>;
}): Promise<HasilDataPengunjung> {
  const nama = String(input.nama || "").trim().slice(0, 80);
  // Nomor diketik setelah "+62": buang 0 / 62 di depan bila pengunjung tetap mengetiknya
  let wa = String(input.wa || "").replace(/\D/g, "");
  if (wa.startsWith("62")) wa = wa.slice(2);
  if (wa.startsWith("0")) wa = wa.slice(1);
  wa = "62" + wa;
  const kota = String(input.kota || "").trim().slice(0, 80);
  if (!nama) return { ok: false, pesan: "Isi nama Anda.", kolom: "nama" };
  if (wa.length < 10 || wa.length > 15 || wa[2] !== "8") return { ok: false, pesan: "Nomor WhatsApp tidak valid. Contoh: 812 3456 7890.", kolom: "wa" };
  if (!kota) return { ok: false, pesan: "Isi kota / kabupaten Anda.", kolom: "kota" };

  const leadId = await getLeadKonvexaId();
  if (!leadId) return { ok: true }; // pop-up dimatikan dari admin di tengah jalan: jangan halangi pengunjung

  const h = await headers();
  const ip = h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  const utm: Record<string, string> = {};
  for (const k of ["source", "medium", "campaign", "content", "term"]) {
    const v = input.utm?.[k];
    if (typeof v === "string" && v) utm[k] = v.slice(0, 120);
  }
  const url = String(input.url || "").slice(0, 300);
  const hasil = await kirimLeadKeKonvexa(
    leadId,
    { nama, wa, kota, pesan: `Mengisi data di website djsport.id${url ? `\n${url}` : ""}`, url, utm },
    ip,
  );
  return hasil.ok ? { ok: true } : { ok: false, pesan: hasil.pesan };
}
