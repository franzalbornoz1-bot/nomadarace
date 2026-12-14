import "server-only";
import { photoPilot } from "./photo-pilot";

export function publicPhotoAlbum() {
  if (process.env.NOMADA_APP_ENV !== "development") return null;
  const pilot = photoPilot("9ae6b20a-666a-4d34-a6ee-80e2929aca2b");
  return pilot ? {
    pilot,
    title: "Álbum de ejemplo — Nómada Race",
    href: "/fotos/album-de-ejemplo-nomada-race",
  } : null;
}
