import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePortalMember } from "@/lib/portal-access";
import { albumIdIsValid } from "@/lib/album-form";
import { AlbumForm } from "@/components/album-form";
import { updateAlbum } from "../../actions";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { client } = await requirePortalMember();
  const { id } = await params;
  if (!albumIdIsValid(id)) notFound();
  const { data: album, error } = await client.from("albums").select("id,title,event_date,event_time,location,description,updated_at,cover_path").eq("id",id).maybeSingle();
  if (error) throw new Error("No se pudo consultar el álbum.");
  if (!album) notFound();
  const preview = album.cover_path ? (await client.storage.from("album-covers").createSignedUrl(album.cover_path, 1800)).data?.signedUrl : undefined;
  return <div className="mx-auto max-w-2xl"><Link href={`/home-2/panel/albumes/${id}`} className="text-sm text-zinc-500 hover:text-orange-700">← Volver al álbum</Link><p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Datos de la cobertura</p><h1 className="mt-3 text-3xl font-bold">Editar álbum</h1><p className="mt-3 text-zinc-500">Actualiza los datos y guarda para volver al resumen de tu álbum.</p><AlbumForm preview={preview} action={updateAlbum.bind(null,id,album.updated_at,album.cover_path)} editing initial={{ values: { title: album.title, date: album.event_date || "", time: album.event_time?.slice(0,5) || "", location: album.location || "", description: album.description || "" } }} cancelHref={`/home-2/panel/albumes/${id}`} /></div>;
}
