"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteSelectedPhotos } from "@/app/home-2/panel/fotos/actions";
import type { PilotPhoto } from "@/lib/photo-pilot";

export function AlbumPhotoSelection({ album, photos, canDelete }: { album: string; photos: PilotPhoto[]; canDelete: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const selectedPhotos = photos.filter(photo => selected.includes(photo.id));
  const count = selectedPhotos.length;

  function remove() {
    if (!count || pending || !window.confirm(count === 1
      ? "¿Eliminar la foto seleccionada del álbum?"
      : `¿Eliminar las ${count} fotos seleccionadas del álbum?`)) return;
    setMessage("");
    setError("");
    startTransition(async () => {
      try {
        const result = await deleteSelectedPhotos(album, selectedPhotos.map(photo => photo.id));
        setSelected(current => current.filter(id => !result.removed.includes(id)));
        if (result.removed.length) setMessage(result.removed.length === 1 ? "Foto eliminada del álbum." : `${result.removed.length} fotos eliminadas del álbum.`);
        setError(result.error ?? "");
      } catch {
        setError("No se pudo confirmar la eliminación. Vuelve a intentarlo.");
      }
    });
  }

  return <>
    {canDelete && photos.length > 0 && <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border bg-zinc-50 p-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={count === photos.length} disabled={pending}
          ref={input => { if (input) input.indeterminate = count > 0 && count < photos.length; }}
          onChange={event => setSelected(event.target.checked ? photos.map(photo => photo.id) : [])}
          className="h-4 w-4 accent-orange-600" />
        Seleccionar todas
      </label>
      <span className="text-sm text-zinc-600" aria-live="polite">{count} de {photos.length} seleccionadas</span>
      <button type="button" onClick={remove} disabled={!count || pending} className="ml-auto inline-flex items-center gap-2 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-45">
        <Trash2 size={16} aria-hidden="true" /> {pending ? "Eliminando…" : "Eliminar"}
      </button>
    </div>}
    {message && <p role="status" className="mt-4 text-sm text-green-800">{message}</p>}
    {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
    {photos.length === 0 ? <p className="mt-6 rounded-2xl border border-dashed p-6 text-center text-sm text-zinc-600">Todavía no hay fotos en el álbum.</p> :
      <ul aria-label="Fotos guardadas" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map(photo => <li key={photo.id} className={`relative min-w-0 overflow-hidden rounded-xl border bg-white ${selected.includes(photo.id) ? "ring-2 ring-orange-600" : ""}`}>
          {canDelete && <label className="absolute left-2 top-2 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-lg border bg-white shadow-sm">
            <input type="checkbox" aria-label={`Seleccionar ${photo.name}`} checked={selected.includes(photo.id)} disabled={pending}
              onChange={event => {
                const checked = event.target.checked;
                setSelected(current => checked ? [...current, photo.id] : current.filter(id => id !== photo.id));
              }} className="h-4 w-4 accent-orange-600" />
          </label>}
          <a href={photo.url} target="_blank" rel="noreferrer" className="block" aria-label={`Abrir foto ${photo.name}`}>
            <img src={photo.url} alt={photo.name} loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full bg-zinc-100 object-contain" />
            <span className="block truncate p-3 text-sm font-medium">{photo.name}</span>
          </a>
        </li>)}
      </ul>}
  </>;
}
