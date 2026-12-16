import Link from "next/link";
import { ArrowRight, FolderPlus, Upload, Users } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";

export default async function Page() {
  const { member } = await requirePortalMember();
  const name = member.email.split("@")[0];
  return <div className="mx-auto max-w-5xl">
    <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">Portal del fotógrafo</p>
    <h1 className="mt-4 break-words text-3xl font-bold tracking-tight sm:text-5xl">Hola {name}<span className="text-orange-600">.</span></h1>
    <p className="mt-4 text-lg text-zinc-600">Bienvenido a tu portal de fotógrafo.</p>
    <Link href="/home-2/panel/albumes" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-orange-700 hover:bg-orange-50">Ver todos los álbumes <ArrowRight size={16} aria-hidden="true" /></Link>
    <section className="mt-12" aria-labelledby="start-heading">
      <h2 id="start-heading" className="text-xl font-bold">¿Qué quieres hacer hoy?</h2>
      <p className="mt-2 text-sm text-zinc-500">Crea un álbum para una nueva jornada o agrega fotografías a uno que ya tengas.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Link href="/home-2/panel/albumes/nuevo" className="group flex min-h-72 flex-col rounded-3xl border border-orange-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-orange-500 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500">
          <span className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><FolderPlus size={28} aria-hidden="true" /></span>
          <h3 className="text-2xl font-bold">Crear álbum nuevo</h3>
          <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-500">Organiza una nueva carrera. Define los datos de tu álbum y prepáralo para recibir fotografías.</p>
          <span className="mt-8 flex items-center gap-2 font-semibold text-orange-600">Crear álbum <ArrowRight size={18} aria-hidden="true" /></span>
        </Link>
        <Link href="/home-2/panel/cargar" className="group flex min-h-72 flex-col rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-orange-500 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500">
          <span className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-700"><Upload size={28} aria-hidden="true" /></span>
          <h3 className="text-2xl font-bold">Cargar fotos nuevas</h3>
          <p className="mt-3 max-w-sm text-sm leading-6 text-zinc-500">Elige un álbum existente para agregar las fotografías de tu última cobertura.</p>
          <span className="mt-8 flex items-center gap-2 font-semibold text-orange-600">Elegir álbum <ArrowRight size={18} aria-hidden="true" /></span>
        </Link>
      </div>
    </section>
    {member.role === "superadmin" && <Link href="/home-2/panel/usuarios" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-orange-700"><Users size={17} aria-hidden="true" /> Administrar accesos del equipo <ArrowRight size={15} aria-hidden="true" /></Link>}
  </div>;
}
