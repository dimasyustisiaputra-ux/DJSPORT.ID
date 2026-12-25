import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug } from "@/lib/catalog";
import { ProductView } from "@/components/product-view";
import { getSiteSettings } from "@/lib/settings";
import { getAddonsForProduct } from "@/lib/addons";

export async function generateMetadata({ params }: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Produk tidak ditemukan — DJSport" };
  const title = `${p.name} — DJSport`;
  const description = p.description?.replace(/\s+/g, " ").slice(0, 160) ?? `Harga dan detail ${p.name} di DJSport.`;
  // Foto asli bisa >2 MB, padahal WhatsApp hanya menampilkan thumbnail yang kecil (±300 KB).
  // Jadi pratinjau memakai versi yang diperkecil oleh pengecil gambar Next.js (±100 KB).
  const thumb = p.image ? (p.image.includes(".supabase.co/") ? `/_next/image?url=${encodeURIComponent(p.image)}&w=1080&q=75` : p.image) : null;
  return {
    title,
    description,
    alternates: { canonical: `/produk/${slug}` },
    openGraph: {
      title,
      description,
      url: `/produk/${slug}`,
      siteName: "DJSport",
      locale: "id_ID",
      type: "website",
      images: thumb ? [{ url: thumb, width: 1080, alt: p.name, type: "image/jpeg" }] : undefined,
    },
    twitter: { card: thumb ? "summary_large_image" : "summary", title, description, images: thumb ? [thumb] : undefined },
  };
}

async function Detail({ params }: Pick<PageProps<"/produk/[slug]">, "params">) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);
  if (!product) notFound();
  const addons = await getAddonsForProduct(product.id);
  return <ProductView product={product} settings={settings} addons={addons} />;
}

export default function ProdukPage({ params }: PageProps<"/produk/[slug]">) {
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-6xl px-4 pb-5 pt-2.5 md:py-12">
        <Link href="/#produk" className="text-sm text-muted hover:text-brand-orange">← Semua produk</Link>
        <div className="mt-2 md:mt-4">
          <Suspense
            fallback={
              <div className="grid gap-3 md:grid-cols-2 md:gap-12">
                <div className="aspect-[4/5] animate-pulse rounded-xl bg-brand-paper" />
                <div className="space-y-3">
                  <div className="h-10 w-3/4 animate-pulse rounded bg-brand-paper" />
                  <div className="h-8 w-1/3 animate-pulse rounded bg-brand-paper" />
                </div>
              </div>
            }
          >
            <Detail params={params} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
