import Link from "next/link";
import { ArrowRight, FolderOpen, FolderPlus, Upload } from "lucide-react";
import { albumDate } from "@/lib/album-form";
import { requirePortalMember } from "@/lib/portal-access";

export default async function Page() {
  const { client, member } = await requirePortalMember();
  const name = member.email.split("@")[0];
  const { data: albums, error } = await client.from("albums").select("id,title,event_date")
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(3);

  return <div className="mx-auto max-w-6xl">
    <h1 className="break-words text-3xl font-black tracking-tight sm:text-5xl">Hola, {name}<span className="text-orange-600">.</span></h1>
    <p className="mt-3 text-base text-zinc-600">Bienvenido a tu portal de fotógrafo.</p>
    <div className="mt-8 grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="rounded-3xl bg-[#222428] p-6 text-white sm:p-8" aria-labelledby="manage-albums">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-orange-400/15 text-orange-300"><FolderPlus size={23} aria-hidden="true" /></div>
        <h2 id="manage-albums" className="mt-5 text-2xl font-black sm:text-3xl">Gestiona tus álbumes</h2>
        <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-300">Crea un álbum para una carrera o carga fotos en uno existente.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/home-2/panel/albumes/nuevo" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-bold text-zinc-950 hover:bg-orange-400">
            Crear álbum nuevo <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link href="/home-2/panel/cargar" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-bold hover:bg-white/10">
            <Upload size={16} aria-hidden="true" /> Cargar fotos nuevas
          </Link>
        </div>
      </section>
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-7" aria-labelledby="recent-albums">
        <h2 id="recent-albums" className="text-xl font-black">Álbumes recientes</h2>
        {error ? <p role="alert" className="mt-4 text-sm text-zinc-600">No pudimos consultar los álbumes recientes.</p> :
          albums?.length ? <ul className="mt-3 divide-y divide-zinc-200">
            {albums.map(album => <li key={album.id}>
              <Link href={`/home-2/panel/albumes/${album.id}`} className="flex items-center gap-3 py-3 hover:text-orange-800">
                <FolderOpen size={19} className="shrink-0 text-orange-700" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words text-sm font-bold">{album.title}<span className="mt-1 block text-xs font-normal text-zinc-500">{albumDate(album.event_date)}</span></span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>)}
          </ul> : <p className="mt-4 text-sm text-zinc-600">Todavía no hay álbumes.</p>}
        <Link href="/home-2/panel/albumes" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-orange-800 hover:underline">Ver todos los álbumes <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>
  </div>;
}
