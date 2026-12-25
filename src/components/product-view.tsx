"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProductDetail } from "@/lib/catalog";
import { rentangHarga, rupiah } from "@/lib/format";
import { linkWhatsApp, type SiteSettings } from "@/lib/whatsapp";
import { tambahKeKeranjang } from "@/lib/cart";
import type { Addon } from "@/lib/addons";

const gridAddon = "grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5";

/** Kotak bergambar untuk add-on maupun jenis di dalamnya. `terbuka` diisi bila kotak ini membuka daftar jenis. */
function KartuAddon({
  nama,
  gambar,
  harga,
  keterangan,
  aktif,
  terbuka,
  onClick,
}: {
  nama: string;
  gambar: string | null;
  harga: string;
  keterangan?: string;
  aktif: boolean;
  terbuka?: boolean;
  onClick: () => void;
}) {
  const grup = terbuka !== undefined;
  return (
    <button type="button" onClick={onClick} aria-pressed={grup ? undefined : aktif} aria-expanded={terbuka} className="group flex flex-col text-left">
      <span
        className={`relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-brand-paper transition ${
          aktif ? "border-brand-orange ring-2 ring-brand-orange/30" : terbuka ? "border-brand-ink" : "border-line group-hover:border-brand-ink/40"
        }`}
      >
        {gambar ? (
          <Image src={gambar} alt="" fill sizes="(min-width: 1024px) 110px, 30vw" className="object-cover" />
        ) : (
          <span className="brand-gradient absolute inset-0 opacity-80" />
        )}
        {(aktif || !grup) && (
          <span
            className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 shadow ${
              aktif ? "border-brand-orange bg-brand-orange text-white" : "border-white bg-white/80 text-transparent"
            }`}
            aria-hidden
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        )}
      </span>
      <span className="mt-1.5 block text-xs font-semibold leading-tight">{nama}</span>
      {keterangan && (
        <span className="mt-0.5 flex items-center gap-1 text-xs leading-tight text-muted">
          {keterangan}
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${terbuka ? "rotate-180" : ""}`} aria-hidden>
            <path d="M5 9l7 7 7-7" />
          </svg>
        </span>
      )}
      <span className="block text-xs font-semibold text-brand-orange">{harga}</span>
    </button>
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
  const [addonTerbuka, setAddonTerbuka] = useState<string | null>(null);
  const grupTerbuka = addons.find((a) => a.id === addonTerbuka && a.pilihan.length);
  const addonTerpilih = addons
    .filter((a) => a.id in addonDipilih)
    .map((a) => {
      const jenis = a.pilihan.find((o) => o.id === addonDipilih[a.id]);
      return { name: jenis ? `${a.name}: ${jenis.name}` : a.name, price: (jenis ?? a).price };
    });
  const tambahan = addonTerpilih.reduce((t, a) => t + a.price, 0);
  /** Klik jenis lain = ganti; klik jenis yang sama = batal. */
  function toggleAddon(id: string, jenis = "") {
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
        ? ["", "Add On:", ...addonTerpilih.map((a) => `- ${a.name} (+${rupiah(a.price)})`), "", `Total: ${harga}`]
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
    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
      {/* Galeri */}
      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-brand-paper">
          {gambar ? (
            <Image src={gambar.url} alt={`${product.name}${warna ? ` — ${warna}` : ""}`} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority />
          ) : (
            <div className="brand-gradient absolute inset-0"><div className="brand-stripes absolute inset-0" /></div>
          )}
        </div>
        {foto.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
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

      {/* Info & pilihan */}
      <div>
        {product.category && (
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-brand-orange">{product.category.name}</p>
        )}
        <h1 className="mt-1 font-display text-3xl font-bold uppercase leading-tight md:text-4xl">{product.name}</h1>
        <p className="mt-3 text-2xl font-bold">{harga}</p>
        {tambahan > 0 && (
          <p className="mt-1 text-sm text-muted">
            Termasuk add-on <span className="font-semibold text-brand-orange">+{rupiah(tambahan)}</span>
          </p>
        )}

        {product.colors.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">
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
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">Ukuran</p>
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
          <p className="mt-6 rounded-md bg-brand-paper px-4 py-3 text-sm font-semibold">
            Stok sedang kosong. Tanyakan ketersediaan atau pre-order ke tim sales kami.
          </p>
        )}

        {(warnaBisaDipesan || settings.whatsappNumber) && (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {warnaBisaDipesan && (
                <button onClick={masukkanKeranjang} className="brand-gradient flex-1 rounded-md px-6 py-3 font-semibold text-white">
                  Tambah ke Keranjang
                </button>
              )}
              {settings.whatsappNumber && (
                <button
                  onClick={bukaWhatsApp}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-3 text-sm font-semibold sm:text-base ${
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
                className="flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-line px-3 py-3 text-sm font-semibold sm:gap-2 sm:px-4 sm:text-base hover:border-brand-ink"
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
            <p className="mt-3 text-xs text-muted">
              {warnaBisaDipesan
                ? "Pesan langsung lewat keranjang (tanpa daftar akun), atau tanyakan dulu ke tim sales lewat WhatsApp."
                : "Pilihan warna dan ukuran Anda akan otomatis tertulis di pesan untuk tim sales DJSport."}
            </p>
          </>
        )}

        {product.description && (
          <div className="mt-8 border-t border-line pt-6">
            <h2 className="mb-2 font-display text-lg font-bold uppercase">Deskripsi</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">{product.description}</p>
          </div>
        )}

        {addons.length > 0 && (
          <div className="mt-8 border-t border-line pt-6">
            <h2 className="mb-1 font-display text-lg font-bold uppercase">Add On</h2>
            <p className="mb-3 text-xs text-muted">Klik untuk menambahkan ke pesanan. Harga otomatis bertambah.</p>
            <div className={gridAddon}>
              {addons.map((a) => {
                const jenis = a.pilihan.find((o) => o.id === addonDipilih[a.id]);
                const hargaJenis = a.pilihan.map((o) => o.price);
                const termurah = Math.min(...hargaJenis);
                return (
                  <KartuAddon
                    key={a.id}
                    nama={a.name}
                    gambar={jenis?.image_url ?? a.image_url ?? a.pilihan[0]?.image_url ?? null}
                    harga={
                      jenis || !a.pilihan.length
                        ? `+${rupiah((jenis ?? a).price)}`
                        : `${termurah === Math.max(...hargaJenis) ? "" : "Mulai "}+${rupiah(termurah)}`
                    }
                    keterangan={a.pilihan.length ? (jenis?.name ?? `${a.pilihan.length} pilihan`) : undefined}
                    aktif={a.id in addonDipilih}
                    terbuka={a.pilihan.length ? addonTerbuka === a.id : undefined}
                    onClick={() => (a.pilihan.length ? setAddonTerbuka((t) => (t === a.id ? null : a.id)) : toggleAddon(a.id))}
                  />
                );
              })}
            </div>
            {grupTerbuka && (
              <div className="mt-4 rounded-xl border border-line bg-brand-paper p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">Pilih jenis {grupTerbuka.name}</p>
                  <button type="button" onClick={() => setAddonTerbuka(null)} className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-brand-ink">
                    Tutup
                  </button>
                </div>
                <div className={gridAddon}>
                  {grupTerbuka.pilihan.map((o) => (
                    <KartuAddon
                      key={o.id}
                      nama={o.name}
                      gambar={o.image_url}
                      harga={`+${rupiah(o.price)}`}
                      aktif={addonDipilih[grupTerbuka.id] === o.id}
                      onClick={() => toggleAddon(grupTerbuka.id, o.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
