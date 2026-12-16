"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingCart, X, ZoomIn, Info } from "lucide-react";

const cartStorageKey = "nomada-race:photo-cart:v1";
const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });


function PhotoPreview({ src, position, inCart, onSelect, ready }: {
  src: string; position: number; inCart: boolean; onSelect: () => void; ready: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const viewer = useRef<HTMLDialogElement>(null);
  const label = "Foto " + position;
  return <li onContextMenu={event => event.preventDefault()}
    className="relative aspect-[3/4] rounded-xl bg-zinc-100 [-webkit-touch-callout:none]">
    <button disabled={failed} aria-label={"Ampliar foto " + position} onClick={() => viewer.current?.showModal()}
      className="group grid h-full w-full place-items-center overflow-hidden rounded-xl">
      {failed ? <span className="p-3 text-sm">Vista previa no disponible</span> :
        <img src={src} alt={label} loading={position <= 4 ? "eager" : "lazy"} draggable={false}
          onError={() => setFailed(true)} className="pointer-events-none h-full min-h-0 w-full select-none object-cover" />}
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between rounded-b-xl bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-10 text-xs font-bold text-white">
        {label}<ZoomIn size={18} aria-hidden="true" />
      </span>
    </button>
    <button aria-label={"Agregar al carrito · " + label} aria-pressed={inCart} disabled={!ready || (failed && !inCart)}
      onClick={onSelect} className={"absolute right-2 top-2 grid size-11 place-items-center rounded-full shadow-md " +
        (inCart ? "bg-orange-700 text-white ring-2 ring-white" : "bg-white text-zinc-500 hover:text-orange-700")}>
      <Check size={23} strokeWidth={3} aria-hidden="true" />
    </button>
    <dialog ref={viewer} aria-label={label} className="fixed m-auto w-fit max-w-[96vw] rounded-2xl bg-zinc-950 text-white backdrop:bg-black/85">
      <form method="dialog" className="flex items-center justify-between pl-4 text-sm font-bold">
        {label}<button aria-label="Cerrar ampliación" className="grid size-12 place-items-center"><X /></button>
      </form>
      <img loading="lazy" src={src} alt={label} draggable={false} className="pointer-events-none max-h-[65dvh] w-[min(92vw,760px)] select-none object-contain" />
      <button disabled={!ready} onClick={() => { onSelect(); viewer.current?.close(); }}
        className="mx-auto my-4 block rounded-full bg-orange-700 px-6 py-3 text-sm font-bold">
        {inCart ? "Quitar del carrito" : "Agregar al carrito"}
      </button>
    </dialog>
  </li>;
}

export function PublicPhotoPreviews({ sources, price, checkoutReady }: { sources: string[]; price: number | null; checkoutReady: boolean }) {
  const [cart, setCart] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? "[]");
      if (Array.isArray(saved)) setCart([...new Set(saved.filter((item): item is string => typeof item === "string"))]);
    } catch {
      // The cart still works for this visit when browser storage is unavailable.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch {
      // Browser storage is optional.
    }
  }, [cart, loaded]);

  const items = sources.flatMap((src, index) => cart.includes(src) ? [{ src, position: index + 1 }] : []);
  function toggle(src: string, position: number) {
    setPaymentError("");
    setCart(current => current.includes(src) ? current.filter(item => item !== src) : [...current, src]);
    setMessage("Foto " + position + (cart.includes(src) ? " retirada del carrito." : " agregada al carrito."));
  }

  async function checkout() {
    if (!checkoutReady || paying || items.length === 0) return;
    setPaying(true);
    setPaymentError("");
    try {
      const response = await fetch("/api/fotos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: items.map(({ src }) => src.split("/").at(-1)) }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") {
        setPaymentError(typeof result.error === "string" ? result.error : "No pudimos abrir el pago.");
        return;
      }
      window.location.assign(result.url);
    } catch {
      setPaymentError("No pudimos abrir el pago. Inténtalo nuevamente.");
    } finally {
      setPaying(false);
    }
  }

  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950">
      <span className="flex items-center gap-2"><Info size={18} className="shrink-0" />Toca una foto para ampliarla o marca el círculo para agregarla al carrito.</span>
      {price && <strong>{clp.format(price)} CLP por foto</strong>}
    </div>
    <ul aria-label="Fotografías de la carrera" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
      {sources.map((src, index) => <PhotoPreview key={src} src={src} position={index + 1} ready={loaded && !paying}
        inCart={cart.includes(src)} onSelect={() => toggle(src, index + 1)} />)}
    </ul>
    <div className="fixed inset-x-0 bottom-0 z-20 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
        <span role="status" className="sr-only">{message}</span>
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-6">
          <span className="text-xs text-zinc-300 sm:text-sm">{items.length === 1 ? "1 foto" : items.length + " fotos"} en el carrito</span>
          {price && <strong className="text-sm sm:text-lg">Total {clp.format(price * items.length)}</strong>}
        </div>
        <a href="#carrito-de-fotos" className="flex min-h-12 items-center gap-2 rounded-full bg-orange-700 px-4 text-sm font-bold hover:bg-orange-800 sm:px-6">
          <ShoppingCart size={18} aria-hidden="true" /> Ir al carrito
        </a>
      </div>
    </div>
    <section id="carrito-de-fotos" tabIndex={-1} aria-labelledby="photo-cart-heading" className="mt-8 scroll-mt-44 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7">
      <h2 id="photo-cart-heading" className="text-xl font-black text-zinc-950">Carrito de compra</h2>
      {items.length ? <>
        <ul className="mt-3 divide-y divide-zinc-200">
          {items.map(({ src, position }) => <li key={src} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3 text-sm font-semibold [-webkit-touch-callout:none]" onContextMenu={event => event.preventDefault()}>
              <img src={src} alt="" draggable={false} loading="lazy" className="pointer-events-none h-12 w-12 select-none rounded-md bg-zinc-100 object-contain" />
              Fotografía {position}
            </div>
            <button type="button" aria-label={`Quitar foto ${position} del carrito`} className="min-h-11 rounded-lg px-3 text-sm font-bold text-orange-800 hover:bg-orange-50"
              disabled={paying} onClick={() => toggle(src, position)}>Quitar</button>
          </li>)}
        </ul>
        {price && <p className="mt-4 text-sm font-semibold text-zinc-900">Total de prueba {clp.format(items.length * price)} CLP · {clp.format(price)} por foto</p>}
        {checkoutReady ? <button type="button" disabled={paying} onClick={checkout}
          className="mt-4 min-h-12 rounded-xl bg-orange-700 px-5 font-bold text-white hover:bg-orange-800 disabled:opacity-60">
          {paying ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago (prueba)"}
        </button> : <p className="mt-3 text-sm text-zinc-600">Mercado Pago de prueba está pendiente de configurar.</p>}
        {paymentError && <p role="alert" className="mt-3 text-sm text-red-800">{paymentError}</p>}
      </> : <p className="mt-3 text-sm text-zinc-600">Tu carrito está vacío.</p>}
    </section>
  </>;
}
