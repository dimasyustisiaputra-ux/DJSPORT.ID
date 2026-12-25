"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import type { ProductDetail } from "@/lib/catalog";
import { rentangHarga, rupiah } from "@/lib/format";
import { linkWhatsApp, type SiteSettings } from "@/lib/whatsapp";
import { tambahKeKeranjang } from "@/lib/cart";
import type { Addon } from "@/lib/addons";
import { gambarTemplate, paletDariFoto, tabelWarna, type PaletMockup } from "@/lib/warna-mockup";

const hargaAddon = (harga: number) => (harga > 0 ? `+${rupiah(harga)}` : "Free");

/** Baca piksel gambar yang sudah tampil (diperkecil). null bila tidak bisa dibaca; warna asli tetap dipakai. */
function bacaPiksel(img: HTMLImageElement, width: number, height: number) {
  try {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx || !img.naturalWidth) return null;
    ctx.drawImage(img, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height);
  } catch {
    return null;
  }
}

/** Filter SVG: abu-abu template -> warna mock up, bagian oranye -> warna aksen. */
function FilterMockup({ id, palet }: { id: string; palet: PaletMockup }) {
  const [r, g, b] = tabelWarna(palet);
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {/* kanal biru = tingkat abu-abu (oranye terbaca gelap, lalu ditimpa aksen) */}
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 1 0 0  0 0 1 0 0  0 0 1 0 0  0 0 0 1 0" />
        <feComponentTransfer result="dasar">
          <feFuncR type="table" tableValues={r} />
          <feFuncG type="table" tableValues={g} />
          <feFuncB type="table" tableValues={b} />
        </feComponentTransfer>
        {/* merah dikurangi biru = bagian oranye */}
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 -1.3 0 -0.05" result="topeng" />
        <feFlood floodColor={`rgb(${palet.aksen.join(",")})`} />
        <feComposite in2="topeng" operator="in" result="aksen" />
        <feMerge>
          <feMergeNode in="dasar" />
          <feMergeNode in="aksen" />
        </feMerge>
      </filter>
    </svg>
  );
}

/** Gambar add-on; diwarnai mengikuti mock up bila memakai gaya template abu-abu. */
function GambarAddon({ src, filter }: { src: string; filter?: string }) {
  const [template, setTemplate] = useState(false);
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="(min-width: 768px) 112px, 25vw"
      className="object-cover"
      style={filter && template ? { filter } : undefined}
      onLoad={(e) => {
        const p = bacaPiksel(e.currentTarget, 64, 64);
        if (p) setTemplate(gambarTemplate(p));
      }}
    />
  );
}

/** Jumlah kotak add-on yang terlihat dalam satu baris; selebihnya digeser. */
const KOTAK_TERLIHAT = 4;

type ItemAddon = { id: string; name: string; price: number; image_url: string | null };

/** Satu baris add-on: 4 kotak terlihat, sisanya digeser dengan tombol panah (atau diusap di HP). */
function BarisAddon({ judul, items, satu, filter, aktif, onPilih }: { judul?: string; filter?: string; items: ItemAddon[]; satu?: boolean; aktif: (id: string) => boolean; onPilih: (id: string) => void }) {
  const rel = useRef<HTMLDivElement>(null);
  const [ujung, setUjung] = useState({ kiri: true, kanan: false });
  function cekUjung() {
    const el = rel.current;
    if (el) setUjung({ kiri: el.scrollLeft <= 4, kanan: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }
  function geser(arah: -1 | 1) {
    const el = rel.current;
    el?.scrollBy({ left: arah * el.clientWidth, behavior: "smooth" });
  }
  const terpilih = satu && items.find((o) => aktif(o.id));
  const panah = "absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-brand-ink shadow-md hover:border-brand-ink";

  return (
    // HP: 4 kotak memenuhi lebar layar; layar lebar: dibatasi supaya kotak tidak terlalu besar
    <div className="md:max-w-md">
      {judul && (
        <p className="mb-1 text-xs font-medium">
          {judul}
          {terpilih && <span className="font-semibold">: {terpilih.name}</span>}
        </p>
      )}
      <div className="relative">
        <div
          ref={rel}
          onScroll={cekUjung}
          className="-m-1 flex snap-x snap-mandatory scroll-px-1 gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((o) => {
            const dipilih = aktif(o.id);
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onPilih(o.id)}
                aria-pressed={dipilih}
                className="group flex w-[calc((100%-1.5rem)/4)] shrink-0 snap-start flex-col text-left"
              >
                <span
                  className={`relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-brand-paper transition ${
                    dipilih ? "border-brand-orange ring-2 ring-brand-orange/30" : "border-line group-hover:border-brand-ink/40"
                  }`}
                >
                  {o.image_url ? (
                    <GambarAddon src={o.image_url} filter={filter} />
                  ) : (
                    <span className="brand-gradient absolute inset-0 opacity-80" />
                  )}
                  <span
                    className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 shadow ${
                      dipilih ? "border-brand-orange bg-brand-orange text-white" : "border-white bg-white/80 text-transparent"
                    }`}
                    aria-hidden
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  {/* Tanpa latar: garis tepi putih tipis di huruf menjaga harga terbaca di gambar gelap maupun terang */}
                  <span className="absolute inset-x-0 bottom-0.5 text-center text-[11px] font-bold leading-tight text-brand-orange [paint-order:stroke] [-webkit-text-stroke:2px_white]">
                    {hargaAddon(o.price)}
                  </span>
                </span>
                <span className="mt-0.5 block text-[10px] font-medium leading-tight tracking-tighter md:mt-1 md:text-[11px] md:tracking-normal">{o.name}</span>
              </button>
            );
          })}
        </div>
        {items.length > KOTAK_TERLIHAT && (
          // Lapisan setinggi gambar (kotak pertama) supaya panah berada di tengah gambar, bukan di tengah teks
          <div className="pointer-events-none absolute inset-x-0 top-0">
            <div className="aspect-square w-[calc((100%-1.5rem)/4)]" />
            {!ujung.kiri && (
              <button type="button" onClick={() => geser(-1)} aria-label={`Pilihan ${judul ?? "add-on"} sebelumnya`} className={`${panah} pointer-events-auto -left-3`}>
                <Panah arah="kiri" />
              </button>
            )}
            {!ujung.kanan && (
              <button type="button" onClick={() => geser(1)} aria-label={`Pilihan ${judul ?? "add-on"} berikutnya`} className={`${panah} pointer-events-auto -right-3`}>
                <Panah arah="kanan" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Panah({ arah }: { arah: "kiri" | "kanan" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={arah === "kiri" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

export function ProductView({ product, settings, addons = [] }: { product: ProductDetail; settings: SiteSettings; addons?: Addon[] }) {
  // Produk tanpa pilihan warna memakai warna kosong ("") di variannya
  const [warna, setWarna] = useState<string>(
    product.colors.find((c) => product.variants.some((v) => v.color_name === c.name && v.stock > 0))?.name ?? product.colors[0]?.name ?? "",
  );
  const [ukuran, setUkuran] = useState<string | null>(null);
  const [fotoAktif, setFotoAktif] = useState(0);
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);
  const [disalin, setDisalin] = useState(false);
  // Add-on terpilih: id add-on -> id jenisnya ("" bila add-on tanpa jenis). Satu jenis per add-on.
  const [addonDipilih, setAddonDipilih] = useState<Record<string, string>>({});
  // Warna mock up (dari foto pertama) untuk mewarnai gambar add-on
  const idFilter = `mockup-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [palet, setPalet] = useState<PaletMockup | null>(null);
  const filterAddon = palet ? `url(#${idFilter})` : undefined;
  // Add-on berpilihan banyak (mis. Krah) punya baris sendiri; sisanya digabung di baris "Tambahan lain"
  const addonBerjenis = addons.filter((a) => a.pilihan.length > KOTAK_TERLIHAT);
  const addonLain = addons
    .filter((a) => a.pilihan.length <= KOTAK_TERLIHAT)
    .flatMap((a) =>
      a.pilihan.length
        ? a.pilihan.map((o) => ({ ...o, name: `${a.name} ${o.name}`, image_url: o.image_url ?? a.image_url, addonId: a.id, jenis: o.id }))
        : [{ id: a.id, name: a.name, price: a.price, image_url: a.image_url, addonId: a.id, jenis: "" }],
    );
  const addonTerpilih = addons
    .filter((a) => a.id in addonDipilih)
    .map((a) => {
      const jenis = a.pilihan.find((o) => o.id === addonDipilih[a.id]);
      return { name: jenis ? `${a.name}: ${jenis.name}` : a.name, price: (jenis ?? a).price };
    });
  const tambahan = addonTerpilih.reduce((t, a) => t + a.price, 0);
  /** Klik jenis lain = ganti; klik jenis yang sama = batal. */
  function toggleAddon(id: string, jenis: string) {
    setAddonDipilih((d) => {
      const { [id]: lama, ...sisa } = d;
      return lama === jenis ? sisa : { ...sisa, [id]: jenis };
    });
  }

  // Foto untuk warna terpilih (+ foto umum). Bila tidak ada, tampilkan semua.
  const foto = useMemo(() => {
    const cocok = product.images.filter((f) => !f.color_name || f.color_name === warna);
    return cocok.length ? cocok : product.images;
  }, [product.images, warna]);

  const varianUkuran = (size: string) => product.variants.find((v) => v.color_name === warna && v.size === size);
  // Produk tanpa ukuran: varian satu-satunya (ukuran kosong) langsung terpilih
  const terpilih = ukuran ? varianUkuran(ukuran) : product.sizes.length === 0 ? varianUkuran("") : undefined;

  function masukkanKeranjang() {
    if (!terpilih) return setPesan({ ok: false, teks: product.sizes.length ? "Pilih ukuran terlebih dahulu." : "Produk ini belum bisa dipesan." });
    if (!terpilih.dipesan) return setPesan({ ok: false, teks: "Warna ini dipesan lewat WhatsApp." });
    if (terpilih.stock <= 0) return setPesan({ ok: false, teks: "Stok ukuran ini habis." });
    tambahKeKeranjang(
      {
        key: terpilih.id,
        productId: product.id,
        slug: product.slug,
        nama: product.name,
        warna: terpilih.color_name,
        ukuran: terpilih.size,
        harga: terpilih.price,
        image: (product.images.find((f) => f.color_name === terpilih.color_name) ?? product.images[0])?.url ?? null,
      },
      1, // jumlah diatur di halaman keranjang
    );
    setPesan({ ok: true, teks: `${product.name}${terpilih.color_name ? ` (${terpilih.color_name}${terpilih.size ? `, ${terpilih.size}` : ""})` : terpilih.size ? ` (${terpilih.size})` : ""} masuk keranjang.` });
  }
  const warnaBisaDipesan = product.variants.some((v) => v.color_name === warna && v.dipesan);
  const hargaWarna = product.variants.filter((v) => v.color_name === warna).map((v) => v.price);
  // Harga yang tampil sudah termasuk add-on terpilih
  const harga = terpilih
    ? rupiah(terpilih.price + tambahan)
    : hargaWarna.length
      ? rentangHarga(Math.min(...hargaWarna) + tambahan, Math.max(...hargaWarna) + tambahan)
      : rentangHarga(product.minPrice + tambahan, product.maxPrice + tambahan);

  function pilihWarna(nama: string) {
    setWarna(nama);
    setFotoAktif(0);
    setPesan(null);
    // Pertahankan ukuran bila tersedia di warna baru
    if (ukuran) {
      const v = product.variants.find((x) => x.color_name === nama && x.size === ukuran);
      if (!v || v.stock === 0) setUkuran(null);
    }
  }

  /** Pesan WhatsApp berisi detail pilihan pengunjung; dibuat saat tombol diklik agar tautan produk akurat. */
  function bukaWhatsApp() {
    if (!settings.whatsappNumber) return;
    const baris = [
      settings.whatsappGreeting,
      "",
      `*${product.name}*`,
      warna ? `Warna: ${warna}` : null,
      product.sizes.length ? `Ukuran: ${terpilih?.size ?? "(belum dipilih)"}` : null,
      ...(addonTerpilih.length
        ? ["", "Add On:", ...addonTerpilih.map((a) => `- ${a.name} (${hargaAddon(a.price)})`), "", `Total: ${harga}`]
        : [`Harga: ${harga}`]),
      "",
      window.location.origin + `/produk/${product.slug}`,
    ].filter((b) => b !== null);
    window.open(linkWhatsApp(settings.whatsappNumber, baris.join("\n")), "_blank", "noopener");
  }

  /** Bagikan link produk: menu bagikan bawaan HP; di komputer, link disalin ke clipboard. */
  async function bagikan() {
    const url = window.location.origin + `/produk/${product.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: `${product.name} — DJSport`, url });
      } catch {
        // dibatalkan pengguna
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Salin link produk:", url);
      return;
    }
    setDisalin(true);
    setTimeout(() => setDisalin(false), 2000);
  }

  const gambar = foto[fotoAktif] ?? foto[0];

  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-12">
      {/* Galeri */}
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-paper">
          {gambar ? (
            <Image src={gambar.url} alt={`${product.name}${warna ? ` — ${warna}` : ""}`} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority
              onLoad={(e) => {
                if (!addons.length || gambar !== foto[0]) return;
                const p = bacaPiksel(e.currentTarget, 120, 150);
                if (p) setPalet(paletDariFoto(p));
              }}
            />
          ) : (
            <div className="brand-gradient absolute inset-0"><div className="brand-stripes absolute inset-0" /></div>
          )}
        </div>
        {foto.length > 1 && (
          <div className="mt-2 grid grid-cols-5 gap-1.5 md:mt-3 md:gap-2">
            {foto.map((f, i) => (
              <button
                key={f.url}
                onClick={() => setFotoAktif(i)}
                aria-label={`Foto ${i + 1}`}
                aria-current={i === fotoAktif}
                className={`relative aspect-[4/5] overflow-hidden rounded-md border-2 ${i === fotoAktif ? "border-brand-orange" : "border-transparent"}`}
              >
                <Image src={f.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Info & pilihan (min-w-0: slider add-on tidak boleh melebarkan halaman di HP) */}
      <div className="min-w-0">
        {product.category && (
          <p className="font-display text-xs font-semibold uppercase leading-tight tracking-[0.15em] text-brand-orange md:text-sm md:tracking-[0.2em]">{product.category.name}</p>
        )}
        <h1 className="mt-0.5 font-display text-2xl font-bold uppercase leading-tight md:mt-1 md:text-4xl">{product.name}</h1>
        <p className="mt-0.5 text-xl font-bold leading-tight md:mt-3 md:text-2xl">{harga}</p>
        {tambahan > 0 && (
          <p className="mt-0.5 text-xs text-muted md:mt-1 md:text-sm">
            Termasuk add-on <span className="font-semibold text-brand-orange">+{rupiah(tambahan)}</span>
          </p>
        )}

        {product.colors.length > 0 && (
          <div className="mt-3 md:mt-6">
            <p className="mb-1.5 text-sm font-medium md:mb-2">
              Warna: <span className="font-semibold">{warna}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => {
                const habis = !product.variants.some((v) => v.color_name === c.name && v.stock > 0);
                return (
                  <button
                    key={c.name}
                    onClick={() => pilihWarna(c.name)}
                    aria-pressed={warna === c.name}
                    title={habis ? `${c.name} (habis)` : c.name}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                      warna === c.name ? "border-brand-ink ring-1 ring-brand-ink" : "border-line hover:border-brand-ink"
                    } ${habis ? "opacity-50" : ""}`}
                  >
                    <span className="h-4 w-4 rounded-full border border-line" style={{ background: c.hex ?? "#e7e5e2" }} />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {product.sizes.length > 0 && (
          <div className="mt-3 md:mt-6">
            <p className="mb-1.5 text-sm font-medium md:mb-2">Ukuran</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const v = varianUkuran(s);
                const tidakAda = !v || v.stock === 0;
                return (
                  <button
                    key={s}
                    disabled={tidakAda}
                    onClick={() => {
                      setUkuran(s);
                      setPesan(null);
                    }}
                    aria-pressed={ukuran === s}
                    className={`min-w-12 rounded-md border px-3 py-2 text-sm font-semibold ${
                      ukuran === s ? "border-brand-ink bg-brand-ink text-white" : "border-line hover:border-brand-ink"
                    } disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:hover:border-line`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            {terpilih && terpilih.stock <= 5 && (
              <p className="mt-2 text-sm font-medium text-brand-red">Sisa {terpilih.stock} lagi</p>
            )}
          </div>
        )}

        {!product.inStock && (
          <p className="mt-3 rounded-md bg-brand-paper px-3 py-2 md:mt-6 md:px-4 md:py-3 text-sm font-semibold">
            Stok sedang kosong. Tanyakan ketersediaan atau pre-order ke tim sales kami.
          </p>
        )}

        {product.description && (
          <div className="mt-3 border-t border-line pt-2.5 md:mt-8 md:pt-6">
            <h2 className="mb-0.5 font-display text-base md:mb-2 md:text-lg font-bold uppercase">Deskripsi</h2>
            <p className="whitespace-pre-line text-[13px] leading-snug text-foreground/80 md:text-sm md:leading-relaxed">{product.description}</p>
          </div>
        )}

        {addons.length > 0 && (
          <div className="mt-3 border-t border-line pt-2.5 md:mt-6 md:pt-4">
            <h2 className="font-display text-base font-bold uppercase md:text-lg">Add On</h2>
            <p className="mb-1.5 text-[11px] leading-snug text-muted md:mb-2.5 md:text-xs">Klik untuk menambahkan. Harga otomatis bertambah.</p>
            {palet && <FilterMockup id={idFilter} palet={palet} />}
            <div className="space-y-2 md:space-y-3">
              {addonBerjenis.map((a) => (
                <BarisAddon
                  key={a.id}
                  judul={a.name}
                  satu
                  filter={filterAddon}
                  items={a.pilihan.map((o) => ({ ...o, image_url: o.image_url ?? a.image_url }))}
                  aktif={(id) => addonDipilih[a.id] === id}
                  onPilih={(id) => toggleAddon(a.id, id)}
                />
              ))}
              {addonLain.length > 0 && (
                <BarisAddon
                  judul={addonBerjenis.length ? "Tambahan lain" : undefined}
                  items={addonLain}
                  filter={filterAddon}
                  aktif={(id) => addonLain.some((o) => o.id === id && addonDipilih[o.addonId] === o.jenis)}
                  onPilih={(id) => {
                    const o = addonLain.find((x) => x.id === id);
                    if (o) toggleAddon(o.addonId, o.jenis);
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* Tombol pesan & bagikan: paling bawah, setelah add-on dipilih */}
        {(warnaBisaDipesan || settings.whatsappNumber) && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2 md:mt-6 md:gap-3">
              {warnaBisaDipesan && (
                <button onClick={masukkanKeranjang} className="brand-gradient flex-1 rounded-md px-6 py-2.5 font-semibold md:py-3 text-white">
                  Tambah ke Keranjang
                </button>
              )}
              {settings.whatsappNumber && (
                <button
                  onClick={bukaWhatsApp}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-semibold sm:text-base md:py-3 ${
                    warnaBisaDipesan ? "border border-[#25D366] text-[#128C4B] hover:bg-[#25D366]/10" : "bg-[#25D366] text-white hover:bg-[#1ebe5a]"
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
                  </svg>
                  {warnaBisaDipesan ? "Tanya Sales" : product.inStock ? "Pesan via WhatsApp" : "Tanya via WhatsApp"}
                </button>
              )}
              <button
                type="button"
                onClick={bagikan}
                aria-label="Bagikan link produk"
                className="flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-line px-3 py-2.5 text-sm font-semibold sm:gap-2 md:py-3 sm:px-4 sm:text-base hover:border-brand-ink"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  {/* panah teruskan (melengkung ke kanan) */}
                  <path d="M14 3.5 23 11.5 14 19.5v-4.8c-5.6 0-9.4 1.8-12.5 6.3 1.1-6.8 5-12.2 12.5-12.8z" />
                </svg>
                {disalin ? "Link disalin" : "Bagikan"}
              </button>
            </div>
            {pesan && (
              <div role="status" className={`mt-3 rounded-md px-3 py-2 text-sm ${pesan.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
                {pesan.teks}
                {pesan.ok && (
                  <Link href="/keranjang" className="ml-2 font-semibold underline">Lihat keranjang</Link>
                )}
              </div>
            )}
            {warnaBisaDipesan && (
              <p className="mt-1.5 text-[11px] leading-snug text-muted md:mt-3 md:text-xs">
                Pesan langsung lewat keranjang (tanpa daftar akun), atau tanyakan dulu ke tim sales lewat WhatsApp.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
