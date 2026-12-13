/**
 * Kompresi foto di browser sebelum diunggah ke Supabase Storage.
 * Tujuannya menghemat bandwidth (cached egress): foto asli 2–3 MB dari HP/kamera
 * diperkecil menjadi ±100–300 KB tanpa perbedaan yang terlihat di web.
 *
 * - Tidak pernah memperbesar foto yang sudah kecil.
 * - Orientasi EXIF ikut diterapkan (createImageBitmap "from-image"), jadi foto HP tidak miring.
 * - PNG yang punya bagian transparan tetap PNG (cukup di-resize); selain itu menjadi JPEG.
 */

export type OpsiKompres = {
  /** batas sisi terpanjang (px) */
  sisiMaks?: number;
  /** batas lebar (px) */
  lebarMaks?: number;
};

export type HasilKompres = { file: Blob; ext: "jpg" | "png"; contentType: "image/jpeg" | "image/png" };

/** Batas untuk foto produk: sisi terpanjang 1600 px */
export const FOTO_PRODUK: OpsiKompres = { sisiMaks: 1600 };
/** Batas untuk banner/gambar lain di bucket banners: lebar 1920 px */
export const FOTO_BANNER: OpsiKompres = { lebarMaks: 1920 };

const TARGET_BYTE = 300 * 1024;
const KUALITAS_AWAL = 0.8;
const KUALITAS_MIN = 0.6;

async function muatGambar(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // jatuh ke <img> di bawah
    }
  }
  // Browser modern menerapkan orientasi EXIF pada <img> secara bawaan.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function keBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Browser gagal memproses foto."))), type, quality),
  );
}

function adaTransparan(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

export async function kompresFoto(file: File, opsi: OpsiKompres): Promise<HasilKompres> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} bukan file gambar.`);
  let gambar: ImageBitmap | HTMLImageElement;
  try {
    gambar = await muatGambar(file);
  } catch {
    throw new Error(`${file.name} tidak bisa dibaca sebagai gambar.`);
  }
  const w0 = gambar.width;
  const h0 = gambar.height;
  let skala = 1;
  if (opsi.sisiMaks) skala = Math.min(skala, opsi.sisiMaks / Math.max(w0, h0));
  if (opsi.lebarMaks) skala = Math.min(skala, opsi.lebarMaks / w0);
  const w = Math.max(1, Math.round(w0 * skala));
  const h = Math.max(1, Math.round(h0 * skala));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: file.type === "image/png" });
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan foto.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(gambar, 0, 0, w, h);
  if ("close" in gambar) gambar.close();

  if (file.type === "image/png" && adaTransparan(ctx, w, h)) {
    const png = await keBlob(canvas, "image/png");
    // PNG transparan yang tidak perlu di-resize: pakai yang lebih kecil
    const hasil = skala === 1 && file.size < png.size ? file : png;
    return { file: hasil, ext: "png", contentType: "image/png" };
  }

  // JPEG tidak punya transparansi: alas putih supaya area transparan tidak jadi hitam
  if (file.type !== "image/jpeg") {
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
  }

  let q = KUALITAS_AWAL;
  let blob = await keBlob(canvas, "image/jpeg", q);
  while (blob.size > TARGET_BYTE && q > KUALITAS_MIN + 1e-9) {
    q = Math.max(KUALITAS_MIN, q - 0.05);
    blob = await keBlob(canvas, "image/jpeg", q);
  }
  // JPEG asli yang sudah kecil dan tidak di-resize: jangan sampai hasilnya malah lebih besar
  if (file.type === "image/jpeg" && skala === 1 && file.size <= blob.size) blob = file;
  return { file: blob, ext: "jpg", contentType: "image/jpeg" };
}
