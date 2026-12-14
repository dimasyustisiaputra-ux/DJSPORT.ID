// Worker utama djsport.id (lihat "main" di wrangler.jsonc).
// Membungkus worker buatan OpenNext (.open-next/worker.js) dengan satu tambahan: cache untuk /_next/image.
//
// Kenapa: bawaan OpenNext mengirim foto Supabase lewat /_next/image TANPA header cache. Akibatnya setiap
// pengunjung × setiap foto = satu kali ambil file dari Supabase (dihitung "Cached Egress", kuota gratis 5 GB)
// + satu kali transformasi Cloudflare Images. Dengan cache ini, hasilnya disimpan di cache Cloudflare per
// data center, jadi Supabase hanya diminta sekali per foto per ukuran, bukan sekali per pengunjung.
//
// Aman di-cache lama karena nama file foto berupa UUID dan file baru selalu mendapat nama baru.

// .open-next/worker.js dibuat saat build oleh opennextjs-cloudflare
import handler from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const CACHE_EDGE = 60 * 60 * 24 * 30; // simpan di cache Cloudflare 30 hari
const CACHE_BROWSER = 60 * 60 * 24 * 7; // simpan di browser pengunjung 7 hari

/** Format keluaran /_next/image bergantung header Accept (WebP bila didukung; AVIF tidak diaktifkan di next.config), jadi masuk ke kunci cache. */
function formatDariAccept(accept) {
  if (/image\/webp/.test(accept)) return "webp";
  return "asli";
}

async function gambarDenganCache(request, env, ctx) {
  const url = new URL(request.url);
  const kunci = new URL(url);
  kunci.searchParams.set("__fmt", formatDariAccept(request.headers.get("Accept") || ""));
  const kunciReq = new Request(kunci.toString(), { method: "GET" });
  const cache = caches.default;

  const tersimpan = await cache.match(kunciReq);
  if (tersimpan) {
    // header untuk pengunjung sama seperti saat pertama diambil (bukan masa simpan cache Cloudflare)
    const r = new Response(tersimpan.body, tersimpan);
    r.headers.set("Cache-Control", `public, max-age=${CACHE_BROWSER}`);
    r.headers.set("Vary", "Accept");
    return r;
  }

  const res = await handler.fetch(request, env, ctx);
  if (res.status !== 200 || !(res.headers.get("Content-Type") || "").startsWith("image/")) return res;

  // Untuk pengunjung: boleh disimpan browser 7 hari.
  const keluar = new Response(res.body, res);
  if (!keluar.headers.has("Cache-Control")) keluar.headers.set("Cache-Control", `public, max-age=${CACHE_BROWSER}`);
  // Untuk cache Cloudflare: simpan 30 hari. Kunci sudah memuat format, jadi Vary tidak diperlukan
  // (cache Cloudflare tidak mendukung Vary: Accept).
  const simpan = keluar.clone();
  const h = new Headers(simpan.headers);
  h.set("Cache-Control", `public, max-age=${CACHE_EDGE}`);
  h.delete("Vary");
  ctx.waitUntil(cache.put(kunciReq, new Response(simpan.body, { status: 200, headers: h })));
  return keluar;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/_next/image") {
      return gambarDenganCache(request, env, ctx);
    }
    return handler.fetch(request, env, ctx);
  },
};
