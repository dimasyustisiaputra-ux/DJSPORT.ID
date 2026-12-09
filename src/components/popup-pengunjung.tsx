"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

/**
 * Pop-up wajib saat djsport.id dibuka: berisi landing page Konvexa (dipilih di Admin → Pengaturan),
 * dibuka dengan ?embed=1. Setelah pengunjung mengirim form, landing mengirim sinyal
 * postMessage {type:"konvexa-lead", status:"terkirim"} lalu pop-up ditutup. Sudah mengisi = diingat di browser.
 * (Lihat public/lead.html di repo KONVEXA.)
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

/** Alamat landing + utm_* dari halaman djsport.id yang sedang dibuka (supaya sumber iklan ikut tercatat di Konvexa). */
function alamatLanding(src: string) {
  const u = new URL(src);
  new URLSearchParams(window.location.search).forEach((v, k) => {
    if (k.startsWith("utm_") || k === "fbclid") u.searchParams.set(k, v);
  });
  return u.toString();
}

export function PopupPengunjung({ src }: { src: string }) {
  const pathname = usePathname();
  const sudah = useSyncExternalStore(langganan, sudahMengisi, () => true);
  const halamanBebas = pathname.startsWith("/admin") || pathname.startsWith("/masuk");
  const buka = !sudah && !halamanBebas;
  const asal = new URL(src).origin;

  useEffect(() => {
    if (!buka) return;
    // kunci gulir halaman selama pop-up terbuka
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // sinyal "form terkirim" dari landing Konvexa (hanya dari alamat Konvexa)
    function terima(e: MessageEvent) {
      if (e.origin !== asal) return;
      const d = e.data as { type?: string; status?: string } | null;
      if (d?.type === "konvexa-lead" && d.status === "terkirim") tandaiSudah();
    }
    window.addEventListener("message", terima);
    return () => {
      document.body.style.overflow = lama;
      window.removeEventListener("message", terima);
    };
  }, [buka, asal]);

  if (!buka) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-ink/60 p-2 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Isi data untuk melihat pricelist DJSPORT"
        className="relative h-[92dvh] w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl sm:h-[min(820px,92dvh)]"
      >
        {/* tampil sebentar sampai landing selesai dimuat (iframe menutupinya) */}
        <div aria-hidden className="absolute inset-0 grid place-items-center">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-brand-orange" />
        </div>
        <iframe src={alamatLanding(src)} title="Form data pengunjung DJSPORT" className="relative h-full w-full border-0" />
      </div>
    </div>
  );
}
