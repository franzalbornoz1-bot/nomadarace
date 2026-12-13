import Link from "next/link";
import { FolderOpen, Upload } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";

export default async function Page({ searchParams }: { searchParams: Promise<{ album?: string; creado?: string }> }) {
  const { client } = await requirePortalMember();
  const { album, creado } = await searchParams;
  const { data: albums, error } = await client.from("albums").select("id,title,event_date,location").order("created_at", { ascending: false }).limit(200);
  const selected = albums?.find(row => row.id === album);
  return <div className="mx-auto max-w-4xl">
    <Link href="/home-2/panel" className="text-sm text-zinc-500 hover:text-orange-700">← Volver al inicio</Link>
    <p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Carga de fotografías</p>
    <h1 className="mt-3 text-3xl font-bold">{selected ? "Tu álbum está listo" : "¿A qué álbum quieres agregar fotos?"}</h1>
    {error ? <p role="alert" className="mt-6 rounded-xl border bg-white p-5">No pudimos consultar tus álbumes. Recarga la página para intentarlo nuevamente.</p> : selected ? <>
      {creado === "1" && <p role="status" className="mt-5 text-sm text-green-700">Álbum creado y guardado como borrador.</p>}
      <section className="mt-6 rounded-3xl border bg-white p-7"><FolderOpen className="text-orange-600" size={32} aria-hidden="true" /><h2 className="mt-5 text-2xl font-bold">{selected.title}</h2><p className="mt-2 text-zinc-500">{[selected.event_date, selected.location].filter(Boolean).join(" · ") || "Sin fecha ni ubicación"}</p><div className="mt-7 rounded-2xl bg-zinc-50 p-5"><Upload className="text-zinc-400" aria-hidden="true" /><h3 className="mt-3 font-semibold">La carga de archivos estará disponible próximamente</h3><p className="mt-2 text-sm leading-6 text-zinc-500">Tu álbum ya está preparado. Falta conectar el almacenamiento privado para recibir tus originales de forma segura.</p></div></section>
      <Link href="/home-2/panel/cargar" className="mt-5 inline-block text-sm font-semibold text-orange-700">Elegir otro álbum</Link>
    </> : albums?.length ? <>
      <p className="mt-3 text-zinc-500">Selecciona un álbum para continuar con su carga.</p>
      {album && <p role="status" className="mt-4 text-sm text-orange-700">Ese álbum no está disponible. Elige uno de la lista.</p>}
      <div className="mt-7 grid gap-4 sm:grid-cols-2">{albums.map(row => <Link key={row.id} href={`/home-2/panel/cargar?album=${row.id}`} className="rounded-2xl border bg-white p-6 transition hover:border-orange-500"><FolderOpen size={25} className="text-orange-600" aria-hidden="true" /><h2 className="mt-4 text-lg font-bold">{row.title}</h2><p className="mt-2 text-sm text-zinc-500">{[row.event_date, row.location].filter(Boolean).join(" · ") || "Borrador"}</p><span className="mt-5 block text-sm font-semibold text-orange-700">Elegir álbum →</span></Link>)}</div>
    </> : <section className="mt-8 rounded-3xl border border-dashed bg-white p-10 text-center"><FolderOpen size={36} className="mx-auto text-zinc-400" aria-hidden="true" /><h2 className="mt-5 text-xl font-bold">Todavía no hay álbumes</h2><p className="mt-3 text-zinc-500">Crea tu primer álbum para organizar las fotografías de una carrera.</p><Link href="/home-2/panel/albumes/nuevo" className="mt-6 inline-block rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white">Crear álbum nuevo</Link></section>}
  </div>;
}
