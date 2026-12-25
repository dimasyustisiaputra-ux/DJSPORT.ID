/**
 * Mewarnai gambar add-on (gambar garis abu-abu + aksen oranye) mengikuti warna mock up produk.
 * Warna diambil dari foto produk di browser; gambar add-on di Storage tidak diubah.
 */
export type Rgb = [number, number, number];
export type PaletMockup = { badan: Rgb; lengan: Rgb; kerah: Rgb; aksen: Rgb };

type Piksel = { data: Uint8ClampedArray | Uint8Array; width: number; height: number };

const ORANYE: Rgb = [252, 84, 48];
const campur = (a: Rgb, b: Rgb, n: number) => a.map((x, i) => Math.round(x + (b[i] - x) * n)) as Rgb;
const terang = ([r, g, b]: Rgb) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** Warna terbanyak di satu area gambar (batas 0–1), rata-rata dari kelompok warnanya. */
function dominan({ data, width, height }: Piksel, x0: number, x1: number, y0: number, y1: number): Rgb {
  const kelompok = new Map<string, [number, number, number, number]>();
  for (let y = Math.floor(y0 * height); y < y1 * height; y++) {
    for (let x = Math.floor(x0 * width); x < x1 * width; x++) {
      const i = (y * width + x) * 4;
      const kunci = `${data[i] >> 5},${data[i + 1] >> 5},${data[i + 2] >> 5}`;
      const k = kelompok.get(kunci) ?? [0, 0, 0, 0];
      k[0] += data[i];
      k[1] += data[i + 1];
      k[2] += data[i + 2];
      k[3]++;
      kelompok.set(kunci, k);
    }
  }
  const [r, g, b, n] = [...kelompok.values()].sort((a, c) => c[3] - a[3])[0];
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

const oranye = (r: number, g: number, b: number) => r > 170 && r - b > 60 && r - g > 45;

/** Palet dari foto produk (RGBA): badan dari area dada, kerah dari celana bila kontras. */
export function paletDariFoto(foto: Piksel): PaletMockup {
  const badan = dominan(foto, 0.36, 0.66, 0.22, 0.6);
  const bawah = dominan(foto, 0.34, 0.66, 0.76, 0.9);
  const gelap = campur(badan, [0, 0, 0], 0.6);
  const kerah = terang(badan) - terang(bawah) > 0.25 ? bawah : gelap;
  let n = 0;
  for (let i = 0; i < foto.data.length; i += 4) if (oranye(foto.data[i], foto.data[i + 1], foto.data[i + 2])) n++;
  // Aksen oranye bila mock up memang memakainya, selain itu warna badan versi terang
  const aksen = n / (foto.width * foto.height) > 0.001 ? ORANYE : campur(badan, [255, 255, 255], 0.65);
  return { badan, lengan: campur(badan, terang(badan) > 0.5 ? kerah : [255, 255, 255], terang(badan) > 0.5 ? 0.25 : 0.12), kerah, aksen };
}

/** Benar bila gambar memakai gaya template (abu-abu rata + oranye); foto biasa tidak ikut diwarnai. */
export function gambarTemplate({ data, width, height }: Piksel): boolean {
  let abu = 0;
  let berwarna = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (Math.max(r, g, b) - Math.min(r, g, b) < 14) {
      if (Math.abs(g - 179) < 8 || Math.abs(g - 129) < 8) abu++;
    } else if (!(r > g && g >= b - 12)) berwarna++;
  }
  const total = width * height;
  return abu / total > 0.25 && berwarna / total < 0.02;
}

/**
 * Tabel feComponentTransfer per kanal, langkah 0,025. Tingkat abu-abu template:
 * 0 kerah/garis, 0,2 rib kerah, 0,5 lengan, 0,7 badan, 0,8 bagian dalam, 1 latar & logo.
 * Tiap tingkat dibuat agak lebar supaya tepi garis yang dipertajam saat gambar dikecilkan tidak jadi putih.
 */
export function tabelWarna(p: PaletMockup): [string, string, string] {
  const rib = campur(p.kerah, [255, 255, 255], 0.18);
  const dalam = campur(p.badan, [255, 255, 255], 0.72);
  const putih: Rgb = [255, 255, 255];
  const isi = (w: Rgb, n: number) => Array<Rgb>(n).fill(w);
  const t = [...isi(p.kerah, 5), ...isi(rib, 9), ...isi(p.lengan, 10), ...isi(p.badan, 7), ...isi(dalam, 5), campur(dalam, putih, 0.6), ...isi(putih, 4)];
  return [0, 1, 2].map((k) => t.map((w) => (w[k] / 255).toFixed(3)).join(" ")) as [string, string, string];
}
