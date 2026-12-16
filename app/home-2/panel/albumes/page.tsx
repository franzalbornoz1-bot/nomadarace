import Link from "next/link";
import { FolderOpen, Plus } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";
import { albumDate } from "@/lib/album-form";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string; accion?: string }> }) {
  const { client } = await requirePortalMember();
  const params = await searchParams;
  const q = (typeof params.q === "string" ? params.q : "").trim().slice(0,100);
  const page = /^\d+$/.test(params.pagina || "") ? Math.max(1, Math.min(100000, Number(params.pagina))) : 1;
  const uploading = params.accion === "cargar";
  const size = 12;
  let query = client.from("albums").select("id,title,event_date,event_time,location,status,catalog_visible,cover_path", { count: "exact" }).order("created_at", { ascending: false }).order("id", { ascending: false });
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  const { data: albums, count, error } = await query.range((page-1)*size, page*size-1);
  const paths = albums?.flatMap(row => row.cover_path ? [row.cover_path] : []) ?? [];
  const signed = paths.length ? (await client.storage.from("album-covers").createSignedUrls(paths, 3600)).data : [];
  const covers = new Map(signed?.map(item => [item.path, item.signedUrl || undefined]));
  function pageHref(next: number) { const search = new URLSearchParams({ pagina: String(next) }); if(q) search.set("q",q); if(uploading) search.set("accion","cargar"); return `/home-2/panel/albumes?${search}`; }
  return <div className="mx-auto max-w-5xl">
    <Link href="/home-2/panel" className="text-sm text-zinc-500 hover:text-orange-700">← Volver al inicio</Link>
    <div className="mt-8 flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">{uploading ? "Cargar fotos · Paso 1" : "Tu trabajo, organizado"}</p><h1 className="mt-3 text-3xl font-bold">{uploading ? "Elige un álbum para cargar fotos" : "Álbumes"}</h1><p className="mt-3 text-zinc-500">{uploading ? "Selecciona la cobertura a la que pertenecen las nuevas fotografías." : "Encuentra tus coberturas, revisa sus datos y continúa trabajando."}</p></div><Link href="/home-2/panel/albumes/nuevo" className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white"><Plus size={18} aria-hidden="true" /> Crear álbum nuevo</Link></div>
    <form className="mt-8 flex flex-wrap gap-3" role="search"><label className="sr-only" htmlFor="album-search">Buscar álbum por nombre</label><input id="album-search" name="q" defaultValue={q} maxLength={100} placeholder="Buscar álbum por nombre" className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-3" />{uploading && <input type="hidden" name="accion" value="cargar" />}<button className="rounded-xl border border-zinc-300 bg-white px-5 py-3 font-semibold">Buscar</button>{q && <Link href={uploading ? "/home-2/panel/albumes?accion=cargar" : "/home-2/panel/albumes"} className="px-3 py-3 text-sm text-zinc-500">Limpiar</Link>}</form>
    {error ? <p role="alert" className="mt-6 rounded-xl border bg-white p-5">No pudimos consultar los álbumes. Recarga la página para volver a intentarlo.</p> : albums?.length ? <>
      <p className="mt-6 text-sm text-zinc-500">{count} {count === 1 ? "álbum" : "álbumes"}{q ? " encontrados" : " en tu equipo"}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{albums.map(row => <Link key={row.id} href={uploading ? `/home-2/panel/cargar?album=${row.id}` : `/home-2/panel/albumes/${row.id}`} className="min-w-0 overflow-hidden rounded-2xl border bg-white transition hover:border-orange-500 hover:shadow-sm">
        <div className="relative grid aspect-square place-items-center bg-zinc-100">
          {covers.get(row.cover_path) ? (
            <img src={covers.get(row.cover_path)} alt={"Portada de " + row.title} width={640} height={640}
              loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="grid justify-items-center gap-2 text-sm text-zinc-500">
              <FolderOpen size={36} className="text-orange-600" aria-hidden="true" />
              {row.cover_path ? "Portada no disponible" : "Sin portada"}
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-zinc-800 shadow-sm">
            {row.catalog_visible ? "En catálogo" : "Borrador"}
          </span>
        </div>
        <div className="p-5">
          <h2 className="break-words text-xl font-bold">{row.title}</h2><p className="mt-3 text-sm text-zinc-500">{albumDate(row.event_date)}{row.event_time ? ` · ${row.event_time.slice(0,5)} h` : ""}</p><p className="mt-1 text-sm text-zinc-500">{row.location || "Ubicación por definir"}</p><span className="mt-6 block text-sm font-semibold text-orange-700">{uploading ? "Continuar con este álbum" : "Abrir álbum"} →</span></div></Link>)}</div>
    </> : <section className="mt-8 rounded-3xl border border-dashed bg-white p-10 text-center"><FolderOpen size={36} className="mx-auto text-zinc-400" aria-hidden="true" /><h2 className="mt-5 text-xl font-bold">{q ? "No encontramos álbumes con ese nombre" : page > 1 ? "No hay álbumes en esta página" : "Tu primer álbum empieza aquí"}</h2><p className="mt-3 text-zinc-500">{q ? "Prueba con otro nombre o limpia la búsqueda." : "Crea un álbum para organizar las fotografías de una carrera."}</p>{!q && <Link href="/home-2/panel/albumes/nuevo" className="mt-6 inline-block font-semibold text-orange-700">Crear álbum nuevo →</Link>}</section>}
    {!error && (page > 1 || (count || 0) > page*size) && <nav aria-label="Páginas de álbumes" className="mt-7 flex items-center justify-between gap-4">{page > 1 ? <Link href={pageHref(page-1)} className="rounded-xl border bg-white px-4 py-3">← Anterior</Link> : <span />}<span className="text-sm text-zinc-500">Página {page}</span>{(count || 0) > page*size ? <Link href={pageHref(page+1)} className="rounded-xl border bg-white px-4 py-3">Siguiente →</Link> : <span />}</nav>}
  </div>;
}
