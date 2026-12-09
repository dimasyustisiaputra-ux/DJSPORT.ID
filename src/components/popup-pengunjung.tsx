"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { kirimDataPengunjung } from "@/app/pengunjung-actions";
import { KOTA_ID } from "@/lib/kota-id";

/**
 * Pop-up wajib "isi data dulu" saat djsport.id dibuka. Data dikirim ke Konvexa sebagai lead
 * (landing page yang dipilih di Admin → Pengaturan). Sudah mengisi = diingat di browser, tidak ditanya lagi.
 */
const KUNCI = "djs_data_pengunjung";

// Status "sudah mengisi" dibaca dari localStorage tanpa setState di effect.
// Di server (dan saat hidrasi awal) dianggap sudah mengisi, jadi pop-up baru muncul setelah halaman tampil.
const pendengar = new Set<() => void>();
function langganan(cb: () => void) {
  pendengar.add(cb);
  return () => pendengar.delete(cb);
}
function sudahMengisi() {
  try {
    return localStorage.getItem(KUNCI) !== null;
  } catch {
    return true; // penyimpanan diblokir: jangan kunci pengunjung
  }
}
function tandaiSudah() {
  try {
    localStorage.setItem(KUNCI, String(Date.now()));
  } catch {
    // abaikan
  }
  pendengar.forEach((cb) => cb());
}

// kecocokan kota: abaikan huruf besar/kecil, awalan Kab./Kota
const inti = (s: string) => s.toLowerCase().replace(/^(kab\.?|kabupaten|kota)\s+/, "").trim();

function IkonOrang() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5Z" />
    </svg>
  );
}
function IkonLokasi() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
    </svg>
  );
}

export function PopupPengunjung() {
  const pathname = usePathname();
  const sudah = useSyncExternalStore(langganan, sudahMengisi, () => true);
  const halamanBebas = pathname.startsWith("/admin") || pathname.startsWith("/masuk");
  const buka = !sudah && !halamanBebas;

  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [kota, setKota] = useState("");
  const [saranBuka, setSaranBuka] = useState(false);
  const [kirim, setKirim] = useState(false);
  const [galat, setGalat] = useState<{ pesan: string; kolom?: string } | null>(null);
  const namaRef = useRef<HTMLInputElement>(null);
  const waRef = useRef<HTMLInputElement>(null);
  const kotaRef = useRef<HTMLInputElement>(null);

  // kunci gulir halaman selama pop-up terbuka
  useEffect(() => {
    if (!buka) return;
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    namaRef.current?.focus();
    return () => {
      document.body.style.overflow = lama;
    };
  }, [buka]);

  const saran = useMemo(() => {
    const q = inti(kota);
    if (!q) return KOTA_ID.slice(0, 0);
    const awal = KOTA_ID.filter((k) => inti(k).startsWith(q));
    const isi = KOTA_ID.filter((k) => !inti(k).startsWith(q) && k.toLowerCase().includes(q));
    return [...awal, ...isi].slice(0, 6);
  }, [kota]);

  if (!buka) return null;

  const waAngka = wa.replace(/\D/g, "");
  const lengkap = nama.trim() !== "" && waAngka.length >= 8 && kota.trim() !== "";

  async function kirimForm(e: React.FormEvent) {
    e.preventDefault();
    if (kirim) return;
    setGalat(null);
    if (!nama.trim()) return (setGalat({ pesan: "Isi nama Anda.", kolom: "nama" }), namaRef.current?.focus());
    if (waAngka.length < 8) return (setGalat({ pesan: "Isi nomor WhatsApp Anda.", kolom: "wa" }), waRef.current?.focus());
    if (!kota.trim()) return (setGalat({ pesan: "Isi kota / kabupaten Anda.", kolom: "kota" }), kotaRef.current?.focus());
    setKirim(true);
    const qs = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const k of ["source", "medium", "campaign", "content", "term"]) {
      const v = qs.get(`utm_${k}`);
      if (v) utm[k] = v;
    }
    const hasil = await kirimDataPengunjung({ nama, wa, kota, url: window.location.href.split("#")[0], utm }).catch(() => ({
      ok: false as const,
      pesan: "Koneksi bermasalah. Coba lagi.",
    }));
    setKirim(false);
    if (hasil.ok) return tandaiSudah();
    setGalat({ pesan: hasil.pesan, kolom: "kolom" in hasil ? hasil.kolom : undefined });
  }

  const kolomClass = (k: string) =>
    `flex h-14 items-center gap-3 rounded-2xl border bg-[#f4f3f1] px-4 transition focus-within:border-brand-orange focus-within:ring-2 focus-within:ring-brand-orange/25 ${
      galat?.kolom === k ? "border-brand-red" : "border-line"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-ink/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
      <form
        onSubmit={kirimForm}
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-judul"
        className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
      >
        <Image src="/brand/logo.png" alt="DJSPORT" width={56} height={56} className="mb-3 h-11 w-auto" />
        <h2 id="popup-judul" className="font-display text-xl font-bold uppercase leading-tight">
          Lihat pricelist DJSPORT
        </h2>
        <p className="mt-1 text-sm text-muted">Isi nama, nomor WhatsApp, dan kota supaya tim kami bisa langsung membalas.</p>

        <div className="mt-4 space-y-3">
          <label className={kolomClass("nama")}>
            <span className="text-muted">
              <IkonOrang />
            </span>
            <input
              ref={namaRef}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama"
              autoComplete="name"
              autoCapitalize="words"
              maxLength={80}
              aria-label="Nama"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            />
          </label>

          <label className={`${kolomClass("wa")} pl-2`}>
            <span className="rounded-xl bg-brand-orange/15 px-3 py-2 font-semibold text-brand-orange">+62</span>
            <input
              ref={waRef}
              value={wa}
              onChange={(e) => setWa(e.target.value.replace(/[^\d\s-]/g, ""))}
              placeholder="812 3456 7890"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={18}
              aria-label="Nomor WhatsApp, diawali +62"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            />
          </label>

          <div className="relative">
            <label className={kolomClass("kota")}>
              <span className="text-muted">
                <IkonLokasi />
              </span>
              <input
                ref={kotaRef}
                value={kota}
                onChange={(e) => {
                  setKota(e.target.value);
                  setSaranBuka(true);
                }}
                onFocus={() => setSaranBuka(true)}
                onBlur={() => setTimeout(() => setSaranBuka(false), 150)}
                placeholder="Kota / Kabupaten"
                autoComplete="off"
                autoCapitalize="words"
                maxLength={80}
                aria-label="Kota / Kabupaten"
                role="combobox"
                aria-controls="saran-kota"
                aria-autocomplete="list"
                aria-expanded={saranBuka && saran.length > 0}
                className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
              />
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 9l7 7 7-7" />
              </svg>
            </label>
            {saranBuka && saran.length > 0 && (
              <ul id="saran-kota" role="listbox" className="absolute inset-x-0 bottom-full z-10 mb-1 overflow-hidden rounded-2xl border border-line bg-white shadow-xl sm:bottom-auto sm:top-full sm:mb-0 sm:mt-1">
                {saran.map((k) => (
                  <li key={k} role="option" aria-selected={k === kota}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setKota(k);
                        setSaranBuka(false);
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm hover:bg-brand-paper"
                    >
                      {k}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {galat && (
          <p role="alert" className="mt-3 text-sm font-medium text-brand-red">
            {galat.pesan}
          </p>
        )}

        <button
          type="submit"
          disabled={kirim}
          className={`mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold transition ${
            lengkap ? "bg-[#25D366] text-white hover:bg-[#1ebe5a]" : "bg-[#e8e6e3] text-[#8a8784]"
          } disabled:opacity-70`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
          </svg>
          {kirim ? "Mengirim…" : "Lihat Pricelist Sekarang"}
        </button>
        <p className="mt-3 text-center text-[11px] text-muted">Data Anda hanya dipakai tim DJSPORT untuk menghubungi Anda.</p>
      </form>
    </div>
  );
}
