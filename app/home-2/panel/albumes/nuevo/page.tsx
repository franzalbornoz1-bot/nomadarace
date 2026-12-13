import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePortalMember } from "@/lib/portal-access";

async function createAlbum(form: FormData) {
  "use server";
  const { client, user } = await requirePortalMember();
  const title = String(form.get("title") || "").trim();
  const date = String(form.get("date") || "");
  const location = String(form.get("location") || "").trim();
  const description = String(form.get("description") || "").trim();
  if (!title || title.length > 160 || location.length > 200 || description.length > 2000 || (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))))) redirect("/home-2/panel/albumes/nuevo?error=datos");
  const { data, error } = await client.from("albums").insert({ title, event_date: date || null, location: location || null, description: description || null, created_by: user.id }).select("id").single();
  if (error || !data) redirect("/home-2/panel/albumes/nuevo?error=guardar");
  redirect(`/home-2/panel/cargar?album=${data.id}&creado=1`);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requirePortalMember();
  const { error } = await searchParams;
  return <div className="mx-auto max-w-2xl">
    <Link href="/home-2/panel" className="text-sm text-zinc-500 hover:text-orange-700">← Volver al inicio</Link>
    <p className="mt-8 text-xs font-bold uppercase tracking-widest text-orange-600">Nuevo álbum · Paso 1</p>
    <h1 className="mt-3 text-3xl font-bold">Crear álbum nuevo</h1>
    <p className="mt-3 text-zinc-500">Comienza por los datos de la carrera. Tu álbum se guardará como borrador.</p>
    {error && <p role="alert" className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4">{error === "datos" ? "Revisa los campos del álbum." : "No pudimos guardar el álbum. Inténtalo nuevamente."}</p>}
    <form action={createAlbum} className="mt-7 space-y-6 rounded-3xl border bg-white p-6 sm:p-8">
      <label className="block text-sm font-semibold">Nombre del álbum <span className="text-orange-600">*</span><input name="title" required maxLength={160} placeholder="Ej. Corrida de verano 2027" className="mt-2 block w-full rounded-xl border border-zinc-300 p-3 font-normal" /></label>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Fecha de la carrera<input type="date" name="date" className="mt-2 block w-full rounded-xl border border-zinc-300 p-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Ubicación<input name="location" maxLength={200} placeholder="Ciudad o lugar" className="mt-2 block w-full rounded-xl border border-zinc-300 p-3 font-normal" /></label>
      </div>
      <label className="block text-sm font-semibold">Descripción<textarea name="description" maxLength={2000} rows={4} placeholder="Información de esta cobertura" className="mt-2 block w-full rounded-xl border border-zinc-300 p-3 font-normal" /></label>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6"><Link href="/home-2/panel" className="text-sm text-zinc-500">Cancelar</Link><button className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700">Crear álbum y continuar →</button></div>
    </form>
  </div>;
}
