import Link from "next/link";
import { notFound } from "next/navigation";
import { FolderOpen, Pencil, Upload, Check } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";
import { albumDate, albumIdIsValid } from "@/lib/album-form";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ estado?: string }> }) {
  const { client } = await requirePortalMember();
  const { id } = await params;
  if (!albumIdIsValid(id)) notFound();
  const { estado } = await searchParams;
  const { data: album, error } = await client.from("albums").select("id,title,event_date,location,description,created_at,updated_at").eq("id",id).maybeSingle();
  if (error) throw new Error("No se pudo consultar el álbum.");
  if (!album) notFound();
  return <div className="mx-auto max-w-4xl">
    <Link href="/home-2/panel/albumes" className="text-sm text-zinc-500 hover:text-orange-700">← Mis álbumes</Link>
    <p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Tu álbum · Paso 2 de 3</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-4"><h1 className="min-w-0 break-words text-3xl font-bold">{album.title}</h1><span className="rounded-full bg-zinc-200 px-3 py-1 text-sm text-zinc-600">Borrador · Privado</span></div>
    {(estado === "creado" || estado === "guardado") && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"><Check size={18} aria-hidden="true" />{estado === "creado" ? "Álbum creado. Revisa sus datos y continúa hacia la carga." : "Los cambios se guardaron correctamente."}</p>}
    <section className="mt-7 rounded-3xl border bg-white p-7"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-2 text-lg font-bold"><FolderOpen className="text-orange-600" aria-hidden="true" /> Datos del álbum</h2><Link href={`/home-2/panel/albumes/${id}/editar`} className="inline-flex items-center gap-2 text-sm font-semibold text-orange-700"><Pencil size={16} aria-hidden="true" /> Editar datos</Link></div><dl className="mt-6 grid gap-6 sm:grid-cols-2"><div><dt className="text-sm text-zinc-500">Fecha de la carrera</dt><dd className="mt-2 font-semibold">{albumDate(album.event_date)}</dd></div><div><dt className="text-sm text-zinc-500">Ubicación</dt><dd className="mt-2 font-semibold">{album.location || "Por definir"}</dd></div><div className="sm:col-span-2"><dt className="text-sm text-zinc-500">Descripción</dt><dd className="mt-2 whitespace-pre-wrap break-words text-zinc-700">{album.description || "Todavía no agregaste una descripción."}</dd></div></dl></section>
    <section className="mt-5 rounded-3xl border bg-white p-7"><h2 className="text-lg font-bold">Continúa con tus fotografías</h2><p className="mt-3 text-sm leading-6 text-zinc-500">Los datos del álbum están guardados. En el siguiente paso podrás revisar el destino de tus fotografías y el estado de la carga.</p><Link href={`/home-2/panel/cargar?album=${id}`} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"><Upload size={18} aria-hidden="true" /> Preparar carga de fotos →</Link></section>
  </div>;
}
