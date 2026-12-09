"use client";

import { useActionState } from "react";
import { simpanLeadKonvexa } from "@/app/admin/pengaturan/actions";
import { inputClass, Notice } from "@/components/admin/product-form";

/** Pilihan landing page Konvexa untuk form pop-up data pengunjung. */
export function LeadForm({ aktif, daftar }: { aktif: string | null; daftar: { id: string; nama: string }[] | null }) {
  const [state, action, pending] = useActionState(simpanLeadKonvexa, {});
  const adaDiDaftar = !aktif || daftar?.some((d) => d.id === aktif);
  return (
    <form action={action} className="space-y-4 rounded-xl border border-line bg-white p-5">
      <Notice state={state} />
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Kirim data pengunjung ke landing page Konvexa</span>
        {daftar ? (
          <select name="konvexa_lead_id" defaultValue={aktif ?? ""} className={inputClass}>
            <option value="">— Nonaktif (pop-up tidak tampil) —</option>
            {daftar.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nama}
              </option>
            ))}
            {!adaDiDaftar && aktif && <option value={aktif}>{aktif} (tidak ditemukan di Konvexa)</option>}
          </select>
        ) : (
          <>
            <input name="konvexa_lead_id" defaultValue={aktif ?? ""} placeholder="ID landing page Konvexa" className={inputClass} />
            <span className="mt-1 block text-xs text-brand-red">Daftar landing page Konvexa tidak bisa diambil saat ini, isi ID-nya manual.</span>
          </>
        )}
        <span className="mt-1 block text-xs text-muted">
          Bila dipilih, setiap pengunjung djsport.id wajib mengisi nama, nomor WhatsApp, dan kota sebelum melihat pricelist. Datanya masuk ke
          Inbox Konvexa sebagai lead dari landing page ini. Pengunjung yang sudah mengisi tidak ditanya lagi.
        </span>
      </label>
      <button disabled={pending} className="brand-gradient rounded-md px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {pending ? "Menyimpan…" : "Simpan"}
      </button>
    </form>
  );
}
