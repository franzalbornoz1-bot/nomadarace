import { albumPhotos, type photoPilot, type PilotPhoto } from "@/lib/photo-pilot";
import { PilotPhotoUpload } from "./pilot-photo-upload";

export async function PilotAlbumPhotos({ pilot, upload = false }: { pilot: NonNullable<ReturnType<typeof photoPilot>>; upload?: boolean }) {
  let photos: PilotPhoto[];
  try {
    photos = await albumPhotos(pilot);
  } catch {
    return <p role="alert" className="mt-6 rounded-2xl bg-orange-50 p-5 text-orange-900">El almacenamiento no responde. Recarga la página para volver a intentarlo.</p>;
  }

  return <>
    {upload && photos.length < 20 && <PilotPhotoUpload album={pilot.album} />}
    {upload && photos.length >= 20 && <p className="mt-5 text-sm text-zinc-600">Este álbum alcanzó el límite de 20 fotos.</p>}
    {photos.length === 0 ? <p className="mt-6 rounded-2xl border border-dashed p-6 text-center text-sm text-zinc-600">Todavía no hay fotos en el álbum.</p> :
      <ul aria-label="Fotos guardadas" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map(photo => <li key={photo.id} className="min-w-0 overflow-hidden rounded-xl border bg-white">
          <a href={photo.url} target="_blank" rel="noreferrer" className="block" aria-label={`Abrir foto ${photo.name}`}>
            <img src={photo.url} alt={photo.name} loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full bg-zinc-100 object-contain" />
            <span className="block truncate p-3 text-sm font-medium">{photo.name}</span>
          </a>
        </li>)}
      </ul>}
  </>;
}
