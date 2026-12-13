"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePortalMember } from "@/lib/portal-access";
import { readAlbumFields, validAlbumFields, albumIdIsValid, type AlbumFormState } from "@/lib/album-form";

export async function createAlbum(_previous: AlbumFormState, form: FormData): Promise<AlbumFormState> {
  const { client, user } = await requirePortalMember();
  const values = readAlbumFields(form);
  if (!validAlbumFields(values)) return { values, error: "Revisa el nombre, la fecha y la hora del álbum. El nombre es obligatorio." };
  const { data, error } = await client.from("albums").insert({ title: values.title, event_date: values.date || null, event_time: values.time || null, location: values.location || null, description: values.description || null, created_by: user.id }).select("id").single();
  if (error || !data) return { values, error: "No pudimos guardar el álbum. Tus datos siguen aquí; vuelve a intentarlo." };
  revalidatePath("/home-2/panel/albumes");
  redirect(`/home-2/panel/albumes/${data.id}?estado=creado`);
}

export async function updateAlbum(id: string, version: string, _previous: AlbumFormState, form: FormData): Promise<AlbumFormState> {
  const { client } = await requirePortalMember();
  const values = readAlbumFields(form);
  if (!albumIdIsValid(id) || !validAlbumFields(values)) return { values, error: "Revisa los datos del álbum antes de guardar." };
  const { data, error } = await client.from("albums").update({ title: values.title, event_date: values.date || null, event_time: values.time || null, location: values.location || null, description: values.description || null }).eq("id", id).eq("updated_at", version).select("id");
  if (error) return { values, error: "No pudimos guardar los cambios. Tus datos siguen aquí; vuelve a intentarlo." };
  if (!data?.length) return { values, error: "Este álbum fue modificado o ya no está disponible. Copia tus cambios y recarga la página para revisar su última versión." };
  revalidatePath("/home-2/panel/albumes");
  revalidatePath(`/home-2/panel/albumes/${id}`);
  revalidatePath("/home-2/panel/cargar");
  redirect(`/home-2/panel/albumes/${id}?estado=guardado`);
}
