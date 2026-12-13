import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePortalMember } from "@/lib/portal-access";

async function saveMember(form: FormData) {
  "use server";
  const { client } = await requirePortalMember(true);
  const email = String(form.get("email") || "").trim().toLowerCase();
  const role = String(form.get("role") || "");
  const active = form.get("active") === "on";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["admin", "superadmin"].includes(role)) {
    redirect("/home-2/panel/usuarios?estado=invalido");
  }
  const { error } = await client.rpc("manage_portal_member", { target_email: email, target_role: role, target_active: active });
  if (error) redirect("/home-2/panel/usuarios?estado=error");
  revalidatePath("/home-2/panel");
  redirect("/home-2/panel/usuarios?estado=guardado");
}

export default async function Page({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { client, member } = await requirePortalMember(true);
  const { estado } = await searchParams;
  const { data: members, error } = await client.from("portal_members").select("id,email,role,active,created_at,last_login_at").order("created_at");
  const messages: Record<string, string> = { guardado: "Usuario actualizado.", invalido: "Revisa el correo y el perfil.", error: "No se pudo guardar. No puedes modificar tu propio acceso ni desactivar al propietario." };
  return <>
    <h1 className="text-3xl font-bold">Usuarios</h1>
    <p className="mt-3 text-zinc-600">Autoriza cuentas Google antes de su primer ingreso. La desactivación bloquea las siguientes operaciones.</p>
    {estado && messages[estado] && <p role="status" className="mt-4 rounded border bg-white p-4">{messages[estado]}</p>}
    <form action={saveMember} className="mt-8 flex flex-wrap items-end gap-4 rounded-2xl border bg-white p-6">
      <label className="flex flex-col gap-2">Correo Google<input required type="email" name="email" maxLength={254} className="rounded border p-2" /></label>
      <label className="flex flex-col gap-2">Perfil<select name="role" className="rounded border p-2"><option value="admin">Administrador</option><option value="superadmin">Superadministrador</option></select></label>
      <label className="p-2"><input name="active" type="checkbox" defaultChecked /> Activo</label>
      <button className="rounded bg-orange-600 px-4 py-2 font-semibold text-white">Autorizar correo</button>
    </form>
    <h2 className="mt-8 text-xl font-bold">Accesos registrados</h2>
    {error && <p role="alert">No se pudo consultar la lista de usuarios. Inténtalo nuevamente.</p>}
    <div className="mt-4 space-y-3">{members?.map(row => <article key={row.id} className="rounded-2xl border bg-white p-5">
      <h3 className="break-all font-bold">{row.email}</h3>
      <p className="mt-2 text-sm text-zinc-600">Creado: {row.created_at} · Último ingreso: {row.last_login_at || "Todavía no ingresó"}</p>
      {row.email === member.email || row.email === "franzalbornoz1@gmail.com" ? <p className="mt-3">{row.role === "superadmin" ? "Superadministrador" : "Administrador"} · Cuenta protegida</p> :
        <form action={saveMember} className="mt-4 flex flex-wrap items-center gap-4">
          <input type="hidden" name="email" value={row.email} />
          <label>Perfil <select name="role" defaultValue={row.role} className="rounded border p-2"><option value="admin">Administrador</option><option value="superadmin">Superadministrador</option></select></label>
          <label><input name="active" type="checkbox" defaultChecked={row.active} /> Activo</label>
          <button className="rounded border border-zinc-400 px-4 py-2">Guardar acceso</button>
        </form>}
    </article>)}</div>
  </>;
}
