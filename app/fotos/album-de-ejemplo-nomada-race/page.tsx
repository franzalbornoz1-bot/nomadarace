import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPhotoPreviews } from "@/components/public-photo-previews";
import { publicPhotoIds } from "@/lib/photo-pilot";
import { publicPhotoAlbum } from "@/lib/public-photo-album";
import { mercadoPagoTest, testPhotoPrice } from "@/lib/mercado-pago-test";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Álbum de ejemplo — Nómada Race",
  robots: { index: false, follow: false },
};

export default async function PublicAlbumPage() {
  const album = publicPhotoAlbum();
  if (!album) notFound();
  let ids: string[] | null;
  try {
    ids = await publicPhotoIds(album.pilot);
  } catch {
    ids = null;
  }
  return <main className="min-h-screen bg-white">
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
        <Link href="/" aria-label="Inicio de Nómada Race"><img src="/nomada-race-wordmark-day.png" alt="Nómada Race" className="h-9 w-auto" /></Link>
        <Link href="/" className="text-sm font-bold text-zinc-700 hover:text-orange-700">← Volver al inicio</Link>
      </div>
    </header>
    <section className="mx-auto max-w-6xl px-3 pb-32 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-8 text-center"><p className="text-xs font-black uppercase tracking-widest text-orange-700">Fotos de la carrera</p>
      <h1 className="mt-3 text-2xl font-black tracking-tight text-zinc-950 sm:text-4xl">{album.title}</h1>
      <p className="mt-3 text-sm text-zinc-600">{ids && <strong>{ids.length === 1 ? "1 foto" : ids.length.toLocaleString("es-CL") + " fotos"} · </strong>}Vistas previas con marca de agua</p></div>
      {ids === null ? <p role="alert" className="rounded-xl bg-white p-5 text-zinc-700">La galería está temporalmente no disponible. Vuelve a intentarlo en un momento.</p> :
        ids.length === 0 ? <p className="rounded-xl bg-white p-5 text-zinc-700">Todavía no hay fotos en este álbum.</p> :
        <PublicPhotoPreviews sources={ids.map(id => `${album.href}/imagen/${id}`)} price={testPhotoPrice()} checkoutReady={Boolean(mercadoPagoTest())} />}
    </section>
  </main>;
}
