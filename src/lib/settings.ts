import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { SiteSettings } from "@/lib/whatsapp";

export type { SiteSettings } from "@/lib/whatsapp";

/** Pengaturan situs (nomor WhatsApp sales, dll.). Hanya untuk kode server. */
async function _getSiteSettings(): Promise<SiteSettings> {
  const { data } = await createPublicClient()
    .from("site_settings")
    .select("whatsapp_number, whatsapp_greeting")
    .eq("id", true)
    .maybeSingle();
  return {
    whatsappNumber: data?.whatsapp_number ?? null,
    whatsappGreeting: data?.whatsapp_greeting ?? "Halo DJSport, saya tertarik dengan produk berikut:",
  };
}

/** Dibungkus cache() React: hanya diambil sekali per permintaan halaman. */
export const getSiteSettings = cache(_getSiteSettings);

/**
 * ID landing page Konvexa tujuan form pop-up data pengunjung (Admin → Pengaturan). null = pop-up tidak tampil.
 * Diambil terpisah dari pengaturan lain: bila kolomnya belum ada di database, situs tetap berjalan (pop-up mati).
 */
async function _getLeadKonvexaId(): Promise<string | null> {
  const { data, error } = await createPublicClient().from("site_settings").select("konvexa_lead_id").eq("id", true).maybeSingle();
  if (error) return null;
  return (data as { konvexa_lead_id: string | null } | null)?.konvexa_lead_id || null;
}
export const getLeadKonvexaId = cache(_getLeadKonvexaId);
