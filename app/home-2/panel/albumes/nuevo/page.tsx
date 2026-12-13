import Link from "next/link";
import { requirePortalMember } from "@/lib/portal-access";
import { AlbumForm } from "@/components/album-form";
import { emptyAlbum } from "@/lib/album-form";
import { createAlbum } from "../actions";

export default async function Page() {
  await requirePortalMember();
  return <div className="mx-auto max-w-2xl">
    <Link href="/home-2/panel/albumes" className="text-sm text-zinc-500 hover:text-orange-700">← Ver mis álbumes</Link>
    <p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Nuevo álbum · Paso 1 de 3</p>
    <h1 className="mt-3 text-3xl font-bold">Crear álbum nuevo</h1>
    <p className="mt-3 text-zinc-500">Completa los datos de la carrera. Luego podrás revisar tu álbum y preparar la carga de fotografías.</p>
    <AlbumForm action={createAlbum} initial={{ values: emptyAlbum }} cancelHref="/home-2/panel/albumes" />
  </div>;
}
