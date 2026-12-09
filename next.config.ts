import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Catatan: cacheComponents sengaja TIDAK dipakai. Fitur itu membuat halaman macet di runtime
  // Cloudflare Workers (OpenNext), tempat website ini di-hosting.
  images: {
    // Foto produk disimpan di Supabase Storage
    remotePatterns: [
      { protocol: "https", hostname: "xkpajughgxsrfbyjvddv.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
  // Beranda djsport.id langsung membuka pricelist Custom Jersey. Sementara (307), jadi mudah dikembalikan:
  // hapus aturan ini agar beranda lama (banner + semua produk, src/app/page.tsx) tampil lagi.
  async redirects() {
    return [
      { source: "/", destination: "/kategori/djsport-id-kategori-customjersey", permanent: false },
      // Link khusus iklan djsport.id/pricelist (mis. di balasan otomatis WhatsApp dari iklan Meta): pricelist + penanda iklan=1.
      // Hanya pengunjung bertanda iklan yang melihat pop-up form data (lihat components/popup-pengunjung.tsx).
      { source: "/pricelist", destination: "/kategori/djsport-id-kategori-customjersey?iklan=1", permanent: false },
      // nama lama, tetap berfungsi bila sudah terlanjur dipakai
      { source: "/iklan", destination: "/kategori/djsport-id-kategori-customjersey?iklan=1", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
