import { optimizeCover } from "./optimize-cover";
import type { requirePortalMember } from "./portal-access";

type Client = Awaited<ReturnType<typeof requirePortalMember>>["client"];

export async function saveCover(client: Client, form: FormData) {
  const value = form.get("cover");
  if (!value) return {};
  try {
    if (typeof value !== "string" || value.length > 800030 || !value.startsWith("data:image/jpeg;base64,")) throw Error();
    const bytes = await optimizeCover(Buffer.from(value.slice(23), "base64"));
    const path = crypto.randomUUID() + ".webp";
    const { error } = await client.storage.from("album-covers").upload(path, bytes, { contentType: "image/webp" });
    if (error) return { error: "No se pudo subir la portada. Vuelve a intentarlo." };
    return { path };
  } catch {
    return { error: "No se pudo procesar la portada. Selecciona otra imagen." };
  }
}

export async function discardCover(client: Client, path?: string) {
  if (path) await client.storage.from("album-covers").remove([path]).catch(() => null);
}
