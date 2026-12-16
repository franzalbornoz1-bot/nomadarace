"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { AlbumFormState } from "@/lib/album-form";

type Props = { action: (previous: AlbumFormState, form: FormData) => Promise<AlbumFormState>; initial: AlbumFormState; cancelHref: string; preview?: string; editing?: boolean };
export function AlbumForm({ action, initial, cancelHref, preview, editing = false }: Props) {
  const [state, formAction, pending] = useActionState(action, initial);
  const [cover, setCover] = useState("");
  const [processing, setProcessing] = useState(false);
  const [problem, setProblem] = useState("");
  async function prepare(file: File) {
    setProblem("");
    setProcessing(true);
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024)
        throw Error("Elige un JPG, PNG o WebP de hasta 12 MB.");
      const image = await createImageBitmap(file);
      try {
        const side = Math.min(image.width, image.height);
        if (side < 640) throw Error("La imagen debe medir al menos 640 píxeles de ancho y alto.");
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 640;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.fillStyle = "white";
        ctx.fillRect(0,0,640,640);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,640,640);
        setCover(canvas.toDataURL("image/jpeg",0.92));
      } finally { image.close(); }
    } catch (error) {
      setProblem(error instanceof Error && error.name === "Error" && error.message || "No se pudo leer la imagen.");
    } finally { setProcessing(false); }
  }
  const fieldClass = "mt-2 block w-full rounded-xl border border-zinc-300 bg-white p-3 font-normal focus:border-orange-600 focus:outline-orange-600";
  return <form action={formAction} className="mt-7 space-y-6 rounded-3xl border bg-white p-6 sm:p-8" aria-busy={pending}>
    {state.error && <p role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">{state.error}</p>}
    <fieldset disabled={pending} className="space-y-6 disabled:opacity-60">
      <label className="block text-sm font-semibold">Nombre del álbum <span className="text-orange-600">*</span><input name="title" required maxLength={160} defaultValue={state.values.title} placeholder="Ej. Corrida de verano 2027" className={fieldClass} /></label>
      <div className="rounded-2xl border p-4">
        <h2 className="text-sm font-semibold">Portada del álbum · Opcional</h2>
        <p className="my-2 text-sm text-zinc-600">JPG, PNG o WebP de hasta 12 MB. Mínimo 640 × 640 px. Se recorta al centro y se muestra sin marca de agua en el catálogo.</p>
        {(cover || preview) && <img src={cover || preview} alt="Vista previa de la portada" className="my-3 size-40 rounded-xl object-cover" />}
        <input type="hidden" name="cover" value={cover} />
        <label className="relative inline-block cursor-pointer rounded-xl border border-orange-300 px-4 py-3 text-sm font-bold text-orange-800 focus-within:ring-2">
          {processing ? "Preparando…" : cover || preview ? "Cambiar portada" : "Cargar portada"}
          <input className="absolute inset-0 w-full cursor-pointer opacity-0" type="file" accept="image/jpeg,image/png,image/webp" disabled={processing}
            onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void prepare(file); }} />
        </label>
        {(cover || problem) && <button type="button" disabled={processing} className="ml-3 text-sm underline" onClick={() => {setCover("");setProblem("");}}>Descartar cambio</button>}
        {problem && <p role="alert" className="mt-2 text-sm text-red-700">{problem}</p>}
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Fecha de la carrera<input type="date" name="date" defaultValue={state.values.date} className={fieldClass} /></label>
        <label className="block text-sm font-semibold">Hora de inicio<input type="time" name="time" defaultValue={state.values.time} className={fieldClass} /><span className="mt-2 block text-xs font-normal text-zinc-500">Hora local del evento en Chile.</span></label>
      </div>
      <label className="block text-sm font-semibold">Ubicación<input name="location" maxLength={200} defaultValue={state.values.location} placeholder="Ciudad o lugar" className={fieldClass} /></label>
      <label className="block text-sm font-semibold">Descripción<textarea name="description" maxLength={2000} defaultValue={state.values.description} rows={4} placeholder="Información de esta cobertura" className={fieldClass} /></label>
    </fieldset>
    <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6"><Link href={cancelHref} className="text-sm text-zinc-500">Cancelar</Link><button disabled={pending || processing || Boolean(problem)} className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">{pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear álbum y continuar →"}</button></div>
  </form>;
}
