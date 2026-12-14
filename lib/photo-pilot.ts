import "server-only";
import { createPrivateKey, sign } from "node:crypto";
import { portalEnabled } from "./portal-environment";

export const photoSizeLimit = 12 * 1024 * 1024;
export const photoFormats = ["image/jpeg", "image/png", "image/webp"];

export function photoPilot(album: string) {
  const { NOMADA_PILOT_ALBUM, NOMADA_PILOT_URL, NOMADA_PILOT_KEY } = process.env;
  if (!portalEnabled() || album !== NOMADA_PILOT_ALBUM || !NOMADA_PILOT_URL || !NOMADA_PILOT_KEY) return null;
  return { album, url: NOMADA_PILOT_URL, key: NOMADA_PILOT_KEY };
}

type Pilot = NonNullable<ReturnType<typeof photoPilot>>;
type Permit =
  | { op: "list" }
  | { op: "read"; id: string }
  | { op: "preview"; id: string }
  | { op: "remove"; ids: string[] }
  | { op: "write"; id: string; size: number; type: string; name: string; user: string };

export function photoPermit(pilot: Pilot, operation: Permit) {
  const exp = Math.floor(Date.now() / 1000) + (operation.op === "list" ? 60 : 300);
  const payload = Buffer.from(JSON.stringify({ ...operation, album: pilot.album, exp })).toString("base64url");
  const key = createPrivateKey({ key: Buffer.from(pilot.key, "base64"), format: "der", type: "pkcs8" });
  return payload + "." + sign("sha256", Buffer.from(payload), key).toString("base64url");
}

function photoUrl(pilot: Pilot, operation: Permit) {
  const url = new URL(pilot.url);
  url.searchParams.set("permiso", photoPermit(pilot, operation));
  return url.toString();
}

export type PilotPhoto = { id: string; name: string; size: number; uploadedAt: string; url: string };

export async function removeAlbumPhotos(pilot: Pilot, ids: string[]): Promise<string[]> {
  const response = await fetch(pilot.url, {
    method: "POST",
    headers: { "X-Nomada-Permit": photoPermit(pilot, { op: "remove", ids }) },
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("El almacenamiento rechazó la eliminación.");
  const { removed } = await response.json() as { removed: string[] };
  return removed;
}

async function listPhotos(pilot: Pilot): Promise<Omit<PilotPhoto, "url">[]> {
  const response = await fetch(photoUrl(pilot, { op: "list" }), {
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("No se pudieron leer las fotografías.");
  const { photos } = (await response.json()) as { photos: Omit<PilotPhoto, "url">[] };
  return photos;
}

export async function albumPhotos(pilot: Pilot): Promise<PilotPhoto[]> {
  const photos = await listPhotos(pilot);
  return photos.map(photo => ({ ...photo, url: photoUrl(pilot, { op: "read", id: photo.id }) }));
}

export async function publicPhotoIds(pilot: Pilot) {
  return (await listPhotos(pilot)).map(photo => photo.id);
}

export function fetchPhotoPreview(pilot: Pilot, id: string) {
  return fetch(pilot.url, {
    headers: { "X-Nomada-Permit": photoPermit(pilot, { op: "preview", id }) },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
}
