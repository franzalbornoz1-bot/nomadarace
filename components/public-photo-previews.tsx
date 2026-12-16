"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";

const cartStorageKey = "nomada-race:photo-cart:v1";
const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

function PhotoPreview({ src, position, selected, inCart, onSelect }: {
  src: string; position: number; selected: boolean; inCart: boolean; onSelect: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return <li className={`overflow-hidden rounded-2xl border bg-white ${selected ? "border-orange-600 ring-2 ring-orange-600" : "border-zinc-200"}`}>
    <div onContextMenu={event => event.preventDefault()}
      className="grid h-64 place-items-center bg-zinc-100 [touch-action:pan-y_pinch-zoom] [-webkit-touch-callout:none]">
      {failed ? <span className="p-4 text-center text-sm text-zinc-600">Vista previa no disponible</span> :
        <img src={src} alt={`Fotografía ${position} del álbum`} loading={position <= 2 ? "eager" : "lazy"}
          decoding="async" draggable={false} onError={() => setFailed(true)}
          className="pointer-events-none block h-full min-h-0 w-full select-none object-contain [-webkit-user-drag:none]" />}
    </div>
    <button type="button" aria-label={inCart ? `Foto ${position} en el carrito` : `Seleccionar foto ${position}`}
      aria-pressed={selected} disabled={inCart || failed} onClick={onSelect}
      className={`flex min-h-12 w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold ${selected ? "bg-orange-50 text-orange-900" : "text-zinc-800 hover:bg-zinc-50"} disabled:text-zinc-500`}>
      {(selected || inCart) && <Check size={16} aria-hidden="true" />}
      {inCart ? "En el carrito" : selected ? "Seleccionada" : "Seleccionar"}
    </button>
  </li>;
}

export function PublicPhotoPreviews({ sources, price, checkoutReady }: { sources: string[]; price: number | null; checkoutReady: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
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
  const selection = sources.filter(src => selected.includes(src) && !cart.includes(src));

  function addSelected() {
    if (!selection.length) return;
    setCart(current => [...new Set([...current, ...selection])]);
    setSelected([]);
    setMessage(selection.length === 1 ? "Se agregó una foto al carrito." : `Se agregaron ${selection.length} fotos al carrito.`);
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
    <div className="sticky top-0 z-10 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm sm:p-4">
      <span className="text-sm font-semibold text-zinc-700" aria-live="polite">{selection.length === 1 ? "1 foto seleccionada" : `${selection.length} fotos seleccionadas`}</span>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!loaded || selection.length === 0} onClick={addSelected}
          className="min-h-11 rounded-xl bg-orange-700 px-4 py-2 text-sm font-bold text-white hover:bg-orange-800 disabled:bg-zinc-200 disabled:text-zinc-600">
          Agregar al carrito
        </button>
        <a href="#carrito-de-fotos" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-300 px-4 py-2 text-sm font-bold text-zinc-900 hover:bg-zinc-50">
          <ShoppingCart size={17} aria-hidden="true" /> Carrito ({items.length})
        </a>
      </div>
      <span className="sr-only" role="status">{message}</span>
    </div>
    <ul aria-label="Fotografías de la carrera" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sources.map((src, index) => <PhotoPreview key={src} src={src} position={index + 1} selected={selected.includes(src)}
        inCart={cart.includes(src)} onSelect={() => setSelected(current => current.includes(src) ? current.filter(item => item !== src) : [...current, src])} />)}
    </ul>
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
              onClick={() => {
                setCart(current => current.filter(item => item !== src));
                setMessage(`Se quitó la foto ${position} del carrito.`);
              }}>Quitar</button>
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
