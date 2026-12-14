import { albumPhotos, type photoPilot, type PilotPhoto } from "@/lib/photo-pilot";
import { PilotPhotoUpload } from "./pilot-photo-upload";
import { AlbumPhotoSelection } from "./album-photo-selection";

export async function PilotAlbumPhotos({ pilot, upload = false, canDelete = false }: { pilot: NonNullable<ReturnType<typeof photoPilot>>; upload?: boolean; canDelete?: boolean }) {
  let photos: PilotPhoto[];
  try {
    photos = await albumPhotos(pilot);
  } catch {
    return <p role="alert" className="mt-6 rounded-2xl bg-orange-50 p-5 text-orange-900">El almacenamiento no responde. Recarga la página para volver a intentarlo.</p>;
  }

  return <>
    {upload && photos.length < 20 && <PilotPhotoUpload album={pilot.album} />}
    {upload && photos.length >= 20 && <p className="mt-5 text-sm text-zinc-600">Este álbum alcanzó el límite de 20 fotos.</p>}
    <AlbumPhotoSelection album={pilot.album} photos={photos} canDelete={canDelete} />
  </>;
}
