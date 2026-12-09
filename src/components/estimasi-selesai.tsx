/**
 * Kartu "Order hari ini selesai: …" di bawah banner pricelist.
 * Tanggal = hari ini (WIB) + LAMA_PENGERJAAN hari, jadi berganti sendiri setiap hari.
 */
const LAMA_PENGERJAAN = 20; // hari

function tanggalSelesai(): { tanggal: string; bulan: string; tahun: string } {
  // "Hari ini" mengikuti jam Indonesia (WIB), bukan jam server
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).split("-").map(Number);
  const selesai = new Date(Date.UTC(y, m - 1, d + LAMA_PENGERJAAN));
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...o }).format(selesai);
  return { tanggal: f({ day: "2-digit" }), bulan: f({ month: "long" }), tahun: f({ year: "numeric" }) };
}

function Petak({ isi, label, lebar }: { isi: string; label: string; lebar?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span
        suppressHydrationWarning
        className={`flex h-11 items-center justify-center rounded-lg bg-white/10 px-1.5 font-display font-bold tabular-nums text-white ring-1 ring-white/15 sm:h-14 sm:px-3 ${
          lebar ? "text-sm sm:min-w-32 sm:text-2xl" : "min-w-10 text-lg sm:min-w-16 sm:text-3xl"
        }`}
      >
        {isi}
      </span>
      <span className="mt-1 text-[9px] font-medium uppercase tracking-widest text-white/60 sm:text-[10px]">{label}</span>
    </div>
  );
}

export function EstimasiSelesai() {
  const { tanggal, bulan, tahun } = tanggalSelesai();
  return (
    <div className="relative mt-3 overflow-hidden rounded-2xl bg-brand-ink px-4 py-3 sm:mt-4 sm:px-6 sm:py-4">
      {/* aksen brand */}
      <div aria-hidden className="brand-gradient absolute inset-y-0 left-0 w-1.5" />
      <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-brand-orange/25 blur-3xl" />
      <div className="relative flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-orange sm:text-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            Estimasi
          </p>
          <p className="mt-0.5 whitespace-nowrap font-display text-[13px] font-bold uppercase leading-tight text-white sm:text-xl">
            Order hari ini
            <br />
            selesai
          </p>
        </div>
        <div className="flex shrink-0 items-start gap-1 sm:gap-2" aria-label={`Selesai ${tanggal} ${bulan} ${tahun}`}>
          <Petak isi={tanggal} label="Tgl" />
          <Petak isi={bulan} label="Bulan" lebar />
          <Petak isi={tahun} label="Tahun" lebar />
        </div>
      </div>
    </div>
  );
}
