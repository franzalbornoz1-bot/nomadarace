import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, LogOut, Upload } from "lucide-react";
import { requirePortalMember } from "@/lib/portal-access";
import { portalServerClient } from "@/lib/portal-server";
import { publicPhotoAlbum } from "@/lib/public-photo-album";
import { PhotographerNavigation } from "@/components/photographer-navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portal privado | Nómada Race", robots: { index: false, follow: false } };

async function logout() {
  "use server";
  const client = await portalServerClient(true);
  if (client) {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw new Error("No se pudo cerrar la sesión. Inténtalo nuevamente.");
  }
  redirect("/home-2/fotografo/login");
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { member } = await requirePortalMember();
  const publicAlbum = publicPhotoAlbum();
  return <div className="min-h-screen bg-[#f6f6f4] text-zinc-950 md:grid md:grid-cols-[220px_minmax(0,1fr)]">
    <aside className="flex flex-col gap-4 bg-[#17191c] p-4 text-white md:sticky md:top-0 md:h-screen md:overflow-y-auto md:p-5">
      <Link href="/home-2/panel" className="self-start" aria-label="Nómada Race, inicio">
        <img src="/nomada-race-wordmark-night.png" alt="Nómada Race" width={1710} height={914} className="-my-4 h-24 w-40 object-contain" />
      </Link>
      <PhotographerNavigation canManageUsers={member.role === "superadmin"} />
      <Link href="/home-2/panel/cargar" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-orange-500 px-4 text-sm font-bold text-zinc-950 hover:bg-orange-400 md:mt-auto md:self-stretch">
        <Upload size={17} aria-hidden="true" /> Cargar fotos
      </Link>
    </aside>
    <div className="min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-5 py-3 lg:px-9">
        <Link href={publicAlbum?.href ?? "/"} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-bold hover:border-orange-400">
          {publicAlbum ? "Vista del cliente" : "Ver sitio"} <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 text-right text-xs text-zinc-600">
            <p className="break-all font-semibold text-zinc-900">{member.email}</p>
            <p>{member.role === "superadmin" ? "Superadministrador" : "Administrador"}</p>
          </div>
          <form action={logout}><button aria-label="Cerrar sesión" title="Cerrar sesión" className="grid h-11 w-11 place-items-center rounded-xl border border-zinc-200 hover:bg-zinc-100"><LogOut size={17} aria-hidden="true" /></button></form>
        </div>
      </header>
      <main className="p-5 md:p-8 lg:p-10">{children}</main>
    </div>
  </div>;
}
