export type AlbumFields = { title: string; date: string; time: string; location: string; description: string };
export type AlbumFormState = { values: AlbumFields; error?: string };
export const emptyAlbum: AlbumFields = { title: "", date: "", time: "", location: "", description: "" };
export function readAlbumFields(form: FormData): AlbumFields {
  return { title: String(form.get("title") || "").trim(), date: String(form.get("date") || ""), time: String(form.get("time") || ""), location: String(form.get("location") || "").trim(), description: String(form.get("description") || "").trim() };
}
export function validAlbumFields(values: AlbumFields) {
  const date = values.date;
  const parsed = date ? new Date(`${date}T12:00:00Z`) : null;
  const validDate = !date || (/^\d{4}-\d{2}-\d{2}$/.test(date) && parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === date);
  const validTime = !values.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time);
  return Boolean(values.title.length >= 1 && values.title.length <= 160 && values.location.length <= 200 && values.description.length <= 2000 && validDate && validTime);
}
export function albumDate(date: string | null) {
  return date ? new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)) : "Fecha por definir";
}
export const albumIdIsValid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
