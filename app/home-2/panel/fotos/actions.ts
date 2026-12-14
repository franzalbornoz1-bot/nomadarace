"use server";

import { revalidatePath } from "next/cache";
import { albumIdIsValid } from "@/lib/album-form";
import { requirePortalMember } from "@/lib/portal-access";
import { photoPilot, removeAlbumPhotos } from "@/lib/photo-pilot";

export async function deleteSelectedPhotos(album: string, ids: string[]) {
  const { client } = await requirePortalMember(true);
  if (typeof album !== "string" || !albumIdIsValid(album) || !Array.isArray(ids) ||
      ids.length < 1 || ids.length > 20 || ids.some(id => typeof id !== "string" || !albumIdIsValid(id))) {
    return { removed: [], error: "La selección de fotos no es válida." };
  }
  const pilot = photoPilot(album);
  if (!pilot) return { removed: [], error: "La gestión de fotos no está habilitada para este álbum." };
  const { data, error } = await client.from("albums").select("id").eq("id", album).maybeSingle();
  if (error || !data) return { removed: [], error: "Álbum no disponible." };

  try {
    const selected = [...new Set(ids)];
    const removed = await removeAlbumPhotos(pilot, selected);
    return { removed, error: removed.length === selected.length ? null : "Algunas fotos no se pudieron eliminar." };
  } catch {
    return { removed: [], error: "No se pudo confirmar la eliminación. Vuelve a intentarlo." };
  } finally {
    revalidatePath(`/home-2/panel/albumes/${album}`);
    revalidatePath("/home-2/panel/cargar");
  }
}
