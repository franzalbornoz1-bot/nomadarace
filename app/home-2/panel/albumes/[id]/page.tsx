import { redirect } from "next/navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FolderOpen, Pencil, Upload, Check, Images } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";
import { albumDate, albumIdIsValid } from "@/lib/album-form";
import { photoPilot } from "@/lib/photo-pilot";
import { PilotAlbumPhotos } from "@/components/pilot-album-photos";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ estado?: string; vista?: string }> }) {
  const { client, member } = await requirePortalMember();
  const { id } = await params;
  if (!albumIdIsValid(id)) notFound();
  const { estado, vista } = await searchParams;
  const photos = vista === "fotos";
  const { data: album, error } = await client.from("albums").select("id,title,event_date,event_time,location,catalog_visible,description,created_at,updated_at").eq("id",id).maybeSingle();
  if (error) throw new Error("No se pudo consultar el álbum.");
  if (!album) notFound();
  const listed = Boolean(album.catalog_visible);
  async function changeListing() {
    "use server";
    const { client } = await requirePortalMember();
    if (process.env.NOMADA_APP_ENV !== "development") notFound();
    const { error } = await client.from("albums").update({ catalog_visible: !listed }).eq("id", id).select("id").single();
    redirect("/home-2/panel/albumes/" + id + (error ? "?estado=error_catalogo" : ""));
  }
  const pilot = photoPilot(id);
  const base = `/home-2/panel/albumes/${id}`;
  return <div className="mx-auto max-w-5xl">
    <Link href="/home-2/panel/albumes" className="text-sm text-zinc-500 hover:text-orange-700">← Álbumes</Link>
    <p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Vista interna del álbum</p>
    <div className="mt-3 flex flex-wrap items-start justify-between gap-5"><div className="min-w-0"><h1 className="break-words text-3xl font-bold">{album.title}</h1><p className="mt-3 text-sm text-zinc-500">{albumDate(album.event_date)}{album.event_time ? ` · ${album.event_time.slice(0,5)} h` : " · Hora por definir"}</p></div><span className="rounded-full bg-zinc-200 px-3 py-1 text-sm text-zinc-600">{listed ? "En catálogo" : "Fuera del catálogo"}</span></div>
    {(estado === "creado" || estado === "guardado") && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"><Check size={18} aria-hidden="true" />{estado === "creado" ? "Álbum creado. Ya puedes revisar o editar sus datos." : "Los cambios se guardaron correctamente."}</p>}
    {!photos && <form action={changeListing} className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5">
      <div><Link href="/fotos" className="font-bold underline">Catálogo público</Link>
        <p className="mt-1 text-sm text-zinc-600">La ficha muestra nombre, fecha y ubicación. {pilot ? "La galería sigue disponible por enlace directo." : "Las fotos aún no están habilitadas."}</p>
        {estado === "error_catalogo" && <p role="alert">No se pudo actualizar el catálogo.</p>}
      </div>
      <button className="rounded-xl border px-4 py-3 text-sm font-bold text-orange-800">{listed ? "Retirar del catálogo" : "Mostrar en el catálogo"}</button>
    </form>}
    <nav aria-label="Secciones del álbum" className="mt-8 flex gap-6 border-b border-zinc-200"><Link href={base} aria-current={!photos ? "page" : undefined} className={`border-b-2 px-1 py-4 text-sm font-semibold ${!photos ? "border-orange-600 text-orange-700" : "border-transparent text-zinc-500"}`}>Datos del álbum</Link><Link href={`${base}?vista=fotos`} aria-current={photos ? "page" : undefined} className={`border-b-2 px-1 py-4 text-sm font-semibold ${photos ? "border-orange-600 text-orange-700" : "border-transparent text-zinc-500"}`}>Fotografías</Link></nav>
    {photos ? <section className="mt-7 rounded-3xl border bg-white p-7"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-2 text-xl font-bold"><Images className="text-orange-600" aria-hidden="true" /> Fotografías del álbum</h2><Link href={`/home-2/panel/cargar?album=${id}`} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-700"><Upload size={17} aria-hidden="true" /> Cargar fotos</Link></div>{pilot ? <PilotAlbumPhotos pilot={pilot} canDelete={member.role === "superadmin"} /> : <><div className="mt-7 rounded-2xl border border-dashed p-8 text-center"><Images size={36} className="mx-auto text-zinc-400" aria-hidden="true" /><h3 className="mt-4 text-lg font-bold">La gestión de fotografías está pendiente de activación</h3><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-500">Aquí aparecerán las fotografías de este álbum. Primero conectaremos el almacenamiento privado para recibir archivos reales y habilitar su selección y gestión.</p></div><p className="mt-5 text-sm text-zinc-500">{member.role === "superadmin" ? "La eliminación de originales se habilitará aquí con confirmación cuando esté conectado el almacenamiento." : "Tu perfil permite gestionar la operación del álbum. La eliminación de originales corresponde al superadministrador."}</p></>}</section> : <>
      <section className="mt-7 rounded-3xl border bg-white p-7"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-2 text-lg font-bold"><FolderOpen className="text-orange-600" aria-hidden="true" /> Datos del álbum</h2><Link href={`${base}/editar`} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"><Pencil size={16} aria-hidden="true" /> Editar álbum</Link></div><dl className="mt-6 grid gap-6 sm:grid-cols-2"><div><dt className="text-sm text-zinc-500">Nombre</dt><dd className="mt-2 break-words font-semibold">{album.title}</dd></div><div><dt className="text-sm text-zinc-500">Fecha de la carrera</dt><dd className="mt-2 font-semibold">{albumDate(album.event_date)}</dd></div><div><dt className="text-sm text-zinc-500">Hora de inicio</dt><dd className="mt-2 font-semibold">{album.event_time ? `${album.event_time.slice(0,5)} h · Hora local de Chile` : "Por definir"}</dd></div><div><dt className="text-sm text-zinc-500">Ubicación</dt><dd className="mt-2 font-semibold">{album.location || "Por definir"}</dd></div><div className="sm:col-span-2"><dt className="text-sm text-zinc-500">Descripción</dt><dd className="mt-2 whitespace-pre-wrap break-words text-zinc-700">{album.description || "Todavía no agregaste una descripción."}</dd></div></dl></section>
      <section className="mt-5 flex flex-wrap items-center justify-between gap-5 rounded-3xl border bg-white p-7"><div><h2 className="text-lg font-bold">Fotografías de esta cobertura</h2><p className="mt-2 text-sm text-zinc-500">Entra a la sección de fotografías para preparar la carga y revisar su estado.</p></div><Link href={`${base}?vista=fotos`} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"><Images size={18} aria-hidden="true" /> Ver fotografías →</Link></section>
    </>}
  </div>;
}
