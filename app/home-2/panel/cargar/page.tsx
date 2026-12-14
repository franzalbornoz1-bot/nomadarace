import Link from "next/link";
import { redirect } from "next/navigation";
import { Upload, Check } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";
import { albumDate, albumIdIsValid } from "@/lib/album-form";
import { photoPilot } from "@/lib/photo-pilot";
import { PilotAlbumPhotos } from "@/components/pilot-album-photos";

export default async function Page({ searchParams }: { searchParams: Promise<{ album?: string }> }) {
  const { client } = await requirePortalMember();
  const { album: id } = await searchParams;
  if (!id) redirect("/home-2/panel/albumes?accion=cargar");
  if (!albumIdIsValid(id)) redirect("/home-2/panel/albumes?accion=cargar");
  const pilot = photoPilot(id);
  const { data: album, error } = await client.from("albums").select("id,title,event_date,event_time,location").eq("id",id).maybeSingle();
  return <div className="mx-auto max-w-4xl"><Link href="/home-2/panel/albumes?accion=cargar" className="text-sm text-zinc-500 hover:text-orange-700">← Elegir otro álbum</Link><p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Preparar carga · Paso 3 de 3</p><h1 className="mt-3 text-3xl font-bold">Cargar fotos nuevas</h1>
    {error ? <p role="alert" className="mt-6 rounded-xl border bg-white p-5">No pudimos consultar el álbum. Recarga la página para intentarlo nuevamente.</p> : !album ? <section className="mt-6 rounded-3xl border bg-white p-7"><h2 className="text-xl font-bold">Álbum no disponible</h2><p className="mt-3 text-zinc-500">Elige otro álbum para continuar.</p><Link href="/home-2/panel/albumes?accion=cargar" className="mt-5 inline-block font-semibold text-orange-700">Ver álbumes →</Link></section> : <>
      <section className="mt-7 rounded-3xl border bg-white p-7"><p className="flex items-center gap-2 text-sm font-semibold text-green-700"><Check size={17} aria-hidden="true" /> Álbum de destino seleccionado</p><h2 className="mt-4 break-words text-2xl font-bold">{album.title}</h2><p className="mt-2 text-zinc-500">{albumDate(album.event_date)}{album.event_time ? ` · ${album.event_time.slice(0,5)} h` : ""}{album.location ? ` · ${album.location}` : ""}</p><Link href={`/home-2/panel/albumes/${id}`} className="mt-4 inline-block text-sm font-semibold text-orange-700">Revisar o editar datos del álbum →</Link></section>
      {pilot ? <PilotAlbumPhotos pilot={pilot} upload /> : <section className="mt-5 rounded-3xl border border-dashed bg-white p-8 text-center"><Upload size={38} className="mx-auto text-zinc-400" aria-hidden="true" /><h2 className="mt-5 text-xl font-bold">La recepción de fotografías está pendiente de activación</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-500">Ya elegiste dónde guardar tus fotos. Falta conectar el almacenamiento privado antes de poder seleccionar y subir archivos. No se ha cargado ninguna fotografía.</p><p className="mt-4 text-xs text-zinc-400">Formatos previstos: JPG, JPEG, PNG y WebP.</p></section>}
      <Link href={`/home-2/panel/albumes/${id}`} className="mt-6 inline-block rounded-xl border border-zinc-300 bg-white px-5 py-3 font-semibold">Volver a mi álbum</Link>
    </>}
  </div>;
}
