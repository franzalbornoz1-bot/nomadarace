import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePortalMember } from "@/lib/portal-access";
import { portalServerClient } from "@/lib/portal-server";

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
  return <div className="min-h-screen bg-zinc-100 text-zinc-950 md:grid md:grid-cols-[240px_1fr]">
    <aside className="bg-zinc-950 p-6 text-white md:min-h-screen">
      <Link href="/home-2/panel" aria-label="Nómada Race, inicio"><img src="/nomada-race-wordmark-night.png" alt="Nómada Race" width={1710} height={914} className="-my-3 h-28 w-48 object-contain" /></Link>
      <p className="mt-2 text-xs text-zinc-400">Portal privado · Desarrollo</p>
      <nav aria-label="Portal" className="mt-8 flex flex-wrap gap-4 md:flex-col">
        <Link href="/home-2/panel">Inicio</Link>
        <Link href="/home-2/panel/albumes">Álbumes</Link>
        <Link href="/home-2/panel/ventas">Ventas</Link>
        <Link href="/home-2/panel/albumes/nuevo">Crear álbum nuevo</Link>
        <Link href="/home-2/panel/cargar">Cargar fotos nuevas</Link>
        {member.role === "superadmin" && <Link href="/home-2/panel/usuarios">Usuarios</Link>}
      </nav>
      <p className="mt-8 break-all text-sm text-zinc-400">{member.email}</p>
      <p className="mt-2 text-xs text-zinc-400">{member.role === "superadmin" ? "Superadministrador" : "Administrador"}</p>
      <form action={logout}><button className="mt-4 rounded border border-zinc-600 px-4 py-2">Cerrar sesión</button></form>
    </aside>
    <main className="p-6 md:p-10">{children}</main>
  </div>;
}
