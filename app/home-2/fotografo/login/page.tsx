import { passwordPortalEnabled } from "@/lib/portal-environment";
import { signInAsChris } from "./actions";

const messages: Record<string, string> = {
  credenciales: "El usuario o la contraseña son incorrectos.",
  pendiente: "Tu correo aún no tiene acceso al portal. Pide al administrador que lo autorice.",
  configuracion: "El servicio de acceso no está disponible. Inténtalo más tarde.",
  sesion: "No se completó el inicio de sesión. Vuelve a intentarlo.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ estado?: string; metodo?: string }> }) {
  const { estado, metodo } = await searchParams;
  const allowPassword = passwordPortalEnabled();
  const showPassword = allowPassword && metodo === "usuario";
  return (
    <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl border border-neutral-800 p-8">
        <img src="/nomada-race-wordmark-night.png" alt="Nómada Race" width={1710} height={914} className="-my-6 h-32 w-full object-contain" />
        <h1 className="mt-8 text-3xl font-bold">Portal de fotógrafos</h1>
        <p className="mt-3 text-neutral-400">{showPassword ? "Ingresa con tu usuario y contraseña." : "Ingresa con el correo de Google autorizado por tu equipo."}</p>
        {estado && Object.hasOwn(messages, estado) && <p className="mt-4 text-orange-300" role="status">{messages[estado]}</p>}
        {showPassword && <form action={signInAsChris} className="mt-6 grid gap-4">
          <label className="grid gap-2 text-sm font-semibold">Usuario
            <input name="username" autoComplete="username" autoCapitalize="none" required maxLength={40} className="rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white" />
          </label>
          <label className="grid gap-2 text-sm font-semibold">Contraseña
            <input name="password" type="password" autoComplete="current-password" required maxLength={128} className="rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white" />
          </label>
          <button type="submit" className="rounded-xl bg-white p-4 font-semibold text-black">Iniciar sesión</button>
        </form>}
        <a className={showPassword ? "mt-4 block rounded-xl border border-neutral-700 p-4 text-center font-semibold" : "mt-8 block rounded-xl bg-white p-4 text-center font-semibold text-black"} href="/home-2/fotografo/iniciar">Continuar con Google</a>
        {allowPassword && !showPassword && <a className="mt-3 block rounded-xl border border-neutral-700 p-4 text-center font-semibold" href="?metodo=usuario">Iniciar con usuario y contraseña</a>}
      </section>
    </main>
  );
}
