import Link from "next/link";
import { requirePortalMember } from "@/lib/portal-access";

export default async function Page() {
  const { client, member } = await requirePortalMember();
  const result = member.role === "superadmin"
    ? await client.from("portal_members").select("id", { count: "exact", head: true }).eq("active", true)
    : null;
  return <>
    <p className="text-sm font-semibold text-orange-700">OPERACIÓN FOTOGRÁFICA</p>
    <h1 className="mt-2 text-3xl font-bold">Resumen</h1>
    <p className="mt-3 text-zinc-600">Tu acceso está autorizado. Este ambiente usa infraestructura exclusiva de desarrollo.</p>
    {result && <section className="mt-8 max-w-sm rounded-2xl border bg-white p-6">
      <h2 className="font-semibold">Usuarios autorizados activos</h2>
      <p className="mt-3 text-4xl font-bold">{result.error ? "No disponible" : result.count}</p>
      <Link className="mt-4 inline-block text-orange-700 underline" href="/home-2/panel/usuarios">Administrar usuarios</Link>
    </section>}
    <section className="mt-8 rounded-2xl border bg-white p-6">
      <h2 className="text-lg font-bold">El flujo fotográfico está pendiente de implementación</h2>
      <p className="mt-2 text-zinc-600">Eventos, fotografías, procesamiento y ventas se habilitarán en las siguientes fases. No hay estadísticas fotográficas disponibles.</p>
    </section>
  </>;
}
