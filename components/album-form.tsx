"use client";
import { useActionState } from "react";
import Link from "next/link";
import type { AlbumFormState } from "@/lib/album-form";

type Props = { action: (previous: AlbumFormState, form: FormData) => Promise<AlbumFormState>; initial: AlbumFormState; cancelHref: string; editing?: boolean };
export function AlbumForm({ action, initial, cancelHref, editing = false }: Props) {
  const [state, formAction, pending] = useActionState(action, initial);
  const fieldClass = "mt-2 block w-full rounded-xl border border-zinc-300 bg-white p-3 font-normal focus:border-orange-600 focus:outline-orange-600";
  return <form action={formAction} className="mt-7 space-y-6 rounded-3xl border bg-white p-6 sm:p-8" aria-busy={pending}>
    {state.error && <p role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">{state.error}</p>}
    <fieldset disabled={pending} className="space-y-6 disabled:opacity-60">
      <label className="block text-sm font-semibold">Nombre del álbum <span className="text-orange-600">*</span><input name="title" required maxLength={160} defaultValue={state.values.title} placeholder="Ej. Corrida de verano 2027" className={fieldClass} /></label>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Fecha de la carrera<input type="date" name="date" defaultValue={state.values.date} className={fieldClass} /></label>
        <label className="block text-sm font-semibold">Hora de inicio<input type="time" name="time" defaultValue={state.values.time} className={fieldClass} /><span className="mt-2 block text-xs font-normal text-zinc-500">Hora local del evento en Chile.</span></label>
      </div>
      <label className="block text-sm font-semibold">Ubicación<input name="location" maxLength={200} defaultValue={state.values.location} placeholder="Ciudad o lugar" className={fieldClass} /></label>
      <label className="block text-sm font-semibold">Descripción<textarea name="description" maxLength={2000} defaultValue={state.values.description} rows={4} placeholder="Información de esta cobertura" className={fieldClass} /></label>
    </fieldset>
    <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6"><Link href={cancelHref} className="text-sm text-zinc-500">Cancelar</Link><button disabled={pending} className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">{pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear álbum y continuar →"}</button></div>
  </form>;
}
