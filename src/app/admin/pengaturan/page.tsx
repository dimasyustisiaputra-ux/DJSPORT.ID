
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { SettingsForm } from "@/components/admin/settings-form";
import { LeadForm } from "@/components/admin/lead-form";
import { getKonvexaLeadList } from "@/lib/konvexa";

export const metadata: Metadata = { title: "Pengaturan — Admin DJSport" };

export default async function PengaturanPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, lead, daftar] = await Promise.all([
    supabase.from("site_settings").select("whatsapp_number, whatsapp_greeting").eq("id", true).maybeSingle(),
    // terpisah: kolom ini mungkin belum ada di database
    supabase.from("site_settings").select("konvexa_lead_id").eq("id", true).maybeSingle(),
    getKonvexaLeadList(),
  ]);
  return (
    <div>
      <h1 className="font-display text-3xl font-bold uppercase">Pengaturan</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Kontak tim sales yang dipakai di seluruh website.</p>
      <SettingsForm nomor={data?.whatsapp_number ?? null} greeting={data?.whatsapp_greeting ?? ""} />

      <h2 className="mb-1 mt-10 font-display text-xl font-bold uppercase">Form data pengunjung</h2>
      <p className="mb-4 text-sm text-muted">Pop-up landing page Konvexa saat website dibuka; data pengunjung masuk ke Konvexa.</p>
      <LeadForm aktif={(lead.data as { konvexa_lead_id: string | null } | null)?.konvexa_lead_id ?? null} daftar={daftar} />
    </div>
  );
}
