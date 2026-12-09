import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { PopupPengunjung } from "@/components/popup-pengunjung";
import { getLeadKonvexaId } from "@/lib/settings";
import { alamatLandingKonvexa } from "@/lib/konvexa";

// Satu font untuk seluruh situs. Poppins tidak punya versi "variable",
// jadi ketebalan yang dipakai disebutkan satu per satu (800 untuk judul besar).
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

// Semua halaman dirender saat dibuka, sehingga perubahan dari halaman admin langsung tampil.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Alamat utama untuk tautan & gambar pratinjau (thumbnail) saat link dibagikan
  metadataBase: new URL("https://djsport.id"),
  openGraph: { siteName: "DJSport", locale: "id_ID", type: "website" },
  title: "DJSport — Perlengkapan Olahraga",
  description: "Katalog dan pricelist perlengkapan olahraga DJSport. Hubungi tim sales kami via WhatsApp untuk pemesanan.",
  icons: { icon: "/brand/logo.png" },
};

/** Pop-up landing page Konvexa: hanya tampil bila landing sudah dipilih di Admin → Pengaturan. */
async function PopupData() {
  const id = await getLeadKonvexaId();
  const src = id ? alamatLandingKonvexa(id) : null;
  return src ? <PopupPengunjung src={src} /> : null;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <SiteHeader />
        {children}
        <SiteFooter />
        <Suspense fallback={null}>
          <PopupData />
        </Suspense>
      </body>
    </html>
  );
}
