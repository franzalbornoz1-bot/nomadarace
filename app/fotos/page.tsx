import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Search, Images } from "lucide-react";
import { PublicHeader } from "@/components/nomada-app";
import { portalClient } from "@/lib/portal-auth";
import { albumDate } from "@/lib/album-form";
import { publicPhotoAlbum } from "@/lib/public-photo-album";
import { publicPhotoIds } from "@/lib/photo-pilot";

export const dynamic = "force-dynamic";
export const metadata = { title: "Álbumes de carreras", robots: { index: false, follow: false } };

export default async function Catalog({ searchParams }: { searchParams: Promise<Record<string,string|string[]>> }) {
  if (process.env.NOMADA_APP_ENV !== "development") notFound();
  // Always use the anonymous role, including when previewing from the panel.
  const client = portalClient({ getAll: () => [], setAll: () => {} });
  if (!client) notFound();
  const { q, mes, lugar } = await searchParams;
  const term = (v: unknown) => typeof v === "string" ? v.trim().slice(0,160) : "";
  const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const { data, error } = await client.from("albums").select("id,title,event_date,location,cover_path")
    .order("event_date",{ascending:false,nullsFirst:false}).order("title");
  const rows = data ?? [];
  const options = (values: string[]) => [...new Set(values.filter(Boolean))];
  const months = options(rows.map(row => row.event_date?.slice(0,7)));
  const places = options(rows.map(row => row.location)).sort();
  const results = rows.filter(row => normalize(row.title).includes(normalize(term(q))) &&
    (!term(mes) || row.event_date?.startsWith(term(mes))) && (!term(lugar) || row.location === lugar));
  const album = publicPhotoAlbum();
  const cover = album && results.some(row => row.id === album.pilot.album && !row.cover_path)
    ? await publicPhotoIds(album.pilot).then(ids => ids[0]).catch(() => null) : null;
  const paths = results.flatMap(row => row.cover_path ? [row.cover_path] : []);
  const signed = paths.length ? (await client.storage.from("album-covers").createSignedUrls(paths, 3600)).data : [];
  const covers = new Map(signed?.map(item => [item.path, item.signedUrl]));
  const field = "min-w-0 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm";
  return <>
    <PublicHeader />
    <main className="mx-auto min-h-screen max-w-7xl px-5 py-10 lg:px-8">
      <p className="text-xs font-black uppercase tracking-widest text-orange-700">Fotografía deportiva</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight">Álbumes de carreras</h1>
      <form role="search" action="/fotos" className="mt-7 grid gap-3 rounded-2xl bg-zinc-100 p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
        <input className={field} name="q" aria-label="Nombre de la carrera" placeholder="Busca tu carrera por nombre" defaultValue={term(q)} maxLength={160} />
        <select className={field} name="mes" aria-label="Mes" defaultValue={term(mes)}>
          <option value="">Todas las fechas</option>
          {months.map(month => <option key={month} value={month}>{new Date(month+"-01T12:00:00Z").toLocaleDateString("es-CL",{month:"long",year:"numeric"})}</option>)}
        </select>
        <select className={field} name="lugar" aria-label="Ubicación" defaultValue={term(lugar)}>
          <option value="">Todas las ubicaciones</option>
          {places.map(place => <option key={place}>{place}</option>)}
        </select>
        <button className="flex items-center justify-center gap-2 rounded-xl bg-orange-700 px-6 py-3 font-bold text-white hover:bg-orange-800"><Search size={18}/> Buscar</button>
      </form>
      <div className="my-7 flex items-center justify-between">
        <h2 className="border-b-2 border-orange-600 pb-2 text-xl font-bold">Carreras ({results.length})</h2>
        {(q || mes || lugar) && <Link href="/fotos" className="text-sm font-bold text-orange-700">Limpiar filtros</Link>}
      </div>
      {error ? <p role="alert">No pudimos cargar las carreras. Inténtalo nuevamente.</p> :
        !results.length ? <p>{rows.length ? "No encontramos carreras con esos filtros." : "Todavía no hay álbumes publicados."}</p> :
        <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {results.map(row => {
            const gallery = album?.pilot.album === row.id ? album : null;
            const src = covers.get(row.cover_path) || (gallery && cover ? gallery.href+"/imagen/"+cover : null);
            const card = <>
              <div className="relative grid aspect-square place-items-center overflow-hidden bg-zinc-900">
                {src ? <img loading="lazy" decoding="async" width={640} height={640} src={src} draggable={false} alt="" className="absolute inset-0 h-full w-full object-cover" /> :
                  <img src="/nomada-race-mark-light.png" alt="" className="w-1/2" />}
                <span className="absolute left-3 top-3 rounded-full bg-white p-2 text-orange-700"><Images size={18}/></span>
              </div>
              <div className="space-y-3 p-5">
                <h3 className="break-words text-lg font-bold leading-tight">{row.title}</h3>
                <p className="flex items-center gap-2 text-sm text-zinc-600"><CalendarDays size={16}/>{albumDate(row.event_date)}</p>
                {row.location && <p className="flex items-center gap-2 break-all text-sm text-zinc-600"><MapPin className="shrink-0" size={16}/>{row.location}</p>}
                <p className="pt-1 text-sm font-bold text-orange-700">{gallery ? "Ver fotos →" : "Fotos próximamente"}</p>
              </div>
            </>;
            return <li key={row.id} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {gallery ? <Link href={gallery.href} className="block hover:bg-orange-50 focus-visible:outline-offset-[-3px]">{card}</Link> : card}
            </li>;
          })}
        </ul>}
    </main>
  </>;
}
