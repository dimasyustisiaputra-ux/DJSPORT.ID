"use client";

import Image from "next/image";
import Link from "next/link";
import type { ProductCard } from "@/lib/catalog";
import { rupiah } from "@/lib/format";
import { linkWhatsApp, type SiteSettings } from "@/lib/whatsapp";
import { EstimasiSelesai } from "@/components/estimasi-selesai";

/**
 * Tampilan "pricelist": produk sebagai kartu harga, masing-masing dengan tombol Hubungi Sales (WhatsApp).
 * Dipakai untuk kategori dengan tampilan "pricelist" (mis. Custom Jersey) yang hanya dijual lewat sales.
 */
type BannerGambar = { desktop: string | null; mobile: string | null };

/** Banner kategori dari admin (Kategori → Ubah). Tanpa gambar: banner desain brand dengan nama kategori. */
function BannerKategori({ title, banner }: { title: string; banner: BannerGambar }) {
  const hp = banner.mobile ?? banner.desktop;
  if (!banner.desktop && !hp) {
    return (
      <div aria-hidden className="brand-gradient relative grid aspect-[2/1] place-items-center overflow-hidden rounded-2xl sm:aspect-[3/1]">
        <div className="brand-stripes absolute inset-0" />
        <p className="relative px-4 text-center font-display text-3xl font-bold uppercase text-white tracking-tight sm:text-5xl">{title}</p>
      </div>
    );
  }
  return (
    <>
      {hp && (
        <div className={`relative overflow-hidden rounded-2xl bg-brand-paper sm:hidden ${banner.mobile ? "aspect-square" : "aspect-[3/1]"}`}>
          <Image src={hp} alt={title} fill sizes="100vw" className="object-cover" priority />
        </div>
      )}
      {banner.desktop && (
        <div className="relative hidden aspect-[3/1] overflow-hidden rounded-2xl bg-brand-paper sm:block">
          <Image src={banner.desktop} alt={title} fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" priority />
        </div>
      )}
    </>
  );
}

export function PricelistCards({
  products,
  title,
  banner,
  settings,
  subKategori = [],
  aktif,
}: {
  products: ProductCard[];
  title: string;
  banner: BannerGambar;
  settings: SiteSettings;
  /** Tombol sub-kategori di bawah banner */
  subKategori?: { id: string; name: string; slug: string }[];
  /** slug kategori yang sedang dibuka (tombolnya ditandai) */
  aktif?: string;
}) {
  /** Buka WhatsApp sales dengan pesan berisi produk kartu ini. */
  function hubungiSales(p: ProductCard) {
    if (!settings.whatsappNumber) return;
    const pesan = [
      settings.whatsappGreeting,
      "",
      `*${p.name}*`,
      `Harga: ${p.minPrice !== p.maxPrice ? "mulai " : ""}${rupiah(p.minPrice)}${p.satuan ? ` ${p.satuan}` : ""}`,
      "",
      window.location.origin + `/produk/${p.slug}`,
    ].join("\n");
    window.open(linkWhatsApp(settings.whatsappNumber, pesan), "_blank", "noopener");
  }

  return (
    <section className="relative isolate">
      {/* pendar lembut di belakang kartu agar efek kaca (glassy white) terlihat */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-[#f7f5f3] to-white" />
        <div className="absolute -left-16 top-[22%] h-80 w-80 rounded-full bg-brand-orange/25 blur-3xl" />
        <div className="absolute -right-16 top-[45%] h-96 w-96 rounded-full bg-slate-400/30 blur-3xl" />
        <div className="absolute -left-10 top-[70%] h-80 w-80 rounded-full bg-brand-red/15 blur-3xl" />
        <div className="absolute -right-10 top-[88%] h-72 w-72 rounded-full bg-brand-orange/20 blur-3xl" />
      </div>
      <div className="mx-auto max-w-3xl">
        <h1 className="sr-only">{title}</h1>
        <BannerKategori title={title} banner={banner} />
        <EstimasiSelesai />

        {subKategori.length > 0 && (
          // HP: satu baris, lebar tombol dibagi sesuai panjang tulisan (teks panjang turun 2 baris); bila tombol terlalu banyak bisa digeser.
          // Layar lebar: tombol biasa berjajar.
          <nav
            aria-label="Sub-kategori"
            className="mt-3 flex gap-1.5 overflow-x-auto sm:mt-4 sm:flex-wrap sm:gap-2 sm:overflow-visible"
          >
            {subKategori.map((s) => {
              const ini = s.slug === aktif;
              return (
                <Link
                  key={s.id}
                  href={`/kategori/${s.slug}`}
                  aria-current={ini ? "page" : undefined}
                  className={`flex flex-auto items-center justify-center rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium leading-tight sm:flex-none sm:rounded-full sm:px-4 sm:text-sm ${
                    s.name.length <= 10 ? "whitespace-nowrap" : "min-w-16"
                  } ${
                    ini ? "border-brand-ink bg-brand-ink text-white" : "glass-card hover:border-brand-ink"
                  }`}
                >
                  {s.name}
                </Link>
              );
            })}
          </nav>
        )}

        {products.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-line p-10 text-center">
            <p className="font-display text-xl font-bold uppercase">Pricelist segera hadir</p>
            <p className="mt-1 text-sm text-muted">Daftar harga {title} sedang disiapkan. Hubungi tim sales kami lewat WhatsApp.</p>
          </div>
        )}

        <ul aria-label={`Daftar harga ${title}`} className="mt-3 space-y-2 sm:mt-4 sm:space-y-3" hidden={products.length === 0}>
          {products.map((p, i) => {
            const diskon = p.hargaCoret !== null && p.hargaCoret > p.minPrice;
            return (
              // Seluruh kartu bisa diklik ke halaman detail: tautan nama produk direntangkan menutupi kartu (after:inset-0),
              // tombol di dalam kartu diberi z-10 agar tetap bisa diklik sendiri.
              <li
                key={p.id}
                className="glass-card glass-card-hover group relative grid grid-cols-[38%_1fr] gap-3 rounded-2xl p-3 transition-shadow sm:grid-cols-[200px_1fr] sm:gap-5 sm:p-4"
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-white/70 ring-1 ring-black/5 sm:row-span-2">
                  {p.image ? (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 200px, 40vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      priority={i < 2}
                    />
                  ) : (
                    <div className="brand-gradient absolute inset-0"><div className="brand-stripes absolute inset-0" /></div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 className="text-base font-bold leading-tight sm:text-2xl">
                      <Link href={`/produk/${p.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-brand-orange">
                        {p.name}
                      </Link>
                    </h2>
                    {p.label && (
                      <span className="brand-gradient rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{p.label}</span>
                    )}
                  </div>

                  {diskon && (
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:mt-2 sm:gap-2">
                      {/* persen diskon dibulatkan ke bawah, tanpa angka di belakang koma */}
                      <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-brand-red sm:px-2 sm:text-sm">
                        Disc {Math.floor(((p.hargaCoret! - p.minPrice) / p.hargaCoret!) * 100)}%
                      </span>
                      <span className="text-xs text-muted line-through sm:text-base">{rupiah(p.hargaCoret!)}</span>
                    </p>
                  )}
                  <p className={`flex flex-wrap items-baseline gap-x-1.5 ${diskon ? "mt-0.5" : "mt-1.5 sm:mt-2"}`}>
                    {p.minPrice !== p.maxPrice && <span className="text-xs text-muted">mulai</span>}
                    <span className="whitespace-nowrap text-xl font-bold leading-tight sm:text-3xl">{rupiah(p.minPrice)}</span>
                    {p.satuan && <span className="text-[11px] font-medium text-muted sm:text-sm">{p.satuan}</span>}
                  </p>

                  {p.poin.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-[11px] leading-snug text-muted sm:mt-3 sm:text-sm">
                      {p.poin.map((b) => (
                        <li key={b}>+ {b}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* tombol: di HP selebar kartu, di layar lebar di kolom kanan bawah */}
                <div className="relative z-10 col-span-2 grid grid-cols-2 gap-2 self-end sm:col-span-1 sm:col-start-2 sm:flex sm:flex-wrap">
                  <Link
                    href={`/produk/${p.slug}`}
                    tabIndex={-1}
                    aria-hidden
                    className="flex items-center justify-center whitespace-nowrap rounded-lg bg-brand-orange px-3 py-2 text-xs font-bold sm:px-4 sm:py-2.5 sm:text-sm text-white transition hover:bg-brand-red"
                  >
                    Selengkapnya
                  </Link>
                  {settings.whatsappNumber && (
                    <button
                      type="button"
                      onClick={() => hubungiSales(p)}
                      aria-label={`Hubungi sales tentang ${p.name} lewat WhatsApp`}
                      className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm text-white transition hover:bg-[#1ebe5a]"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" />
                      </svg>
                      Hubungi Sales
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 text-center text-xs text-muted">Harga dapat berubah sesuai desain, bahan, dan jumlah pesanan.</p>
      </div>
    </section>
  );
}
