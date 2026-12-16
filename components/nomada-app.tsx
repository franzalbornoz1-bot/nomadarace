"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle, ArrowRight, BarChart3, CalendarDays, CalendarPlus, Camera, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleDollarSign, CircleUserRound, Clock3, Download,
  FileImage, Heart, ImagePlus, Images, Instagram, LayoutDashboard, LogOut, Mail,
  MapPin, Menu, Moon, MoreHorizontal, Package, PanelLeftClose, Plus, ScanFace, Search,
  Settings2, ShoppingBag, SlidersHorizontal, Sparkles, Tag, Ticket, TrendingUp,
  Sun, UploadCloud, UserRound, Users, Wallet, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { clients, events, orders, photoCards, photographers, type EventStatus, type RaceEvent } from "@/lib/demo-data";
import { calendarRaceDescription, calendarRaces, type CalendarRace } from "@/lib/calendar-2026";
import { CALENDAR_2027_MONTHS, calendarRaces2027 } from "@/lib/calendar-2027";
import { getBlogPublicationDate } from "@/lib/blog-publication";
import { activeEventDetail } from "@/lib/event-details";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const PHOTO_STORE_URL = "https://nomadarace.fotop.com/";
const SANTANDER_RACE_URL = "https://nomadarace.fotop.com/events/santander-rock-n-roll-running/e/348604";
const SANTIAGO_10K_PHOTO_URL = "https://nomadarace.fotop.com/events/marley-coffee-stgo-10k/e/349044";
const GLORIAS_RACE_URL = "https://nomadarace.fotop.com/events/corrida-glorias-del-ejercito-2026/e/332429";
const IDEAL_GLOBAL_RACE_URL = "https://nomadarace.fotop.com/events/ideal-global-race/e/333466";
const CORRAMOS_JUNTAS_RACE_URL = "https://nomadarace.fotop.com/events/corramos-juntas/e/345521";
const HOME_GALLERY_IMAGES = ["/home-photo-1.jpg", "/home-photo-2.jpg", "/home-photo-3.jpg", "/home-photo-4.jpg", "/home-photo-5.jpg", "/home-photo-6.jpg"] as const;
const CONTACT_EMAIL = "contacto@nomadafilms.cl";
const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;
const CALENDAR_MONTHS = ["Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] as const;
const CALENDAR_MONTH_TABS = [
  { key: "2026-11", month: "Noviembre", year: 2026 },
  { key: "2026-12", month: "Diciembre", year: 2026 },
  ...CALENDAR_2027_MONTHS.map((month, index) => ({
    key: `2027-${String(index + 1).padStart(2, "0")}`,
    month,
    year: 2027,
  })),
];
const UNIFIED_CALENDAR_RACES: CalendarRace[] = [
  ...calendarRaces.filter(race => race.month === "Noviembre" || race.month === "Diciembre"),
  ...calendarRaces2027.map(race => {
    const monthIndex = Number(race.date.slice(5, 7)) - 1;
    return {
      month: CALENDAR_2027_MONTHS[monthIndex],
      year: 2027 as const,
      day: Number(race.date.slice(8, 10)),
      weekday: new Intl.DateTimeFormat("es-CL", { weekday: "long", timeZone: "UTC" })
        .format(new Date(`${race.date}T12:00:00Z`)),
      name: race.name,
      city: race.city,
      distances: race.distances,
      note: race.note,
    };
  }),
];
const NOMADA_COVERAGE_NAMES = new Set(["The Color Run Santiago", "FEDACHI Marathon", "Corrida TECHO-Chile", "Maratón de Melipilla"]);
const NOMADA_COVERAGE_SLUGS: Record<string, string> = {
  "The Color Run Santiago": "the-color-run-santiago",
  "FEDACHI Marathon": "fedachi-marathon",
  "Corrida TECHO-Chile": "corrida-techo-chile",
  "Maratón de Melipilla": "maraton-de-melipilla",
};
const EVENT_LOGOS: Record<string, string> = {
  "The Color Run Santiago": "/event-logos/color-run-2026.png",
  "FEDACHI Marathon": "/event-logos/fedachi.png",
  "Corrida TECHO-Chile": "/event-logos/techo.png",
};
const COVERAGE_EVENT_META: Record<string, { mapUrl: string; startIso: string }> = {
  "The Color Run Santiago": { mapUrl: "https://www.google.com/maps/search/?api=1&query=Ciudad+Empresarial+Huechuraba+Santiago", startIso: "2026-11-08T09:00:00-03:00" },
  "FEDACHI Marathon": { mapUrl: "https://www.google.com/maps/search/?api=1&query=Estadio+Nacional+Santiago", startIso: "2026-11-15T06:30:00-03:00" },
  "Corrida TECHO-Chile": { mapUrl: "https://www.google.com/maps/search/?api=1&query=Plaza+Bulnes+Santiago", startIso: "2026-11-22T09:00:00-03:00" },
  "Maratón de Melipilla": { mapUrl: "https://www.google.com/maps/search/?api=1&query=Ruta+G-800+camino+a+Cuncumen+Melipilla", startIso: "2026-11-29T09:00:00-03:00" },
};

function trackAction(name: string, properties: Record<string, string>) {
  void track(name, properties);
  window.gtag?.("event", name, properties);
}

function calendarRaceDateKey(race: CalendarRace) {
  const month = CALENDAR_2027_MONTHS.findIndex(item => item === race.month) + 1;
  return `${race.year ?? 2026}-${String(month).padStart(2, "0")}-${String(race.day).padStart(2, "0")}`;
}

function calendarRaceCategory(race: CalendarRace) {
  const text = `${race.name} ${race.distances} ${race.note ?? ""}`.toLowerCase();
  if (text.includes("trail") || text.includes("sky") || text.includes("montaña")) return "Trail";
  if (text.includes("marat") || text.includes("42 km")) return "Maratón";
  if (text.includes("kids") || text.includes("dog") || text.includes("familiar")) return "Familiar";
  if (text.includes("10 km") || text.includes("10k")) return "10K";
  return "5K";
}

const EVENT_DATE_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;
function raceEventDateKey(date: string) {
  const match = /^(\d{1,2}) de ([a-záéíóú]+), (\d{4})$/i.exec(date);
  if (!match) return "";
  const month = EVENT_DATE_MONTHS.findIndex(name => name === match[2].toLowerCase()) + 1;
  return month ? `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}` : "";
}

function chileTodayKey() {
  // Compose ISO YYYY-MM-DD explicitly; locale string output differs between browsers.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function useChileToday() {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const updateToday = () => setToday(chileTodayKey());
    updateToday();
    const interval = window.setInterval(updateToday, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return today;
}

function useCurrentTime() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    updateNow();
    const interval = window.setInterval(updateNow, 1_000);
    return () => window.clearInterval(interval);
  }, []);

  return now;
}

const PUBLIC_LINKS = [
  ["Inicio", "/"], ["Eventos", "/eventos"], ["FEDACHI Marathon", "/eventos/fedachi-marathon"], ["Blog", "/blog"], ["Comprar fotos", PHOTO_STORE_URL], ["Ayuda", "/preguntas-frecuentes"],
] as const;

function Logo({ inverse = false, small = false }: { inverse?: boolean; small?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const syncTheme = () => setDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    window.addEventListener("nomada-theme-change", syncTheme);
    return () => window.removeEventListener("nomada-theme-change", syncTheme);
  }, []);
  const size = small ? "w-32 sm:w-36" : "w-32 sm:w-44";
  const imageClass = cn("h-8 sm:h-10 object-cover object-center transition-opacity duration-300", size);
  if (inverse) return <Link href="/" className="inline-flex items-center" aria-label="Nómada Race, inicio">
    <img src="/nomada-race-wordmark-night.png" alt="Nómada Race" width="440" height="100" fetchPriority="low" decoding="async" className={cn(imageClass, "hover:opacity-80")} />
  </Link>;

  return <Link href="/" className="inline-flex items-center" aria-label="Nómada Race, inicio">
    <img src={dark ? "/nomada-race-wordmark-night.png" : "/nomada-race-wordmark-day.png"} alt="Nómada Race" width="440" height="100" fetchPriority="high" decoding="async" className={cn(imageClass, "hover:opacity-75")} />
  </Link>;
}

function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )nomada-theme=([^;]+)/);
    const stored = match ? decodeURIComponent(match[1]) : window.localStorage.getItem("nomada-theme");
    const nextDark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const root = document.documentElement;
    root.classList.toggle("dark", nextDark);
    root.dataset.theme = nextDark ? "dark" : "light";
    root.style.colorScheme = nextDark ? "dark" : "light";
    setDark(nextDark);
  }, []);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    const theme = nextDark ? "dark" : "light";
    const root = document.documentElement;
    root.classList.toggle("dark", nextDark);
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    window.localStorage.setItem("nomada-theme", theme);
    document.cookie = `nomada-theme=${theme}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new Event("nomada-theme-change"));
    setDark(nextDark);
  };

  return <button type="button" onClick={toggleTheme} aria-pressed={dark} aria-label={dark ? "Cambiar a modo día" : "Cambiar a modo noche"} title={dark ? "Cambiar a modo día" : "Cambiar a modo noche"} className={cn("theme-toggle group inline-flex items-center justify-center rounded-full border border-zinc-200 bg-white/70 font-bold text-zinc-600 shadow-sm transition-[transform,background-color,border-color,box-shadow] duration-300 hover:-translate-y-px hover:border-brand-neon hover:text-brand-neon hover:shadow-md active:scale-[.97]", compact ? "h-10 w-10" : "h-10 gap-2 px-3")}>
    <span className="grid h-6 w-6 place-items-center rounded-full bg-zinc-950 text-white transition-transform duration-500 group-hover:rotate-[18deg]">{dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}</span>
    {!compact && <span className="hidden text-xs xl:inline">{dark ? "Modo día" : "Modo noche"}</span>}
  </button>;
}

function StatusPill({ status }: { status: EventStatus | string }) {
  const style = status === "Fotos listas" ? "bg-emerald-100 text-emerald-800" : status === "Preventa" ? "bg-orange-100 text-orange-800" : status === "Pagado" || status === "Activo" || status === "Activa" || status === "Completado" ? "bg-emerald-100 text-emerald-800" : status === "Pendiente" || status === "Procesando" ? "bg-amber-100 text-amber-800" : status === "Reembolsado" || status === "Error" ? "bg-rose-100 text-rose-800" : "bg-zinc-100 text-zinc-600";
  return <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold", style)}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

function EventCard({ event, priority = false }: { event: RaceEvent; priority?: boolean }) {
  const purchaseUrl = photoUrlForRaceName(event.name);
  const hasDedicatedAlbum = purchaseUrl !== PHOTO_STORE_URL;
  return <article className="glass-panel interactive-card group overflow-hidden rounded-3xl">
    <Link href={`/eventos/${event.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-zinc-900">
      <img src={event.cover} alt={`Corredores en ${event.name}`} loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]" />
      <div className={cn("absolute inset-0 bg-gradient-to-t opacity-90", event.color)} />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-brand-carbon/25 to-transparent" />
      <div className="absolute left-4 top-4"><StatusPill status={event.status} /></div>
      <div className="absolute bottom-4 left-4 grid h-12 w-12 place-items-center rounded-2xl border border-white/80 bg-white/88 text-center text-[10px] font-black leading-tight text-zinc-950 shadow-lg backdrop-blur"><span>{event.shortDate.split(" ")[0]}</span><span>{event.shortDate.split(" ")[1]}</span></div>
    </Link>
    <div className="p-5 sm:p-6">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-500"><MapPin className="h-3.5 w-3.5 text-orange-500" />{event.city}</div>
      <h3 className="text-lg font-black tracking-tight text-zinc-950">{event.name}</h3>
      <p className="mt-1 text-sm text-zinc-500">{event.date}</p>
      <a href={purchaseUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "event_card", event: event.name })} className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 text-sm font-extrabold text-zinc-950 group-hover:text-orange-600">{hasDedicatedAlbum ? "Buscar y comprar fotos" : "Ver tienda Fotop"}<ArrowRight className="h-4 w-4" /></a>
    </div>
  </article>;
}

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const showPhotographerLogin = process.env.NEXT_PUBLIC_PHOTOGRAPHER_PORTAL_ENABLED === "true";
  const photographerLoginUrl = "https://nomada-race-dev.vercel.app/home-2/fotografo/login";
  return <header className="premium-nav sticky top-0 z-40 border-b">
    <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between px-4 sm:h-[4.5rem] sm:px-5 lg:px-8">
      <Logo />
      <nav className="hidden items-center gap-7 lg:flex">{PUBLIC_LINKS.map(([label, href]) => <Link key={href} href={href} className={cn("text-sm font-semibold transition-colors duration-200 hover:text-brand-neon", label === "Comprar fotos" ? "text-brand-carbon" : "text-zinc-500")}>{label}</Link>)}</nav>
      <div className="hidden items-center gap-3 lg:flex">{showPhotographerLogin && <Link href={photographerLoginUrl} className="whitespace-nowrap rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-700">Acceso fotógrafos</Link>}<ThemeToggle compact={showPhotographerLogin} /></div>
      <div className="flex items-center gap-2 lg:hidden"><ThemeToggle compact /><button onClick={() => setOpen(!open)} aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-full border border-zinc-200 bg-white/70 shadow-sm transition hover:border-brand-neon hover:shadow-md" aria-label={open ? "Cerrar menú" : "Abrir menú"}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button></div>
    </div>
    {open && <div className="border-t border-white/70 bg-white/84 px-5 py-5 shadow-lg backdrop-blur-xl lg:hidden"><nav className="grid gap-2">{PUBLIC_LINKS.map(([label, href]) => <Link onClick={() => setOpen(false)} key={href} href={href} className="rounded-xl px-3 py-3 font-semibold text-zinc-700 transition hover:bg-orange-50 hover:text-brand-neon">{label}</Link>)}{showPhotographerLogin && <Link href={photographerLoginUrl} onClick={() => setOpen(false)} className="mt-2 rounded-xl bg-orange-600 px-3 py-3 text-center font-bold text-white hover:bg-orange-700">Acceso fotógrafos</Link>}</nav></div>}
  </header>;
}

function Footer() {
  return <footer className="bg-zinc-950 text-white"><div className="mx-auto max-w-7xl px-5 py-14 lg:px-8"><div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><Logo inverse /><p className="mt-5 max-w-xs text-sm leading-6 text-zinc-400">Tu esfuerzo merece un lugar para quedarse. Encuentra y compra tus fotos profesionales de carrera.</p></div><FooterLinks title="Comprar fotos" links={[["Buscar mis fotos", PHOTO_STORE_URL], ["Eventos disponibles", "/eventos"], ["Packs y precios", "/packs-y-precios"]]} /><FooterLinks title="Ayuda" links={[["Preguntas frecuentes", "/preguntas-frecuentes"], ["Contáctanos", CONTACT_MAILTO]]} /><div><p className="mb-4 text-sm font-black">Hablemos</p><a href={CONTACT_MAILTO} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-lime-300"><Mail className="h-4 w-4" />{CONTACT_EMAIL}</a><div className="mt-5 flex gap-2"><Social href="https://www.instagram.com/nomadarace.cl/" icon={Instagram} label="Instagram de Nómada Race" /><a href="https://www.facebook.com/nomadarace.cl" target="_blank" rel="noreferrer" aria-label="Facebook de Nómada Race" className="grid h-9 w-9 place-items-center rounded-full bg-zinc-800 font-black text-zinc-300 transition hover:bg-[#1877f2] hover:text-white">f</a></div></div></div><div className="mt-12 flex flex-col justify-between gap-3 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row"><span>© 2026 Nómada Race.</span><span className="flex gap-3"><Link href="/privacidad" className="transition hover:text-white">Privacidad</Link><span>·</span><Link href="/terminos" className="transition hover:text-white">Términos</Link></span></div></div></footer>;
}
function Social({ icon: Icon, href, label }: { icon: LucideIcon; href: string; label: string }) { return <a href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-zinc-800 text-zinc-300 transition hover:bg-orange-500 hover:text-white"><Icon className="h-4 w-4" /></a>; }
function FooterLinks({ title, links }: { title: string; links: readonly (readonly [string, string])[] }) { return <div><p className="mb-4 text-sm font-black">{title}</p><div className="grid gap-3">{links.map(([label, href]) => <Link key={`${href}-${label}`} href={href} className="text-sm text-zinc-400 transition hover:text-lime-300">{label}</Link>)}</div></div>; }

function SectionHeading({ title, copy, action }: { eyebrow?: string; title: string; copy?: string; action?: React.ReactNode }) { return <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 className="text-3xl font-black tracking-[-.055em] text-zinc-950 sm:text-4xl">{title}</h2>{copy && <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-500">{copy}</p>}</div>{action}</div>; }

const GLORIAS_CARD_START = new Date("2026-09-13T00:00:00-03:00").getTime();
const GLORIAS_EVENT_NAME = "Corrida Glorias del Ejército";
const IDEAL_GLOBAL_RACE_NAME = "Ideal Global Race";
const FEATURED_RACE_NAME = "Corramos Juntas – Cáncer de Mamas";
const SANTANDER_RACE_NAME = "Santander Rock ‘n’ Roll Running Series";
const SANTIAGO_ASICS_RACE_NAME = "STGO10K by ASICS";
const HIDDEN_HOME_RACE_NAME = "Media Maratón Cuesta Lastarria Loncoche";

function photoUrlForRaceName(name: string) {
  if (name === "FEDACHI Marathon") return FEDACHI_PHOTOS_URL;
  if (name === "DOGCIAL RUN 3") return DOGCIAL_RUN_PHOTOS_URL;
  if (name === "Corrida por la Vida Yo Mujer") return VIDA_RACE_PHOTOS_URL;
  if (name === "Media Maratón de Mujeres de Santiago") return MEDIA_MARATON_SANTIAGO_PHOTOS_URL;
  if (name === SANTANDER_RACE_NAME) return SANTANDER_RACE_URL;
  if (name === SANTIAGO_ASICS_RACE_NAME) return SANTIAGO_10K_PHOTO_URL;
  if (name === GLORIAS_EVENT_NAME) return GLORIAS_RACE_URL;
  if (name === IDEAL_GLOBAL_RACE_NAME) return IDEAL_GLOBAL_RACE_URL;
  if (name === FEATURED_RACE_NAME) return CORRAMOS_JUNTAS_RACE_URL;
  return PHOTO_STORE_URL;
}

const DOGCIAL_RUN_PHOTOS_URL = "https://nomadarace.fotop.com/events/3ra-edicion-dogcial-run-2026/e/355186";
const FEDACHI_PHOTOS_URL = "https://nomadarace.fotop.com/events/fedachi-marathon-2026-sudamericano/e/362294";
const VIDA_RACE_PHOTOS_URL = "https://nomadarace.fotop.com/events/corrida-por-la-vida-yo-mujer/e/352492";
// Official Fotop listing for the August 30 Santiago half-marathon (the verified link uses the original store hostname).
const MEDIA_MARATON_SANTIAGO_PHOTOS_URL = "https://misfotos.nomadarace.cl/events/medio-maraton-de-santiago/e/330033";
function PublicShell({ children }: { children: React.ReactNode }) { const pathname = usePathname(); return <div className="min-h-screen bg-brand-pure"><PublicHeader />{pathname === "/eventos/detalles" && <div className="border-b border-orange-200 bg-orange-50"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 lg:px-8"><p className="text-sm font-bold text-orange-950">¿Buscas tus recuerdos de DOGCIAL RUN 3?</p><a href={DOGCIAL_RUN_PHOTOS_URL} target="_blank" rel="noreferrer" onClick={() => trackAction("photo_search_click", { placement: "event_detail_top_cta", event: "DOGCIAL RUN 3" })}><Button className="h-10 px-4 text-sm">Encontrar tus fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div></div>}{children}<Footer /></div>; }

type FeaturedPhotoAlbum = { title: string; href: string };

function FeaturedCover() {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/fotos/portada", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data?.url) setUrl(data.url); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return url ? <img src={url} alt="" width={112} height={112} loading="lazy" className="size-28 rounded-2xl object-cover" /> : null;
}

function HomePage({ featuredPhotoAlbum, showAlbumDirectory }: { featuredPhotoAlbum?: FeaturedPhotoAlbum; showAlbumDirectory?: boolean }) {
  const today = useChileToday();
  const effectiveToday = today ?? chileTodayKey();
  const upcomingRaces = calendarRaces
    .filter(race => race.name !== HIDDEN_HOME_RACE_NAME && calendarRaceDateKey(race) > effectiveToday)
    .sort((a, b) => calendarRaceDateKey(a).localeCompare(calendarRaceDateKey(b)));
  const coverageRaces = upcomingRaces.filter(race => NOMADA_COVERAGE_NAMES.has(race.name)).slice(0, 4);
  const otherUpcomingRaces = upcomingRaces.filter(race => !NOMADA_COVERAGE_NAMES.has(race.name)).slice(0, 6);
  // Esta lista se habilita manualmente cuando el álbum de un evento está listo.
  // Así, el bloque “Revive la carrera” no se llena solo con carreras que ya pasaron.
  const racePhotoLinks: Record<string, string> = {
    "FEDACHI Marathon": FEDACHI_PHOTOS_URL,
    "DOGCIAL RUN 3": DOGCIAL_RUN_PHOTOS_URL,
    "Corrida por la Vida Yo Mujer": VIDA_RACE_PHOTOS_URL,
    [IDEAL_GLOBAL_RACE_NAME]: IDEAL_GLOBAL_RACE_URL,
    "Media Maratón de Mujeres de Santiago": MEDIA_MARATON_SANTIAGO_PHOTOS_URL,
    [GLORIAS_EVENT_NAME]: GLORIAS_RACE_URL,
    [FEATURED_RACE_NAME]: CORRAMOS_JUNTAS_RACE_URL,
    [SANTANDER_RACE_NAME]: SANTANDER_RACE_URL,
    [SANTIAGO_ASICS_RACE_NAME]: SANTIAGO_10K_PHOTO_URL,
  };
  const reviveRaces = ["FEDACHI Marathon", "DOGCIAL RUN 3", "Corrida por la Vida Yo Mujer", SANTIAGO_ASICS_RACE_NAME, SANTANDER_RACE_NAME, FEATURED_RACE_NAME, IDEAL_GLOBAL_RACE_NAME, GLORIAS_EVENT_NAME]
    .map(name => calendarRaces.find(race => race.name === name))
    .filter((race): race is (typeof calendarRaces)[number] => Boolean(race))
    .sort((a, b) => calendarRaceDateKey(b).localeCompare(calendarRaceDateKey(a)))
    .slice(0, 4);
  return <><PublicShell>
    <main>
      <section className="home-hero relative isolate min-h-[35rem] overflow-hidden bg-[#F7F8FC] sm:min-h-[40rem]">
        <div className="home-hero-wash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,.98)_0%,_rgba(255,255,255,.84)_37%,_rgba(247,248,252,.42)_70%)]" />
        <div className="pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full bg-brand-neon/10 blur-[100px]" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[0]} className="-left-9 top-20 h-32 w-24 sm:left-4 sm:h-36 sm:w-28 lg:left-9 lg:h-44 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[1]} className="left-[11%] top-9 hidden h-28 w-28 md:block lg:left-[13%] lg:h-32 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[2]} className="bottom-12 left-7 hidden h-36 w-44 sm:block lg:bottom-16 lg:left-12 lg:h-44 lg:w-52" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[3]} className="bottom-16 left-[17%] hidden h-28 w-36 lg:block" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[4]} className="right-5 top-14 hidden h-36 w-28 sm:block lg:right-10 lg:h-44 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[5]} className="right-[12%] top-44 hidden h-28 w-32 md:block lg:right-[15%] lg:h-36 lg:w-40" />
        <div className="relative mx-auto grid min-h-[35rem] max-w-4xl place-items-center px-5 py-14 text-center sm:min-h-[40rem] sm:py-20">
          <div className="animate-reveal w-full">
            <p className="mb-5 text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE · FOTOS PROFESIONALES DE CARRERAS EN CHILE</p>
            <h1 className="text-[2.65rem] font-black leading-[.9] tracking-[-.08em] text-brand-carbon sm:text-7xl lg:text-8xl">TU FOTO YA<br />ESTÁ LISTA.<br /><span className="text-brand-neon">BÚSCALA AQUÍ.</span></h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-zinc-600 sm:mt-7 sm:text-lg">Ya puedes encontrar las fotos de tu última carrera. Capturamos tus mejores momentos para que revivas cada kilómetro y descargues tus fotografías favoritas.</p>
            <Link href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "hero", destination: "photo_store" })} className="mt-7 inline-flex sm:mt-8"><Button className="h-12 px-6 text-sm">Buscar mi álbum <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
        </div>
      </section>

      {(featuredPhotoAlbum || showAlbumDirectory) && <section className="mx-auto max-w-7xl px-5 pt-8 lg:px-8" aria-label="Álbumes de fotos">
        {featuredPhotoAlbum && <div className="flex flex-col items-start gap-5 rounded-3xl border border-orange-200 bg-[#FFF0E8] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <FeaturedCover />
          <div className="flex-1">
            <p className="text-xs font-black uppercase tracking-widest text-orange-700">Las fotos de esta carrera ya están listas</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl">{featuredPhotoAlbum.title}</h2>
          </div>
          <Link href={featuredPhotoAlbum.href} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-orange-600 px-5 py-3 font-bold text-white hover:bg-orange-700">
            Ver las fotos <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>}
        {showAlbumDirectory && <Link href="/fotos" className="mt-4 inline-flex min-h-12 items-center gap-3 rounded-xl border border-orange-200 bg-white px-5 py-3 font-bold text-orange-800 transition hover:border-orange-400 hover:bg-orange-50">
          Ver todos los álbumes <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>}
      </section>}

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20"><SectionHeading title="Revive la carrera" copy="Tus recuerdos ya están listos. Busca y compra las fotos de las carreras que vivimos juntos." /><Link href={PHOTO_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "revive_races_featured", event: "Gana Chile", destination: "photo_store" })} className="group mb-4 flex min-h-28 w-full items-center justify-between gap-4 rounded-3xl bg-orange-500 px-6 py-6 text-white shadow-[0_16px_36px_rgba(254,92,19,.25)] transition hover:bg-orange-600 sm:px-8"><span className="flex flex-col gap-1"><span className="text-xs font-black uppercase tracking-[.16em] text-white">Fotos disponibles</span><span className="text-3xl font-black leading-tight tracking-[-.05em] text-white sm:text-4xl">Gana Chile</span></span><ArrowRight className="h-7 w-7 shrink-0 text-white transition group-hover:translate-x-1" /></Link><div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">{reviveRaces.map(race => <PhotoRaceNameCard key={`${race.month}-${race.day}-${race.name}`} race={race} photoUrl={racePhotoLinks[race.name]} />)}</div><div className="mt-6"><Link href={PHOTO_STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-orange-500 px-7 py-4 text-base font-black text-white shadow-[0_12px_28px_rgba(249,115,22,.22)] transition hover:bg-orange-600 sm:text-lg" onClick={() => trackAction("photo_search_click", { placement: "revive_races", destination: "photo_store" })}>Ver todas las fotos <ArrowRight className="h-5 w-5" /></Link></div></section>

      <section className="bg-[#FFF0E8]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 lg:grid-cols-[.85fr_1.15fr] lg:px-8"><div className="self-center"><h2 className="text-4xl font-black leading-none tracking-[-.06em] text-zinc-950 sm:text-5xl">Tu foto puede<br />estar esperándote.</h2><p className="mt-5 max-w-md leading-7 text-zinc-600">Usa una selfie para encontrar las fotos que cuentan cómo viviste la carrera.</p><Link href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "waiting_photo", destination: "photo_store" })}><Button className="mt-7">Buscar mis fotos <ScanFace className="ml-2 h-4 w-4" /></Button></Link></div><div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-3"><PhotoMosaic src={HOME_GALLERY_IMAGES[0]} className="mt-4 sm:mt-8" /><PhotoMosaic src={HOME_GALLERY_IMAGES[1]} /><PhotoMosaic src={HOME_GALLERY_IMAGES[2]} className="mt-6 sm:mt-12" /><PhotoMosaic src={HOME_GALLERY_IMAGES[3]} className="hidden sm:block" /><PhotoMosaic src={HOME_GALLERY_IMAGES[4]} className="hidden sm:mt-8 sm:block" /><PhotoMosaic src={HOME_GALLERY_IMAGES[5]} className="hidden sm:block" /></div></div></section>
      <section className="border-y border-zinc-200 bg-white"><div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:py-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-20 lg:px-8"><div className="mx-auto w-full max-w-[15rem] sm:max-w-[30rem]"><div className="pointer-events-none aspect-square overflow-hidden rounded-full border-[10px] border-[#dce8ee] shadow-[0_24px_60px_rgba(24,28,31,.14)]"><img src="/home-circle.jpg" alt="Corredora celebrando después de una carrera" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full scale-[1.35] select-none object-cover object-[48%_48%]" /></div></div><div className="max-w-2xl text-center lg:text-left"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">MOMENTOS QUE QUEDAN</p><h2 className="mt-4 text-4xl font-black leading-[.95] tracking-[-.065em] text-zinc-950 sm:text-5xl">Lo que lograste<br />merece volver a sentirse.</h2><p className="mt-6 text-lg leading-8 text-zinc-600">No fotografiamos solo el paso por la meta. Buscamos esa mirada, ese gesto y esa energía que hacen que cada carrera sea tuya, para convertirlos en recuerdos que puedas revivir una y otra vez.</p><Link href="/sobre-nomada-race" className="mt-7 inline-flex"><Button variant="dark">Conoce Nómada Race <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></div></section>
      <section className="bg-[#FFF5EF]"><div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><SectionHeading title="Próximas carreras" copy="Estas son las próximas fechas del calendario y las carreras donde estaremos haciendo cobertura fotográfica." action={<Link href="/eventos" className="hidden items-center gap-2 text-sm font-black sm:flex">Ver calendario <ArrowRight className="h-4 w-4" /></Link>} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{coverageRaces.map(race => <HomeRaceCard key={`${race.month}-${race.day}-${race.name}`} race={race} href={`/eventos/${NOMADA_COVERAGE_SLUGS[race.name]}`} spotlight statusLabel="Estaremos ahí" />)}</div><div className="relative isolate mt-10 overflow-hidden rounded-[2rem] border border-orange-300/70 bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300 px-6 py-8 text-[#171c20] shadow-[0_16px_50px_rgba(249,115,22,.30)] sm:px-10 sm:py-10" aria-label="Calendario de carreras 2027 disponible">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-[shimmer_2.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:animate-none" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-yellow-100/50 blur-3xl" />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[.18em] text-orange-950/80">Nueva temporada · 2027</p>
              <h3 className="mt-3 text-3xl font-black leading-tight tracking-[-.055em] sm:text-4xl">¡El calendario 2027 ya está listo!</h3>
              <p className="mt-3 max-w-xl text-base font-semibold leading-7 text-orange-950/90">Descubre las {calendarRaces2027.length} carreras registradas para 2027 y planifica tu temporada por fecha, ciudad y distancia.</p>
            </div>
            <Link href="/eventos" className="inline-flex min-h-14 shrink-0 items-center justify-center gap-3 self-start rounded-2xl bg-zinc-950 px-6 py-4 text-center text-sm font-black text-white shadow-lg transition hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 md:self-center sm:text-base">Ver calendario 2027 <ArrowRight className="h-5 w-5 shrink-0" /></Link>
          </div>
        </div></div></section>
      <div className="mt-10 flex items-center justify-between gap-4"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-700">Más carreras en el calendario</p><Link href="/eventos" className="flex items-center gap-2 text-sm font-black text-zinc-900">Ver calendario <ArrowRight className="h-4 w-4" /></Link></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{otherUpcomingRaces.map(race => <HomeRaceCard key={`${race.month}-${race.day}-${race.name}`} race={race} compact />)}</div>
      <PhotoJourneyExplorer />
      <section className="mx-auto max-w-4xl px-5 py-20"><div className="rounded-[2rem] bg-orange-500 px-7 py-12 text-white sm:px-12"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-100">¿Dudas antes de correr?</p><div className="mt-4 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end"><div><h2 className="text-3xl font-black tracking-[-.06em] sm:text-4xl">Todo lo que necesitas saber, sin perder el ritmo.</h2><p className="mt-4 max-w-xl text-orange-50">Resolvemos las preguntas más frecuentes sobre fotos, preventas y tus recuerdos de carrera.</p></div><Link href="/preguntas-frecuentes"><Button variant="dark" className="shrink-0">Ir a ayuda <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></div></section>
      <section className="relative isolate overflow-hidden bg-zinc-950 text-white"><img src={HOME_GALLERY_IMAGES[4]} alt="Comunidad de corredores compartiendo la energía de una carrera" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none absolute inset-0 h-full w-full select-none scale-105 object-cover blur-[3px]" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/70 to-orange-950/45" /><div className="relative mx-auto flex min-h-[25rem] max-w-5xl flex-col items-center justify-center px-5 py-20 text-center sm:min-h-[30rem]"><p className="text-xs font-black uppercase tracking-[.22em] text-lime-300">COMUNIDAD NÓMADA RACE</p><h2 className="mt-5 max-w-4xl text-4xl font-black leading-[.95] tracking-[-.07em] sm:text-6xl">Más de mil personas ya son parte de la comunidad.</h2><p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-100 sm:text-xl">Te damos la bienvenida a Nómada Race.</p><a href="https://www.instagram.com/nomadarace.cl/" target="_blank" rel="noreferrer" className="mt-8 inline-flex"><Button className="min-h-14 px-8 text-base sm:text-lg">Súmate tú también <Instagram className="ml-3 h-5 w-5" /></Button></a></div></section>
  </main>
  </PublicShell></>;
}


// Private design sandbox. Edit Home2Page independently, never the live HomePage.
function Home2Page() {
  const today = useChileToday();
  const effectiveToday = today ?? chileTodayKey();
  const upcomingRaces = calendarRaces
    .filter(race => race.name !== HIDDEN_HOME_RACE_NAME && calendarRaceDateKey(race) > effectiveToday)
    .sort((a, b) => calendarRaceDateKey(a).localeCompare(calendarRaceDateKey(b)));
  const coverageRaces = upcomingRaces.filter(race => NOMADA_COVERAGE_NAMES.has(race.name)).slice(0, 4);
  // Esta lista se habilita manualmente cuando el álbum de un evento está listo.
  // Así, el bloque “Revive la carrera” no se llena solo con carreras que ya pasaron.
  const racePhotoLinks: Record<string, string> = {
    "FEDACHI Marathon": FEDACHI_PHOTOS_URL,
    "DOGCIAL RUN 3": DOGCIAL_RUN_PHOTOS_URL,
    "Corrida por la Vida Yo Mujer": VIDA_RACE_PHOTOS_URL,
    [IDEAL_GLOBAL_RACE_NAME]: IDEAL_GLOBAL_RACE_URL,
    "Media Maratón de Mujeres de Santiago": MEDIA_MARATON_SANTIAGO_PHOTOS_URL,
    [GLORIAS_EVENT_NAME]: GLORIAS_RACE_URL,
    [FEATURED_RACE_NAME]: CORRAMOS_JUNTAS_RACE_URL,
    [SANTANDER_RACE_NAME]: SANTANDER_RACE_URL,
    [SANTIAGO_ASICS_RACE_NAME]: SANTIAGO_10K_PHOTO_URL,
  };
  const reviveRaces = ["FEDACHI Marathon", "DOGCIAL RUN 3", "Corrida por la Vida Yo Mujer", SANTIAGO_ASICS_RACE_NAME, SANTANDER_RACE_NAME, FEATURED_RACE_NAME, IDEAL_GLOBAL_RACE_NAME, GLORIAS_EVENT_NAME]
    .map(name => calendarRaces.find(race => race.name === name))
    .filter((race): race is (typeof calendarRaces)[number] => Boolean(race))
    .sort((a, b) => calendarRaceDateKey(b).localeCompare(calendarRaceDateKey(a)))
    .slice(0, 4);
  return <><PublicShell>
    <main>
      <section className="home-hero relative isolate min-h-[35rem] overflow-hidden bg-[#F7F8FC] sm:min-h-[40rem]">
        <div className="home-hero-wash pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,.98)_0%,_rgba(255,255,255,.84)_37%,_rgba(247,248,252,.42)_70%)]" />
        <div className="pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full bg-brand-neon/10 blur-[100px]" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[0]} className="-left-9 top-20 h-32 w-24 sm:left-4 sm:h-36 sm:w-28 lg:left-9 lg:h-44 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[1]} className="left-[11%] top-9 hidden h-28 w-28 md:block lg:left-[13%] lg:h-32 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[2]} className="bottom-12 left-7 hidden h-36 w-44 sm:block lg:bottom-16 lg:left-12 lg:h-44 lg:w-52" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[3]} className="bottom-16 left-[17%] hidden h-28 w-36 lg:block" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[4]} className="right-5 top-14 hidden h-36 w-28 sm:block lg:right-10 lg:h-44 lg:w-32" />
        <HeroBackdropPhoto src={HOME_GALLERY_IMAGES[5]} className="right-[12%] top-44 hidden h-28 w-32 md:block lg:right-[15%] lg:h-36 lg:w-40" />
        <div className="relative mx-auto grid min-h-[35rem] max-w-4xl place-items-center px-5 py-14 text-center sm:min-h-[40rem] sm:py-20">
          <div className="animate-reveal w-full">
            <p className="mb-5 text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE · FOTOS PROFESIONALES DE CARRERAS EN CHILE</p>
            <h1 className="text-[2.65rem] font-black leading-[.9] tracking-[-.08em] text-brand-carbon sm:text-7xl lg:text-8xl">TU FOTO YA<br />ESTÁ LISTA.<br /><span className="text-brand-neon">BÚSCALA AQUÍ.</span></h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-zinc-600 sm:mt-7 sm:text-lg">Ya puedes encontrar las fotos de tu última carrera. Capturamos tus mejores momentos para que revivas cada kilómetro y descargues tus fotografías favoritas.</p>
            <Link href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "hero", destination: "photo_store" })} className="mt-7 inline-flex sm:mt-8"><Button className="h-12 px-6 text-sm">Buscar mi álbum <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20"><SectionHeading title="Revive la carrera" copy="Tus recuerdos ya están listos. Busca y compra las fotos de las carreras que vivimos juntos." action={<Link href={PHOTO_STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-orange-500 px-7 py-4 text-base font-black text-white shadow-[0_12px_28px_rgba(249,115,22,.22)] transition hover:bg-orange-600 sm:w-auto sm:text-lg" onClick={() => trackAction("photo_search_click", { placement: "revive_races", destination: "photo_store" })}>Ver todas las fotos <ArrowRight className="h-5 w-5" /></Link>} /><div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">{reviveRaces.map(race => <PhotoRaceNameCard key={`${race.month}-${race.day}-${race.name}`} race={race} photoUrl={racePhotoLinks[race.name]} />)}</div></section>

      <section className="bg-[#FFF0E8]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 lg:grid-cols-[.85fr_1.15fr] lg:px-8"><div className="self-center"><h2 className="text-4xl font-black leading-none tracking-[-.06em] text-zinc-950 sm:text-5xl">Tu foto puede<br />estar esperándote.</h2><p className="mt-5 max-w-md leading-7 text-zinc-600">Usa una selfie para encontrar las fotos que cuentan cómo viviste la carrera.</p><Link href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "waiting_photo", destination: "photo_store" })}><Button className="mt-7">Buscar mis fotos <ScanFace className="ml-2 h-4 w-4" /></Button></Link></div><div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-3"><PhotoMosaic src={HOME_GALLERY_IMAGES[0]} className="mt-4 sm:mt-8" /><PhotoMosaic src={HOME_GALLERY_IMAGES[1]} /><PhotoMosaic src={HOME_GALLERY_IMAGES[2]} className="mt-6 sm:mt-12" /><PhotoMosaic src={HOME_GALLERY_IMAGES[3]} className="hidden sm:block" /><PhotoMosaic src={HOME_GALLERY_IMAGES[4]} className="hidden sm:mt-8 sm:block" /><PhotoMosaic src={HOME_GALLERY_IMAGES[5]} className="hidden sm:block" /></div></div></section>
      <section className="border-y border-zinc-200 bg-white"><div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:py-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-20 lg:px-8"><div className="mx-auto w-full max-w-[15rem] sm:max-w-[30rem]"><div className="pointer-events-none aspect-square overflow-hidden rounded-full border-[10px] border-[#dce8ee] shadow-[0_24px_60px_rgba(24,28,31,.14)]"><img src="/home-circle.jpg" alt="Corredora celebrando después de una carrera" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full scale-[1.35] select-none object-cover object-[48%_48%]" /></div></div><div className="max-w-2xl text-center lg:text-left"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">MOMENTOS QUE QUEDAN</p><h2 className="mt-4 text-4xl font-black leading-[.95] tracking-[-.065em] text-zinc-950 sm:text-5xl">Lo que lograste<br />merece volver a sentirse.</h2><p className="mt-6 text-lg leading-8 text-zinc-600">No fotografiamos solo el paso por la meta. Buscamos esa mirada, ese gesto y esa energía que hacen que cada carrera sea tuya, para convertirlos en recuerdos que puedas revivir una y otra vez.</p><Link href="/sobre-nomada-race" className="mt-7 inline-flex"><Button variant="dark">Conoce Nómada Race <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></div></section>
      <section className="bg-[#FFF5EF]"><div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><SectionHeading title="Próximas carreras" copy="Estas son las próximas fechas del calendario y las carreras donde estaremos haciendo cobertura fotográfica." action={<Link href="/eventos" className="hidden items-center gap-2 text-sm font-black sm:flex">Ver calendario <ArrowRight className="h-4 w-4" /></Link>} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{coverageRaces.map(race => <HomeRaceCard key={`${race.month}-${race.day}-${race.name}`} race={race} href={`/eventos/${NOMADA_COVERAGE_SLUGS[race.name]}`} spotlight statusLabel="Estaremos ahí" />)}</div><div className="relative isolate mt-10 overflow-hidden rounded-[2rem] border border-orange-300/70 bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300 px-6 py-8 text-[#171c20] shadow-[0_16px_50px_rgba(249,115,22,.30)] sm:px-10 sm:py-10" aria-label="Calendario de carreras 2027 disponible">
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-[shimmer_2.8s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:animate-none" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-yellow-100/50 blur-3xl" />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[.18em] text-orange-950/80">Nueva temporada · 2027</p>
              <h3 className="mt-3 text-3xl font-black leading-tight tracking-[-.055em] sm:text-4xl">¡El calendario 2027 ya está listo!</h3>
              <p className="mt-3 max-w-xl text-base font-semibold leading-7 text-orange-950/90">Descubre las {calendarRaces2027.length} carreras registradas para 2027 y planifica tu temporada por fecha, ciudad y distancia.</p>
            </div>
            <Link href="/eventos" className="inline-flex min-h-14 shrink-0 items-center justify-center gap-3 self-start rounded-2xl bg-zinc-950 px-6 py-4 text-center text-sm font-black text-white shadow-lg transition hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 md:self-center sm:text-base">Ver calendario 2027 <ArrowRight className="h-5 w-5 shrink-0" /></Link>
          </div>
        </div></div></section>
      <PhotoJourneyExplorer />
      <section className="mx-auto max-w-4xl px-5 py-20"><div className="rounded-[2rem] bg-orange-500 px-7 py-12 text-white sm:px-12"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-100">¿Dudas antes de correr?</p><div className="mt-4 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end"><div><h2 className="text-3xl font-black tracking-[-.06em] sm:text-4xl">Todo lo que necesitas saber, sin perder el ritmo.</h2><p className="mt-4 max-w-xl text-orange-50">Resolvemos las preguntas más frecuentes sobre fotos, preventas y tus recuerdos de carrera.</p></div><Link href="/preguntas-frecuentes"><Button variant="dark" className="shrink-0">Ir a ayuda <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></div></section>
      <section className="relative isolate overflow-hidden bg-zinc-950 text-white"><img src={HOME_GALLERY_IMAGES[4]} alt="Comunidad de corredores compartiendo la energía de una carrera" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none absolute inset-0 h-full w-full select-none scale-105 object-cover blur-[3px]" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/70 to-orange-950/45" /><div className="relative mx-auto flex min-h-[25rem] max-w-5xl flex-col items-center justify-center px-5 py-20 text-center sm:min-h-[30rem]"><p className="text-xs font-black uppercase tracking-[.22em] text-lime-300">COMUNIDAD NÓMADA RACE</p><h2 className="mt-5 max-w-4xl text-4xl font-black leading-[.95] tracking-[-.07em] sm:text-6xl">Más de mil personas ya son parte de la comunidad.</h2><p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-100 sm:text-xl">Te damos la bienvenida a Nómada Race.</p><a href="https://www.instagram.com/nomadarace.cl/" target="_blank" rel="noreferrer" className="mt-8 inline-flex"><Button className="min-h-14 px-8 text-base sm:text-lg">Súmate tú también <Instagram className="ml-3 h-5 w-5" /></Button></a></div></section>
  </main>
  </PublicShell></>;
}


function RaceDateBadge({ day, weekday, spotlight = false, compact = false }: { day: number; weekday: string; spotlight?: boolean; compact?: boolean }) { return <span className={cn("flex shrink-0 flex-col items-center justify-center rounded-2xl text-center leading-none", compact ? "h-11 w-11 rounded-xl" : "h-14 w-14", spotlight ? "spotlight-inverse border border-white bg-white" : "bg-zinc-950 text-white")}><b className={cn("leading-none", compact ? "text-sm" : "text-xl")}>{String(day).padStart(2, "0")}</b><small className={cn("mt-1 text-[9px] font-bold uppercase tracking-wide", compact && "text-[8px]", spotlight ? "text-[#252a2e]" : "text-zinc-400")}>{weekday.slice(0, 3)}</small></span>; }
function PhotoRaceNameCard({ race, photoUrl, featured = false }: { race: (typeof calendarRaces)[number]; photoUrl?: string; featured?: boolean }) { return <Link href={photoUrl ?? PHOTO_STORE_URL} target="_blank" rel="noreferrer" onClick={() => trackAction("photo_purchase_click", { placement: "revive_races_compact", event: race.name })} style={featured ? { backgroundColor: "#f97316", borderColor: "#f97316", color: "#ffffff" } : undefined} className={cn("group flex min-h-20 items-center justify-between gap-3 rounded-2xl border px-5 py-4 shadow-[0_10px_28px_rgba(24,28,31,.05)] transition hover:-translate-y-0.5", featured ? "border-orange-500 bg-orange-500 text-white shadow-[0_16px_36px_rgba(254,92,19,.25)] hover:border-orange-600 hover:bg-orange-600" : "border-zinc-200 bg-white hover:border-orange-300 hover:shadow-[0_16px_32px_rgba(254,92,19,.12)]")}><span className="flex flex-col gap-1"><span className={cn("text-[9px] font-black uppercase tracking-[.16em]", featured ? "text-orange-100" : "text-orange-600")}>{featured ? "Hoy · fotos disponibles" : "Fotos disponibles"}</span><span className={cn("text-base font-black leading-tight tracking-[-.03em]", featured ? "text-white" : "text-zinc-950")}>{race.name}</span></span><ArrowRight className={cn("h-4 w-4 shrink-0 transition group-hover:translate-x-1", featured ? "text-white" : "text-orange-500")} /></Link>; }
function HomeRaceCard({ race, past = false, photoUrl, href, spotlight = false, compact = false, statusLabel }: { race: (typeof calendarRaces)[number]; past?: boolean; photoUrl?: string; href?: string; spotlight?: boolean; compact?: boolean; statusLabel?: string }) { return <Link href={href ?? photoUrl ?? "/eventos"} onClick={() => trackAction(photoUrl ? "photo_purchase_click" : href ? "event_details_click" : "calendar_click", { placement: "home_race_card", event: race.name })} className={cn("group border shadow-[0_12px_36px_rgba(24,28,31,.06)] transition duration-300 hover:-translate-y-1", compact ? "rounded-2xl p-4" : "rounded-[1.75rem] p-6", spotlight ? "border-orange-500 bg-orange-500 text-white hover:border-orange-600 hover:bg-orange-600 hover:shadow-[0_20px_48px_rgba(254,92,19,.28)]" : "border-zinc-200 bg-white hover:border-orange-200 hover:shadow-[0_20px_48px_rgba(254,92,19,.12)]")}><div className={cn("flex items-start", compact ? "gap-2" : "gap-4")}><RaceDateBadge day={race.day} weekday={race.weekday} spotlight={spotlight} compact={compact} /><div className="min-w-0"><p className={cn("text-[10px] font-black uppercase tracking-[.16em]", compact && "text-[8px] tracking-[.08em]", spotlight ? "text-orange-100" : "text-orange-600")}>{statusLabel ?? (past ? "Carrera realizada" : `${race.month} 2026`)}</p><h3 className={cn("mt-1 font-black leading-tight tracking-[-.035em]", compact ? "text-base" : "text-xl", spotlight ? "text-white" : "text-zinc-950")}>{race.name}</h3>{spotlight && <span className="spotlight-inverse mt-3 inline-flex rounded-full bg-white px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em]">Estaremos ahí</span>}</div></div><div className={cn("mt-5 border-t pt-4 text-sm", compact && "mt-4", spotlight ? "border-white/25 text-orange-50" : "border-zinc-100 text-zinc-600")}><p className="flex items-center gap-2"><MapPin className={cn("h-4 w-4", spotlight ? "text-white" : "text-orange-500")} />{race.city}</p><p className="mt-2 flex items-center gap-2 font-semibold"><span className={cn("grid h-4 w-4 place-items-center rounded-full text-[8px] font-black", spotlight ? "bg-white text-orange-600" : "bg-orange-100 text-orange-700")}>KM</span>{race.distances}</p></div><span className={cn("mt-5 flex items-center gap-2 text-sm font-black", compact && "mt-4", spotlight ? "text-white" : "text-zinc-950 group-hover:text-orange-600")}>{photoUrl ? "Comprar foto" : href ? "Ver detalles" : "Ver en calendario"} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>; }
function HeroBackdropPhoto({ src, className }: { src: string; className: string }) { return <div className={cn("animate-float pointer-events-none absolute overflow-hidden rounded-3xl border border-white/70 bg-brand-pure/50 opacity-40 shadow-[0_22px_52px_rgba(53,58,62,.14)] saturate-[.72]", className)}><img src={src} alt="" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full select-none scale-105 object-cover blur-[.45px]" /></div>; }
function HeroMetric({ value, label }: { value: string; label: string }) { return <div className="px-3 py-6 text-center sm:px-7"><p className="text-2xl font-black tracking-[-.06em] text-lime-300 sm:text-3xl">{value}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-zinc-400 sm:text-xs">{label}</p></div>; }
function PhotoMosaic({ src, className }: { src: string; className?: string }) { return <div className={cn("interactive-card pointer-events-none aspect-[4/5] overflow-hidden rounded-2xl bg-zinc-200 shadow-lg", className)}><img className="pointer-events-none h-full w-full select-none object-cover transition duration-500 hover:scale-105" src={src} alt="Corredor en competencia" loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} /></div>; }

const PHOTO_JOURNEY_STEPS = [
  {
    title: "Sube tu selfie",
    shortLabel: "Busca tus fotos",
    description: "Sube una selfie para encontrar rápidamente tus momentos en la carrera.",
    image: "/steps/nomada-medal-search-transparent.svg",
    alt: "Medalla dorada en 3D con lupa y cintas violetas",
    icon: Camera,
  },
  {
    title: "Elige tus momentos",
    shortLabel: "Elige tus fotos",
    description: "Recorre las fotografías y selecciona las que mejor cuentan tu esfuerzo y tu llegada.",
    image: "/steps/nomada-medal-heart-transparent.svg",
    alt: "Medalla dorada en 3D con corazón y cintas violetas",
    icon: Heart,
  },
  {
    title: "Compra y disfruta",
    shortLabel: "Descarga tus fotos",
    description: "Elige tus fotos favoritas o el álbum completo. Finaliza tu compra y descarga tus recuerdos.",
    image: "/steps/nomada-medal-download-transparent.svg",
    alt: "Medalla dorada en 3D de descarga con cintas violetas",
    icon: Download,
  },
] as const;

function PhotoJourneyExplorer() {
  const [activeStep, setActiveStep] = useState(0);
  const current = PHOTO_JOURNEY_STEPS[activeStep];
  const trackRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  // An absolute overlay avoids the site's overflow-x:hidden ancestors
  // preventing position:sticky from following mobile scrolling.
  // Clamp the overlay between the start and end of this visual section.
  useEffect(() => {
    let frame = 0;
    const reposition = () => {
      frame = 0;
      const track = trackRef.current;
      const controls = controlsRef.current;
      if (!track || !controls || !track.getClientRects().length) return;
      const bounds = track.getBoundingClientRect();
      const visibleViewport = window.visualViewport;
      const visibleBottom = visibleViewport
        ? visibleViewport.offsetTop + visibleViewport.height
        : window.innerHeight;
      const gap = 16;
      const maxOffset = Math.max(0, bounds.height - controls.offsetHeight);
      const offset = Math.max(0, Math.min(maxOffset, visibleBottom - bounds.top - controls.offsetHeight - gap));
      controls.style.transform = `translate3d(0, ${Math.round(offset)}px, 0)`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(reposition);
    };
    reposition();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);


  return (
    <section className="bg-white py-16 text-zinc-950 sm:py-20" aria-labelledby="photo-journey-heading">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">TUS FOTOS EN 3 PASOS</p>
            <h2 id="photo-journey-heading" className="mt-3 text-4xl font-black leading-tight tracking-[-.055em] sm:text-6xl">De la meta a<br />tus recuerdos.</h2>
          </div>
          <a href={PHOTO_STORE_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "photo_journey", destination: "photo_store" })} className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-orange-500 px-6 py-3 text-sm font-black text-[#171c20] transition hover:bg-orange-400 sm:self-auto">
            Buscar mis fotos <ArrowRight className="h-5 w-5" />
          </a>
        </div>

        <div ref={trackRef} className="relative mt-10 sm:mt-12 lg:hidden">
          {/* Elemento 3: controles en una capa flotante, desplazados dentro de esta sección. */}
          <div ref={controlsRef} className="photo-journey-floating pointer-events-none absolute inset-x-0 top-0 z-30 h-20">
            <div className="photo-journey-scroll pointer-events-auto -mx-5 overflow-x-auto px-5 py-2 lg:-mx-8 lg:px-8" aria-label="Explorar los pasos para encontrar tus fotos">
              <div className="mx-auto flex w-max min-w-full items-center gap-3 sm:justify-center sm:gap-4">
                {PHOTO_JOURNEY_STEPS.map((step, index) => (
                  <button
                    key={step.title}
                    type="button"
                    aria-pressed={activeStep === index}
                    onClick={() => setActiveStep(index)}
                    className="photo-journey-pill inline-flex min-h-16 shrink-0 items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold shadow-[0_10px_30px_rgba(0,0,0,.14)] backdrop-blur-md transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:px-7 sm:text-base"
                  >
                    <span className="photo-journey-pill-icon grid h-9 w-9 shrink-0 place-items-center rounded-full border-2">
                      {activeStep === index ? <Check className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
                    </span>
                    <span className="whitespace-nowrap">{step.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Elemento 1: medalla 3D protagonista, sobre un escenario limpio. */}
          <div className="relative mx-4 aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-transparent sm:mx-6 sm:aspect-[16/9] sm:rounded-[2rem] lg:mx-8 lg:aspect-[21/9] dark:bg-zinc-900">
            {PHOTO_JOURNEY_STEPS.map((step, index) => (
              <img
                key={step.image}
                src={step.image}
                alt={index === activeStep ? step.alt : ""}
                aria-hidden={index !== activeStep}
                loading="lazy"
                draggable={false}
                className={cn("pointer-events-none absolute left-1/2 top-1/2 h-auto w-[78%] max-w-[25rem] -translate-x-1/2 -translate-y-1/2 select-none object-contain transition-[opacity,transform] duration-500 ease-in-out motion-reduce:transition-none sm:w-[48%] lg:w-[38%]", index === activeStep ? "opacity-100" : "opacity-0")}
              />
            ))}
            <span className="absolute left-5 top-5 rounded-full border border-zinc-200 bg-white/80 px-4 py-2 text-xs font-bold tracking-wider text-zinc-800 backdrop-blur-md sm:left-8 sm:top-8">
              {String(activeStep + 1).padStart(2, "0")} / 03
            </span>
          </div>


          {/* Elemento 2: contenido, también más estrecho que la caja general. */}
          <div aria-live="polite" aria-atomic="true" className="mx-4 mt-9 max-w-3xl pb-28 text-center sm:mx-auto sm:mt-12 sm:pb-32">
            <h3 className="text-2xl font-black tracking-tight text-zinc-950 sm:text-4xl">{current.title}</h3>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg">{current.description}</p>
          </div>



        </div>
        {/* Escritorio: controles a la izquierda y medalla 3D protagonista a la derecha. */}
        <div className="mt-10 hidden items-center gap-10 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:gap-16">
          <div className="flex flex-col items-start gap-3" aria-label="Explorar los tres pasos">
            {PHOTO_JOURNEY_STEPS.map((step, index) => {
              const selected = activeStep === index;
              return (
                <div key={step.title} className="w-full">
                  <button
                    type="button"
                    aria-expanded={selected}
                    aria-controls={`photo-journey-detail-${index}`}
                    onClick={() => setActiveStep(index)}
                    className={cn(
                      "inline-flex min-h-16 max-w-full items-center gap-4 rounded-full border px-6 py-3 text-left text-lg font-bold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500",
                      selected
                        ? "border-zinc-300 bg-zinc-100 text-zinc-950 dark:bg-zinc-800"
                        : "border-transparent bg-zinc-100 text-zinc-950 hover:border-orange-500 dark:bg-zinc-800"
                    )}
                  >
                    <span className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full border-2",
                      selected ? "border-orange-500 bg-orange-500 text-[#171c20]" : "border-current"
                    )}>
                      {selected ? <Check className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
                    </span>
                    <span>{step.shortLabel}</span>
                  </button>
                  {selected && (
                    <div
                      id={`photo-journey-detail-${index}`}
                      className="mt-3 w-full max-w-md rounded-[1.5rem] bg-zinc-100 px-7 py-6 dark:bg-zinc-800"
                      role="region"
                      aria-label={step.title}
                    >
                      <h3 className="text-xl font-black tracking-tight text-zinc-950">{step.title}</h3>
                      <p className="mt-3 text-base leading-7 text-zinc-600">{step.description}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative flex h-[440px] items-center justify-center xl:h-[500px]" aria-label="Visualización del paso seleccionado">
            {PHOTO_JOURNEY_STEPS.map((step, index) => (
              <img
                key={step.image}
                src={step.image}
                alt={index === activeStep ? step.alt : ""}
                aria-hidden={index !== activeStep}
                loading="lazy"
                draggable={false}
                className={cn(
                  "pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none",
                  index === activeStep ? "opacity-100" : "opacity-0"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PurchaseStep({ icon: Icon, number, title, copy }: { icon: LucideIcon; number: string; title: string; copy: string }) {
  const content = { "01": { title: "Sube tu selfie", copy: "Sube una selfie para encontrar rápidamente tus momentos en la carrera.", image: "/steps/nomada-medal-search.png" }, "02": { title: "Elige tus momentos", copy: "Recorre las fotos y guarda las que mejor cuentan tu esfuerzo y tu llegada.", image: "/steps/nomada-medal-heart.png" }, "03": { title: "Compra y disfruta", copy: "Elige tu pack y recibe tus recuerdos en alta resolución, listos para volver a sentirlos.", image: "/steps/nomada-medal-download.png" } }[number as "01" | "02" | "03"] ?? { title, copy, image: "" };
  return <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-7"><div className="flex items-start justify-between"><span className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-lime-300"><img src={content.image} alt="" aria-hidden="true" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full select-none object-contain" />{!content.image && <Icon className="h-5 w-5 text-zinc-950" />}</span><span className="text-sm font-black text-zinc-600">{number}</span></div><h3 className="mt-8 text-2xl font-black tracking-[-.05em]">{content.title}</h3><p className="mt-3 text-sm leading-6 text-zinc-400">{content.copy}</p></div>;
}
function FeatureBlock({ icon: Icon, number, title, copy, link, href }: { icon: LucideIcon; number: string; title: string; copy: string; link: string; href: string }) { return <div className="group rounded-3xl border border-zinc-800 bg-zinc-900 p-7 transition hover:border-lime-300 sm:p-9"><div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-lime-300 text-zinc-950"><Icon className="h-6 w-6" /></span><span className="text-sm font-black text-zinc-600">{number}</span></div><h3 className="mt-10 text-3xl font-black tracking-[-.06em]">{title}</h3><p className="mt-4 max-w-md leading-7 text-zinc-400">{copy}</p><Link href={href} className="mt-8 flex items-center gap-2 text-sm font-black text-lime-300">{link}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link></div>; }

function googleCalendarUrl(race: CalendarRace) {
  const start = new Date(`${calendarRaceDateKey(race)}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  const formatDate = (date: Date) => date.toISOString().slice(0, 10).replaceAll("-", "");
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: race.name,
    dates: `${formatDate(start)}/${formatDate(end)}`,
    location: race.city,
    details: `Carrera: ${race.name}\\nDistancias: ${race.distances}\\nCalendario Nómada Race. Confirma los detalles con la organización.`,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

function CalendarPage({ serverToday }: { serverToday: string }) {
  const today = useChileToday();
  // Use Chile's current date rendered on the server, then update after midnight on the client.
  const cutoff = today ?? serverToday;
  const upcomingRaces = UNIFIED_CALENDAR_RACES.filter(race => calendarRaceDateKey(race) >= cutoff);
  const months = CALENDAR_MONTH_TABS.filter(tab =>
    upcomingRaces.some(race => (race.year ?? 2026) === tab.year && race.month === tab.month)
  );
  const [activeMonthKey, setActiveMonthKey] = useState(serverToday.slice(0, 7));
  const activeTab = months.find(month => month.key === activeMonthKey) ?? months[0];
  const activeMonth = activeTab?.month;
  const activeYear = activeTab?.year;
  const selectedMonthKey = activeTab?.key ?? activeMonthKey;
  const [searchTerm, setSearchTerm] = useState("");
  const [city, setCity] = useState("Todas");
  const [distance, setDistance] = useState("Todas");

  useEffect(() => {
    // If the visitor keeps this tab open across a month boundary, advance to
    // the next month that still has upcoming races.
    if (!today || months.length === 0 || months.some(month => month.key === activeMonthKey)) return;
    setActiveMonthKey(months[0].key);
  }, [today, activeMonthKey, months]);

  const cities = ["Todas", ...Array.from(new Set(upcomingRaces.map(race => race.city.split(",")[0]))).sort((a,b)=>a.localeCompare(b,"es-CL"))] as const;
  const hasActiveFilters = Boolean(searchTerm.trim() || city !== "Todas" || distance !== "Todas");
  const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-CL");
  const queryWords = normalizeSearch(searchTerm.trim()).split(/\s+/).filter(Boolean);
  // Search the complete upcoming agenda, never only the currently open month.
  const matchingRaces = upcomingRaces.filter(race => {
    const searchableText = normalizeSearch(`${race.name} ${race.city} ${race.distances} ${race.month} ${race.year ?? 2026}`);
    const queryMatches = queryWords.every(word => searchableText.includes(word));
    const cityMatches = city === "Todas" || race.city.startsWith(city);
    const distanceMatches = distance === "Todas" || new RegExp(`(^|[\\s,;])${distance.replace(" km", "")}(?=\\s|[,;]|$)`).test(race.distances);
    return queryMatches && cityMatches && distanceMatches;
  });
  const monthRaces = hasActiveFilters ? matchingRaces : matchingRaces.filter(race => race.month === activeMonth && (race.year ?? 2026) === activeYear);
  const resultGroups = months.map(tab => ({
    tab,
    races: monthRaces.filter(race => race.month === tab.month && (race.year ?? 2026) === tab.year),
  })).filter(group => group.races.length > 0);
  const plural = monthRaces.length === 1 ? "carrera" : "carreras";
  const racesPerMonth = (tab: (typeof CALENDAR_MONTH_TABS)[number]) =>
    upcomingRaces.filter(race => race.month === tab.month && (race.year ?? 2026) === tab.year).length;
  const clearFilters = () => { setSearchTerm(""); setCity("Todas"); setDistance("Todas"); };

  return <PublicShell><main className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div className="max-w-3xl"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">CALENDARIO 2026–2027</p><h1 className="mt-3 text-5xl font-black tracking-[-.07em] text-zinc-950 sm:text-6xl">Calendario de carreras<br />para seguir corriendo.</h1><p className="mt-5 text-base leading-7 text-zinc-500">Encuentra cada carrera con su fecha, ciudad y distancias. Confirma siempre los detalles con la organización antes de inscribirte.</p></div>
    <p className="mt-6 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 text-sm leading-6 text-zinc-700"><strong>Calendario de carreras 2026 y 2027.</strong> Revisa las próximas fechas en un solo lugar y encuentra eventos por mes, ciudad y distancia. Información referencial, sujeta a cambios de cada organización. La presencia de un evento en el calendario no implica cobertura fotográfica confirmada de Nómada Race.</p>
    <section className="mt-8 rounded-[2rem] border border-zinc-200 bg-white p-5 shadow-[0_10px_32px_rgba(24,28,31,.045)] sm:p-8" aria-label="Buscar carreras">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-5">
        <label className="block min-w-0">
          <span className="text-xs font-black uppercase tracking-[.18em] text-zinc-600">Buscar carrera</span>
          <span className="mt-3 flex h-14 items-center gap-3 rounded-full border border-zinc-200 bg-zinc-50 px-5 transition focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15">
            <Search className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
            <input
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
              type="search"
              placeholder="Nombre, ciudad o distancia"
              className="h-full min-w-0 w-full bg-transparent text-base font-medium text-zinc-950 outline-none placeholder:font-normal placeholder:text-zinc-500"
            />
          </span>
        </label>
        <label className="block min-w-0">
          <span className="text-xs font-black uppercase tracking-[.18em] text-zinc-600">Ciudad</span>
          <select value={city} onChange={event => setCity(event.target.value)}
            className="mt-3 h-14 w-full rounded-full border border-zinc-200 bg-zinc-50 px-5 text-base font-semibold text-zinc-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15">
            {cities.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="text-xs font-black uppercase tracking-[.18em] text-zinc-600">Distancia</span>
          <select value={distance} onChange={event => setDistance(event.target.value)}
            className="mt-3 h-14 w-full rounded-full border border-zinc-200 bg-zinc-50 px-5 text-base font-semibold text-zinc-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15">
            {["Todas", "5 km", "10 km", "21 km", "42 km"].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
    </section>
    {!hasActiveFilters ? <>
    <nav aria-label="Seleccionar mes y año" className="mt-10">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-[.18em] text-zinc-600">Mes y año</p>
        <span className="text-xs font-semibold text-zinc-500">Desliza para ver los próximos meses</span>
      </div>
      <div className="mt-3 -mx-5 flex gap-3 overflow-x-auto px-5 py-3 lg:mx-0 lg:px-0">
        {months.map((month, index) => {
          const selected = selectedMonthKey === month.key;
          const total = racesPerMonth(month);
          return (
            <button
              key={month.key}
              type="button"
              onClick={() => setActiveMonthKey(month.key)}
              aria-pressed={selected}
              aria-label={`${month.month} de ${month.year}: ${total} ${total === 1 ? "carrera" : "carreras"}`}
              className={cn(
                "inline-flex min-h-14 shrink-0 items-center justify-between gap-4 rounded-full border px-5 py-2.5 text-base font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:min-h-16 sm:gap-6 sm:px-7 sm:text-lg",
                selected
                  ? "border-[#362720] bg-[#362720] text-white shadow-sm"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50",
                index === 2 && "ml-2"
              )}
            >
              <span className="flex items-baseline gap-1.5">
                <span>{month.month}</span>
                <span className={cn("text-xs font-semibold", selected ? "text-white/75" : "text-zinc-500")}>{month.year}</span>
              </span>
              <span className={cn(
                "inline-flex min-h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-extrabold tabular-nums sm:min-h-10 sm:min-w-10 sm:text-base",
                selected ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-600"
              )} aria-hidden="true">{total}</span>
            </button>
          );
        })}
      </div>
    </nav>
    </> : <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4" role="status"><p className="text-sm font-bold text-zinc-800">Búsqueda en todas las carreras futuras de 2026 y 2027. Los resultados se muestran en su mes real.</p><button type="button" onClick={clearFilters} className="inline-flex min-h-11 items-center justify-center rounded-full border border-orange-300 bg-white px-5 py-2 text-sm font-black text-orange-800 transition hover:bg-orange-100">Limpiar filtros</button></div>}
    <section className="mt-8" aria-label={hasActiveFilters ? "Resultados de búsqueda de carreras" : "Carreras del mes"}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-black tracking-[-.055em] text-zinc-950">{hasActiveFilters ? "Carreras encontradas" : `${activeMonth} ${activeYear}`}</h2>
          <p className="mt-2 text-sm font-medium text-zinc-500" aria-live="polite">{monthRaces.length} {plural} {hasActiveFilters ? "en todo el calendario." : "en el calendario."}</p>
        </div>
        <span className="w-fit rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700">Agenda referencial</span>
      </div>
      {monthRaces.length === 0 ? <div className="mt-7 rounded-[1.75rem] border border-dashed border-orange-200 bg-orange-50/60 px-6 py-12 text-center" role="status">
        <Search className="mx-auto h-9 w-9 text-orange-500" aria-hidden="true" />
        <h3 className="mt-5 text-2xl font-black tracking-tight text-zinc-950">Todavía no tenemos información de esa carrera.</h3>
        <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-zinc-700">Seguimos atentos a las novedades del circuito. Cuando haya una fecha confirmada, la incorporaremos a nuestro calendario para que puedas planificar tu próximo desafío.</p>
        <button type="button" onClick={clearFilters} className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-zinc-950 px-6 py-3 text-sm font-black text-white transition hover:bg-zinc-800">Ver todas las carreras</button>
      </div> : <div className="mt-7 space-y-9">
        {resultGroups.map(group => <div key={group.tab.key}>
          {hasActiveFilters && <h3 className="mb-4 text-xl font-black tracking-tight text-zinc-950">{group.tab.month} {group.tab.year} <span className="ml-2 text-sm font-semibold text-zinc-500">({group.races.length})</span></h3>}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{group.races.map(race => <article key={`${race.year ?? 2026}-${race.month}-${race.day}-${race.name}`} className={cn("group relative overflow-hidden rounded-[1.75rem] border bg-white p-5 shadow-[0_12px_36px_rgba(24,28,31,.06)] transition duration-300 hover:-translate-y-1 sm:p-6", NOMADA_COVERAGE_NAMES.has(race.name) ? "border-orange-400 shadow-[0_18px_42px_rgba(249,115,22,.16)]" : "border-zinc-200 hover:border-orange-200 hover:shadow-[0_20px_48px_rgba(254,92,19,.12)]")}><div className={cn("absolute inset-x-0 top-0 h-1", NOMADA_COVERAGE_NAMES.has(race.name) ? "bg-orange-500" : "bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300 opacity-0 transition-opacity duration-300 group-hover:opacity-100")} /><div className="flex items-start gap-4"><div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-zinc-950 text-center text-white"><span className="text-xl font-black leading-none">{String(race.day).padStart(2, "0")}</span><span className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-zinc-400">{race.weekday.slice(0, 3)}</span></div><div className="min-w-0 flex-1">{NOMADA_COVERAGE_NAMES.has(race.name) && <span className="inline-flex rounded-full bg-orange-500 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-white">{calendarRaceDateKey(race)<=(today ?? chileTodayKey()) ? "Carrera realizada" : "Estaremos ahí"}</span>}{race.note && <span className="ml-2 inline-flex rounded-full bg-orange-50 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-orange-700">{race.note}</span>}<h3 className="mt-1.5 text-xl font-black leading-tight tracking-[-.035em] text-zinc-950">{race.name}</h3></div></div><p className="mt-5 border-t border-zinc-100 pt-4 text-sm leading-6 text-zinc-500">{calendarRaceDescription(race)}</p><dl className="mt-5 grid gap-3 text-sm"><div className="flex items-center gap-2 text-zinc-600"><MapPin className="h-4 w-4 shrink-0 text-orange-500" /><dd className="font-semibold">{race.city}</dd></div><div className="flex items-center gap-2 text-zinc-600"><CalendarDays className="h-4 w-4 shrink-0 text-orange-500" /><dd>{race.weekday}, {race.day} de {race.month.toLowerCase()} de {race.year ?? 2026}</dd></div><div className="flex items-start gap-2 text-zinc-600"><span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-orange-100 text-[9px] font-black text-orange-700">KM</span><dd className="font-semibold">{race.distances}</dd></div></dl>{NOMADA_COVERAGE_NAMES.has(race.name) && <Link href={`/eventos/${NOMADA_COVERAGE_SLUGS[race.name]}`} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-black text-white transition hover:bg-orange-600">Ver detalles <ArrowRight className="h-4 w-4" /></Link>}<a href={googleCalendarUrl(race)} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-black text-zinc-800 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700" aria-label={`Agregar ${race.name} a mi calendario`}><CalendarPlus className="h-4 w-4" />Agregar a mi calendario</a></article>)}</div>
        </div>)}
      </div>}
    </section>
    <footer className="mt-12 border-t border-zinc-200 pt-9 pb-3" aria-label="Planifica tu temporada">
      <p className="mx-auto max-w-4xl text-center text-xl font-semibold leading-relaxed tracking-tight text-zinc-700 sm:text-2xl">Planifica tu temporada: descubre carreras de running, trail, medias maratones y maratones por fecha, ciudad y distancia.</p>
    </footer>
  </main></PublicShell>;
}

function EventsPage() {
  const [filter, setFilter] = useState<"Todos" | EventStatus>("Todos");
  const [query, setQuery] = useState("");
  const view = events.filter(event => (filter === "Todos" || event.status === filter) && `${event.name} ${event.city}`.toLowerCase().includes(query.toLowerCase()));
  return <PublicShell><main className="mx-auto max-w-7xl px-5 py-14 lg:px-8"><div className="max-w-2xl"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">CALENDARIO NÓMADA</p><h1 className="mt-3 text-5xl font-black tracking-[-.07em] text-zinc-950 sm:text-6xl">Busca tu próxima<br />historia.</h1><p className="mt-5 text-base leading-7 text-zinc-500">Cada evento es una oportunidad de dejar una huella. Descubre los que ya están en nuestro radar.</p></div><div className="mt-10 flex flex-col justify-between gap-5 border-y border-zinc-200 py-5 lg:flex-row lg:items-center"><div className="flex gap-2 overflow-auto pb-1">{(["Todos", "Fotos listas", "Preventa", "Próximamente", "Carrera realizada"] as const).map(option => <button key={option} onClick={() => setFilter(option)} className={cn("whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold", filter === option ? "bg-zinc-950 text-white" : "bg-white text-zinc-600 hover:bg-zinc-100")}>{option}</button>)}</div><label className="flex h-11 items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 lg:w-72"><Search className="h-4 w-4 text-zinc-400" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar evento o ciudad" className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400" /></label></div><p className="mt-7 text-sm font-bold text-zinc-500"><span className="text-zinc-950">{view.length}</span> eventos encontrados</p><div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{view.map(event => <EventCard key={event.id} event={event} />)}</div></main></PublicShell>;
}


function CoverageEventPage({ event }: { event: RaceEvent }) {
  const logo = EVENT_LOGOS[event.name];
  const meta = COVERAGE_EVENT_META[event.name] ?? { mapUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(event.place + " " + event.city), startIso: "2027-01-01T09:00:00-03:00" };
  const now = useCurrentTime();
  const remaining = now === null ? null : Math.max(0, new Date(meta.startIso).getTime() - now);
  const countdown = remaining === null ? ["--", "--", "--", "--"] : [
    Math.floor(remaining / 86_400_000),
    Math.floor((remaining / 3_600_000) % 24),
    Math.floor((remaining / 60_000) % 60),
    Math.floor((remaining / 1_000) % 60),
  ].map(value => String(value).padStart(2, "0"));
  const distanceValue = event.name === "The Color Run Santiago" ? "5K" : event.name === "FEDACHI Marathon" || event.name === "Maratón de Melipilla" ? "5K · 10K · 21K · 42K" : "Distancias oficiales";
  const gallery = [event.cover, HOME_GALLERY_IMAGES[1], HOME_GALLERY_IMAGES[4]];
  return <PublicShell><main className="overflow-hidden" style={{ textWrap: "pretty" }}>
    <section className="relative isolate bg-zinc-950 text-white"><img src={event.cover} alt={"Imagen de " + event.name} className="absolute inset-0 h-full w-full object-cover opacity-35" /><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(254,92,19,.35),transparent_38%),linear-gradient(135deg,#101214_0%,#202326_58%,#111315_100%)]" /><div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:px-8 lg:pb-24 lg:pt-24">
      <div><Link href="/eventos" className="text-sm font-bold text-zinc-300 transition hover:text-white">← Volver al calendario</Link>{logo && <img src={logo} alt={"Logo de " + event.name} className="mt-12 h-16 w-auto max-w-[18rem] object-contain object-left" referrerPolicy="no-referrer" />}<p className="mt-8 text-xs font-black uppercase tracking-[.24em] text-orange-400">NÓMADA RACE · COBERTURA FOTOGRÁFICA</p><h1 className="mt-4 max-w-3xl text-6xl font-black leading-[.86] tracking-[-.09em] sm:text-8xl">{event.name}<span className="text-orange-500">.</span></h1><p className="mt-7 max-w-xl text-xl leading-8 text-zinc-200 sm:text-2xl">Vive la carrera. Nosotros estaremos ahí para capturar tus mejores momentos.</p><div className="mt-8 flex flex-wrap gap-3 text-sm font-bold"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><CalendarDays className="h-4 w-4 text-orange-400" />{event.date}</span><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><MapPin className="h-4 w-4 text-orange-400" />{event.place}, {event.city}</span></div></div>
      <div className="rounded-[2rem] border border-white/15 bg-white/[.08] p-6 shadow-2xl backdrop-blur sm:p-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">PRÓXIMA COBERTURA</p><p className="mt-3 text-lg font-bold text-zinc-200">Nos vemos en la línea de partida.</p><div className="mt-7 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-zinc-950/70 p-5"><p className="text-2xl font-black tracking-[-.06em]">{event.shortDate}</p><p className="mt-1 text-[10px] font-black uppercase tracking-[.16em] text-zinc-500">fecha</p></div><div className="rounded-2xl bg-zinc-950/70 p-5"><p className="text-2xl font-black tracking-[-.06em]">{distanceValue}</p><p className="mt-1 text-[10px] font-black uppercase tracking-[.16em] text-zinc-500">distancias</p></div></div><p className="mt-6 text-sm leading-6 text-zinc-400">Guarda esta fecha. Cuando las imágenes estén listas, podrás encontrarlas en la galería de Nómada Race.</p></div>
    </div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><div className="max-w-3xl"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">TODO LO QUE NECESITAS SABER</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Prepárate para volver a sentirlo.</h2><p className="mt-6 text-lg leading-8 text-zinc-600">{event.description}</p></div><div className="mt-12 grid gap-4 md:grid-cols-3"><div className="rounded-[1.75rem] bg-orange-500 p-7 text-white shadow-[0_18px_48px_rgba(254,92,19,.24)]"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-100">CUÁNDO</p><p className="mt-3 text-2xl font-black">{event.date}</p><p className="mt-2 leading-7 text-orange-50">Confirma horarios y condiciones en la información oficial de la organización.</p></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DÓNDE</p><p className="mt-3 text-2xl font-black text-zinc-950">{event.place}</p><p className="mt-2 leading-7 text-zinc-500">{event.city}, Chile.</p></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DISTANCIAS</p><p className="mt-3 text-2xl font-black text-zinc-950">{distanceValue}</p><p className="mt-2 leading-7 text-zinc-500">Revisa las bases oficiales para conocer cada modalidad.</p></div></div></section>
    <section className="border-y border-zinc-200 bg-[#f4f6ee]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-8 lg:py-20"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE EN LA RUTA</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Cada kilómetro merece un recuerdo.</h2><p className="mt-5 text-base leading-7 text-zinc-600">Estaremos recorriendo {event.name} para capturar la energía, el esfuerzo y la llegada. No organizamos la carrera: estamos ahí para entregarte tus fotografías profesionales.</p></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">ESTADO</p><p className="mt-3 text-3xl font-black text-zinc-950">Estaremos ahí</p><p className="mt-3 text-sm leading-6 text-zinc-500">La galería se habilitará cuando termine la cobertura. Guarda este enlace para volver a buscar tus fotos.</p><a href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "coverage_event_landing", event: event.name })} target="_blank" rel="noreferrer" className="mt-7 inline-flex"><Button className="h-12 px-6">Encontrar tus fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">GALERÍA DE REFERENCIA</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Así se siente correr juntos.</h2></div><a href={PHOTO_STORE_URL} onClick={() => trackAction("photo_search_click", { placement: "coverage_event_gallery", event: event.name })} target="_blank" rel="noreferrer" className="shrink-0"><Button className="h-12 px-6">Ver galería de fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div><div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5">{gallery.map((src, index) => <div key={src + "-" + index} className="aspect-[4/5] overflow-hidden rounded-2xl bg-zinc-200"><img src={src} alt={"Momento de referencia para " + event.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 hover:scale-105" /></div>)}</div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 text-center lg:px-8 lg:py-20"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NOS VEMOS EN LA META</p><h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Tu esfuerzo. Tu historia. Tus fotos.</h2><p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-500">Vuelve después de la carrera para encontrar tus mejores momentos en Nómada Race.</p><a href={PHOTO_STORE_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex"><Button className="h-13 px-7">Buscar mis fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></section>
  </main></PublicShell>;
}

function EventDetailPage({ event }: { event: RaceEvent }) {
  const isAvailable = event.status === "Fotos listas";
  const isPurchasable = isAvailable || event.status === "Preventa";
  const purchaseUrl = photoUrlForRaceName(event.name);
  const distanceValue = event.name === "The Color Run Santiago" ? "5K" : event.name === "FEDACHI Marathon" || event.name === "Maratón de Melipilla" ? "5K · 10K · 21K · 42K" : "21 km";
  return <PublicShell><main><section className="relative isolate min-h-[520px] overflow-hidden bg-zinc-950 text-white"><img src={event.cover} alt="Evento deportivo" className="absolute inset-0 h-full w-full object-cover opacity-55" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/75 to-transparent" /><div className="relative mx-auto flex min-h-[520px] max-w-7xl flex-col justify-end px-5 py-12 lg:px-8"><Link href="/eventos" className="absolute top-8 flex items-center gap-2 text-sm font-bold text-white/80 hover:text-white">← Volver a eventos</Link>{EVENT_LOGOS[event.name] && <img src={EVENT_LOGOS[event.name]} alt={"Logo de " + event.name} className="mb-8 h-16 w-auto max-w-[18rem] object-contain object-left" referrerPolicy="no-referrer" />}<StatusPill status={event.status} /><h1 className="mt-4 max-w-2xl text-5xl font-black leading-none tracking-[-.07em] sm:text-7xl">{event.name}</h1><div className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-zinc-200"><span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-lime-300" />{event.date}</span><span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-lime-300" />{event.place}, {event.city}</span></div></div></section><section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1fr_360px] lg:px-8"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">SOBRE LA CARRERA</p><h2 className="mt-3 text-3xl font-black tracking-[-.055em] text-zinc-950">Corre, siente, recuerda.</h2><p className="mt-5 max-w-2xl text-base leading-8 text-zinc-600">{event.description}</p><div className="mt-10 grid gap-4 sm:grid-cols-3"><EventStat icon={Users} value="+4.000" label="corredores esperados" /><EventStat icon={Camera} value={event.photos ? event.photos.toLocaleString("es-CL") : "+15.000"} label={event.photos ? "fotos disponibles" : "fotos estimadas"} /><EventStat icon={MapPin} value={distanceValue} label="distancias disponibles" /></div></div><aside className="h-fit rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm"><div className="flex justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-200"><Sparkles className="h-5 w-5" /></span><StatusPill status={event.status} /></div><h3 className="mt-6 text-xl font-black tracking-tight">{isAvailable ? "Tu momento ya está aquí" : event.status === "Preventa" ? "Asegura tus recuerdos" : "Cobertura fotográfica"}</h3><p className="mt-2 text-sm leading-6 text-zinc-500">{isAvailable ? "Encuentra tus fotos usando una selfie." : event.status === "Preventa" ? "Compra hoy tu pack con precio especial." : "Nómada Race estará ahí para capturar la energía y los mejores momentos de la jornada."}</p>{isPurchasable && <Link href={purchaseUrl}><Button className="mt-6 w-full">{isAvailable ? "Encontrar mis fotos" : "Ver preventa"}<ArrowRight className="ml-2 h-4 w-4" /></Button></Link>}<p className="mt-4 text-center text-xs text-zinc-400">{isPurchasable ? "Compra y descarga segura en Fotos Nómada Race" : "La galería estará disponible después del evento."}</p></aside></section></main></PublicShell>;
}

function EventDetailsPage() {
  const detail = activeEventDetail;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const update = () => setNow(Date.now()); update(); const interval = window.setInterval(update, 1_000); return () => window.clearInterval(interval); }, []);
  const remaining = now === null ? null : Math.max(0, new Date(detail.startIso).getTime() - now);
  const countdown = remaining === null ? ["--", "--", "--", "--"] : [Math.floor(remaining / 86_400_000), Math.floor((remaining / 3_600_000) % 24), Math.floor((remaining / 60_000) % 60), Math.floor((remaining / 1_000) % 60)].map(value => String(value).padStart(2, "0"));
  return <PublicShell><main className="overflow-hidden">
    <section className="relative isolate bg-zinc-950 text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(254,92,19,.35),transparent_38%),linear-gradient(135deg,#101214_0%,#202326_58%,#111315_100%)]" /><div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:px-8 lg:pb-24 lg:pt-24"><div><Link href="/eventos" className="text-sm font-bold text-zinc-300 transition hover:text-white">← Volver al calendario</Link><div className="mt-12 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-black tracking-[.12em] text-white"><span className="text-2xl" aria-hidden="true">🐾</span><span>DOGCIAL RUN 3</span></div><p className="mt-8 text-xs font-black uppercase tracking-[.24em] text-orange-400">{detail.eyebrow}</p><h1 className="mt-4 max-w-3xl text-6xl font-black leading-[.86] tracking-[-.09em] sm:text-8xl">{detail.title}<span className="text-orange-500">.</span></h1><p className="mt-7 max-w-xl text-xl leading-8 text-zinc-200 sm:text-2xl">{detail.subtitle}</p><div className="mt-8 flex flex-wrap gap-3 text-sm font-bold"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><CalendarDays className="h-4 w-4 text-orange-400" />{detail.dateLabel}</span><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><MapPin className="h-4 w-4 text-orange-400" />{detail.locationName}</span></div><div className="mt-9 flex flex-wrap gap-3"><a href={detail.officialUrl} target="_blank" rel="noreferrer"><Button className="h-12 px-6">Ver información de APAÑA <ArrowRight className="ml-2 h-4 w-4" /></Button></a><a href={detail.mapUrl} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-black text-white transition hover:bg-white/10"><MapPin className="h-4 w-4" />Ver ubicación</a></div></div><div className="rounded-[2rem] border border-white/15 bg-white/[.08] p-6 shadow-2xl backdrop-blur sm:p-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">CUENTA REGRESIVA</p><p className="mt-3 text-lg font-bold text-zinc-200">Nos vemos en la línea de partida.</p><div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">{countdown.map((value, index) => <div key={index} className="rounded-2xl bg-zinc-950/70 px-2 py-4 text-center"><p className="text-3xl font-black tracking-[-.07em] sm:text-5xl">{value}</p><p className="mt-1 text-[9px] font-black uppercase tracking-[.16em] text-zinc-500">{["días", "horas", "min", "seg"][index]}</p></div>)}</div><p className="mt-6 text-sm leading-6 text-zinc-400">Una jornada para correr a ritmo social, conversar y apoyar una causa de rescate canino en comunidad.</p></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><div className="max-w-3xl"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">TODO LO QUE NECESITAS SABER</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Un social run con propósito.</h2><p className="mt-6 text-lg leading-8 text-zinc-600">{detail.description}</p></div><div className="mt-12 grid gap-4 md:grid-cols-2"><div className="rounded-[1.75rem] bg-orange-500 p-7 text-white shadow-[0_18px_48px_rgba(254,92,19,.24)]"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-100">LA RUTA</p><h3 className="mt-3 text-3xl font-black tracking-[-.055em]">3K · Parque Juan Pablo II</h3><p className="mt-3 leading-7 text-orange-50">Ritmo amable, conversado y abierto a la comunidad. Nadie corre solo y nadie se queda atrás.</p><a href={detail.mapUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-orange-700 transition hover:bg-orange-50">Abrir mapa <ArrowRight className="h-4 w-4" /></a></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-[0_12px_36px_rgba(24,28,31,.06)]"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DISTANCIA</p><div className="mt-5 rounded-2xl bg-zinc-50 p-5"><p className="text-4xl font-black tracking-[-.07em] text-zinc-950">3K</p><p className="mt-2 text-sm font-black text-orange-600">10:00 AM</p><p className="mt-1 text-sm text-zinc-500">Trote social solidario</p></div><p className="mt-5 text-sm leading-6 text-zinc-600">Inscripción 100% gratuita con aporte voluntario para Fundación APAÑA.</p></div></div></section>
    <section className="border-y border-zinc-200 bg-[#f4f6ee]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-8 lg:py-20"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">#DESAFÍO50PATITAS</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Corre, aporta y ayuda.</h2><p className="mt-5 text-base leading-7 text-zinc-600">Si alcanzamos 50 inscritos, se activan donaciones y sorteos especiales para apoyar a los perritos rescatados.</p></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"><div className="grid gap-5 sm:grid-cols-2"><div><p className="text-xs font-black uppercase tracking-[.16em] text-orange-600">QUÉ LLEVAR</p><p className="mt-2 text-xl font-black text-zinc-950">Ayuda concreta</p><p className="mt-1 text-sm leading-6 text-zinc-500">Alimento, juguetes, ropa o insumos de curación.</p></div><div><p className="text-xs font-black uppercase tracking-[.16em] text-orange-600">QUIÉNES PARTICIPAN</p><p className="mt-2 text-xl font-black text-zinc-950">Comunidad y aliados</p><p className="mt-1 text-sm leading-6 text-zinc-500">Fundación APAÑA, Colmillo Canirun, Je Uribe y Here & Now.</p></div></div><p className="mt-6 border-t border-zinc-100 pt-5 text-sm leading-6 text-zinc-600">Doggy Snacks donará 50 patitas de pollo, Milteo aportará 50 galletas y La loca de las mantequillas realizará sorteos entre los asistentes.</p></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE EN LA RUTA</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Fotos de DOGCIAL RUN 3.</h2><p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600">Capturaremos la energía del social run y sus mejores momentos. Cuando las fotos de Dogcial Run estén disponibles, podrás encontrarlas en nuestra galería de fotografías profesionales.</p></div><a href={detail.photoStoreUrl} onClick={() => trackAction("photo_search_click", { placement: "event_detail", event: detail.title })} target="_blank" rel="noreferrer" className="shrink-0"><Button className="h-12 px-6">Ver galería de fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div><div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5">{detail.gallery.map(image => <div key={image.src} className="aspect-[4/5] overflow-hidden rounded-2xl bg-zinc-200"><img src={image.src} alt={image.alt} loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full select-none object-cover transition duration-500 hover:scale-105" /></div>)}</div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 text-center lg:px-8 lg:py-20"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NOS VEMOS EN LA RUTA</p><h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Cada huella cuenta una historia.</h2><p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-500">Súmate al DOGCIAL RUN 3, aporta a Fundación APAÑA y vive un social run donde nadie corre solo.</p><a href={detail.officialUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex"><Button className="h-13 px-7">Ver información del evento <ArrowRight className="ml-2 h-4 w-4" /></Button></a></section>
  </main></PublicShell>;
}

function LegacyEventDetailsPage() {
  const detail = activeEventDetail;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 1_000);
    return () => window.clearInterval(interval);
  }, []);
  const remaining = useMemo(() => now === null ? null : Math.max(0, new Date(detail.startIso).getTime() - now), [detail.startIso, now]);
  const countdown = remaining === null ? ["--", "--", "--", "--"] : [
    Math.floor(remaining / 86_400_000),
    Math.floor((remaining / 3_600_000) % 24),
    Math.floor((remaining / 60_000) % 60),
    Math.floor((remaining / 1_000) % 60),
  ].map(value => String(value).padStart(2, "0"));

  return <PublicShell><main className="overflow-hidden">
    <section className="relative isolate bg-zinc-950 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(254,92,19,.35),transparent_38%),linear-gradient(135deg,#101214_0%,#202326_58%,#111315_100%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:px-8 lg:pb-24 lg:pt-24">
        <div><Link href="/eventos" className="text-sm font-bold text-zinc-300 transition hover:text-white">← Volver al calendario</Link><img src="/santiago10k-logo.svg" alt="Santiago10K" width="360" height="92" className="mt-12 h-auto w-64 max-w-full object-contain object-left sm:w-80" /><p className="mt-8 text-xs font-black uppercase tracking-[.24em] text-orange-400">{detail.eyebrow}</p><h1 className="mt-4 max-w-3xl text-6xl font-black leading-[.86] tracking-[-.09em] sm:text-8xl">{detail.title}<span className="text-orange-500">.</span></h1><p className="mt-7 max-w-xl text-xl leading-8 text-zinc-200 sm:text-2xl">{detail.subtitle}</p><div className="mt-8 flex flex-wrap gap-3 text-sm font-bold"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><CalendarDays className="h-4 w-4 text-orange-400" />{detail.dateLabel}</span><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><MapPin className="h-4 w-4 text-orange-400" />{detail.locationName}</span></div><div className="mt-9 flex flex-wrap gap-3"><a href={detail.officialUrl} target="_blank" rel="noreferrer"><Button className="h-12 px-6">Revisar información <ArrowRight className="ml-2 h-4 w-4" /></Button></a><a href={detail.mapUrl} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-black text-white transition hover:bg-white/10"><MapPin className="h-4 w-4" />Ver ubicación</a></div></div>
        <div className="rounded-[2rem] border border-white/15 bg-white/[.08] p-6 shadow-2xl backdrop-blur sm:p-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">CUENTA REGRESIVA</p><p className="mt-3 text-lg font-bold text-zinc-200">Nos vemos en la línea de partida.</p><div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">{countdown.map((value, index) => <div key={index} className="rounded-2xl bg-zinc-950/70 px-2 py-4 text-center"><p className="text-3xl font-black tracking-[-.07em] sm:text-5xl">{value}</p><p className="mt-1 text-[9px] font-black uppercase tracking-[.16em] text-zinc-500">{["días", "horas", "min", "seg"][index]}</p></div>)}</div><p className="mt-6 text-sm leading-6 text-zinc-400">Cuatro oportunidades para vivir la experiencia, superarte y correr junto a la comunidad de Santiago.</p></div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><div className="max-w-3xl"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">TODO LO QUE NECESITAS SABER</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Tu ruta. Tu ritmo.<br />Tu momento.</h2><p className="mt-6 text-lg leading-8 text-zinc-600">{detail.description}</p></div><div className="mt-12 grid gap-4 md:grid-cols-2"><div className="rounded-[1.75rem] bg-orange-500 p-7 text-white shadow-[0_18px_48px_rgba(254,92,19,.24)]"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-100">LA RUTA</p><h3 className="mt-3 text-3xl font-black tracking-[-.055em]">{detail.locationName}</h3><p className="mt-3 leading-7 text-orange-50">{detail.locationDescription}</p><a href={detail.mapUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-orange-700 transition hover:bg-orange-50">Abrir mapa <ArrowRight className="h-4 w-4" /></a></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-[0_12px_36px_rgba(24,28,31,.06)]"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DISTANCIAS</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{detail.distances.map(distance => <div key={distance.label} className="rounded-2xl bg-zinc-50 p-5"><p className="text-4xl font-black tracking-[-.07em] text-zinc-950">{distance.label}</p><p className="mt-2 text-sm font-black text-orange-600">{distance.time}</p><p className="mt-1 text-sm text-zinc-500">{distance.description}</p></div>)}</div></div></div></section>
    <section className="border-y border-zinc-200 bg-[#f4f6ee]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-8 lg:py-20"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">ANTES DE CORRER</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Retira tu kit con tiempo.</h2><p className="mt-5 text-base leading-7 text-zinc-600">Todo listo para que el domingo solo tengas que disfrutar la ruta.</p></div><div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"><div className="grid gap-5 sm:grid-cols-2"><div><p className="text-xs font-black uppercase tracking-[.16em] text-orange-600">CUÁNDO</p><p className="mt-2 text-xl font-black text-zinc-950">{detail.kitPickup.date}</p><p className="mt-1 text-sm text-zinc-500">{detail.kitPickup.time}</p></div><div><p className="text-xs font-black uppercase tracking-[.16em] text-orange-600">DÓNDE</p><p className="mt-2 text-xl font-black text-zinc-950">{detail.kitPickup.location}</p><p className="mt-1 text-sm leading-6 text-zinc-500">{detail.kitPickup.address}</p></div></div><p className="mt-6 border-t border-zinc-100 pt-5 text-sm leading-6 text-zinc-600">{detail.kitPickup.details}</p></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE EN LA RUTA</p><h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Obtén tus fotos profesionales.</h2><p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600">Estaremos recorriendo la carrera para capturar tus mejores momentos. Cuando tus imágenes estén listas, podrás encontrarlas y adquirirlas en nuestra galería.</p></div><a href={detail.photoStoreUrl} onClick={() => trackAction("photo_search_click", { placement: "event_detail", event: detail.title })} target="_blank" rel="noreferrer" className="shrink-0"><Button className="h-12 px-6">Buscar mis fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div><div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5">{detail.gallery.map(image => <div key={image.src} className="aspect-[4/5] overflow-hidden rounded-2xl bg-zinc-200"><img src={image.src} alt={image.alt} loading="lazy" decoding="async" draggable={false} onContextMenu={event => event.preventDefault()} className="pointer-events-none h-full w-full select-none object-cover transition duration-500 hover:scale-105" /></div>)}</div></section>
    <section className="mx-auto max-w-7xl px-5 py-16 text-center lg:px-8 lg:py-20"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NOS VEMOS EN LA META</p><h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">Haz que esta fecha también cuente.</h2><p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-500">Revisa todos los detalles y prepárate para vivir STGO10K junto a miles de corredores.</p><a href={detail.officialUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex"><Button className="h-13 px-7">Ir a STGO10K <ArrowRight className="ml-2 h-4 w-4" /></Button></a></section>
  </main></PublicShell>;
}
function EventStat({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) { if (label === "fotos estimadas") return null; return <div className="rounded-2xl bg-white p-5"><Icon className="h-5 w-5 text-orange-500" /><p className="mt-4 text-2xl font-black tracking-[-.05em]">{value}</p><p className="mt-1 text-xs font-bold text-zinc-500">{label}</p></div>; }

function CoverageEventPageV2({ event }: { event: RaceEvent }) {
  const logo = EVENT_LOGOS[event.name];
  const meta = COVERAGE_EVENT_META[event.name] ?? {
    mapUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(event.place + " " + event.city),
    startIso: "2027-01-01T09:00:00-03:00",
  };
  const today = useChileToday();
  const dateKey = raceEventDateKey(event.date);
  const isPast = Boolean(dateKey && dateKey < (today ?? chileTodayKey()));
  const isFedachi = event.slug === "fedachi-marathon";
  const photoUrl = isFedachi ? FEDACHI_PHOTOS_URL : PHOTO_STORE_URL;
  const distanceValue = event.name === "The Color Run Santiago" ? "5K"
    : event.name === "FEDACHI Marathon" || event.name === "Maratón de Melipilla" ? "5K · 10K · 21K · 42K"
    : "Distancias oficiales";

  const intro = isFedachi
    ? "Revive el FEDACHI Marathon 2026 y encuentra las fotografías de tu carrera."
    : isPast
      ? `La fecha de ${event.name} ya pasó. Revive la experiencia y consulta la disponibilidad de fotografías.`
      : `Conoce los detalles de ${event.name} y prepárate para tu próxima carrera.`;
  const cardEyebrow = isFedachi ? "FOTOS FEDACHI 2026" : isPast ? "CARRERA CON FECHA PASADA" : "PRÓXIMA CARRERA";
  const cardTitle = isFedachi
    ? "Tus fotografías del FEDACHI Marathon ya están disponibles."
    : isPast
      ? `La fecha de ${event.name} ya pasó.`
      : `Nos vemos en ${event.name}.`;
  const cardDescription = isFedachi
    ? "¿Buscas fotos FEDACHI? Encuentra las fotografías del FEDACHI Marathon 2026 en Santiago, en sus distancias 5K, 10K, 21K y 42K. Sube una selfie en Fotop para encontrar tus fotos y elegir tus recuerdos favoritos."
    : isPast
      ? `La fecha de ${event.name} fue el ${event.date}. Aún no contamos con un álbum específico confirmado de esta carrera. Puedes revisar las galerías disponibles en la tienda general de Nómada Race.`
      : `La carrera está programada para el ${event.date} en ${event.place}. Consulta las bases oficiales y vuelve a revisar nuestras galerías cuando haya novedades de las fotografías.`;
  const shopLabel = isFedachi ? "Buscar fotos FEDACHI" : "Ver galerías disponibles";

  return <PublicShell><main className="overflow-hidden" style={{ textWrap: "pretty" }}>
    <section className="relative isolate bg-zinc-950 text-white">
      <img src={event.cover} alt={`Imagen de referencia de ${event.name}`} className="absolute inset-0 h-full w-full object-cover opacity-35" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(254,92,19,.35),transparent_38%),linear-gradient(135deg,#101214_0%,#202326_58%,#111315_100%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-14 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:px-8 lg:pb-24 lg:pt-24">
        <div>
          <Link href="/eventos" className="text-sm font-bold text-zinc-300 hover:text-white">← Volver al calendario</Link>
          {logo && <img src={logo} alt={`Logo de ${event.name}`} className="mt-12 h-16 w-auto max-w-[18rem] object-contain object-left" referrerPolicy="no-referrer" />}
          <p className="mt-8 text-xs font-black uppercase tracking-[.24em] text-orange-400">NÓMADA RACE · FOTOGRAFÍA DE CARRERAS</p>
          <h1 className="mt-4 max-w-3xl text-6xl font-black leading-[.86] tracking-[-.09em] sm:text-8xl">{event.name}<span className="text-orange-500">.</span></h1>
          <p className="mt-7 max-w-xl text-xl leading-8 text-zinc-200 sm:text-2xl">{intro}</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><CalendarDays className="h-4 w-4 text-orange-400" />{event.date}</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"><MapPin className="h-4 w-4 text-orange-400" />{event.place}, {event.city}</span>
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={meta.mapUrl} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-black text-white hover:bg-white/10"><MapPin className="h-4 w-4" />Ver ubicación</a>
            <a href={photoUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "event_hero", event: event.name })} className="inline-flex h-12 items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-black text-[#171c20] hover:bg-orange-600">{isFedachi ? "Encontrar tus fotos" : "Ver otras galerías"} <ArrowRight className="h-4 w-4" /></a>
          </div>
        </div>
        <div className="rounded-[2rem] border border-orange-500/30 bg-white/[.08] p-6 shadow-2xl backdrop-blur sm:p-8">
          <p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">{cardEyebrow}</p>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">{cardTitle}</h2>
          <p className="mt-5 text-base leading-7 text-zinc-200">{cardDescription}</p>
          <a href={photoUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "event_hero_card", event: event.name })} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-center text-sm font-black text-[#171c20] transition hover:bg-orange-600 sm:w-auto">{shopLabel} <ArrowRight className="h-4 w-4" /></a>
        </div>
      </div>
    </section>

    {isFedachi && <section className="bg-zinc-50 px-5 py-16 text-zinc-950 sm:py-20 lg:px-8" aria-labelledby="fedachi-find-photos">
      <div className="mx-auto max-w-7xl">
        <p className="text-center text-xs font-black uppercase tracking-[.2em] text-orange-600">TUS RECUERDOS DE LA CARRERA</p>
        <h2 id="fedachi-find-photos" className="mt-3 text-center text-4xl font-black leading-tight tracking-tight sm:text-5xl">Cómo encontrar mis fotos</h2>
        <div className="mx-auto mt-12 grid max-w-5xl gap-12 md:grid-cols-3 md:gap-8">
          {[
            { number: "1", icon: Camera, title: "Busca tus fotos", description: "Sube una selfie y encuentra todas las fotos que el equipo tomó para ti." },
            { number: "2", icon: Images, title: "Explora y selecciona", description: "Elige tus fotografías favoritas o el álbum completo." },
            { number: "3", icon: Download, title: "Paga y descarga", description: "Completa la selección y, una vez pagado, podrás descargar tus fotografías." },
          ].map(step => {
            const Icon = step.icon;
            return <div key={step.number} className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="grid h-28 w-28 place-items-center rounded-[1.75rem] bg-orange-100 dark:bg-orange-950/40"><Icon className="h-12 w-12 text-orange-600" strokeWidth={2.2} /></div>
                <span className="absolute -right-2 -top-2 grid h-10 w-10 place-items-center rounded-full bg-zinc-950 text-base font-black text-white">{step.number}</span>
              </div>
              <h3 className="mt-7 text-2xl font-black tracking-tight">{step.title}</h3>
              <p className="mt-4 max-w-sm text-base leading-7 text-zinc-600">{step.description}</p>
            </div>;
          })}
        </div>
        <a href={FEDACHI_PHOTOS_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "fedachi_how_to", event: "FEDACHI Marathon" })} className="mx-auto mt-14 flex min-h-14 max-w-lg items-center justify-center gap-3 rounded-2xl bg-zinc-950 px-6 py-4 text-center text-base font-black text-white shadow-lg transition hover:bg-orange-600"><ShoppingBag className="h-5 w-5" /> Buscar mis fotos <ArrowRight className="h-5 w-5" /></a>
      </div>
    </section>}

    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
      <p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">{isPast ? "SOBRE LA CARRERA" : "TODO LO QUE NECESITAS SABER"}</p>
      <h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-6xl">{isPast ? "Revive lo que se vivió." : "Prepárate para vivirlo."}</h2>
      <p className="mt-6 max-w-3xl text-lg leading-8 text-zinc-600">{event.description}</p>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        <div className="rounded-[1.75rem] bg-orange-500 p-7 text-[#171c20]"><p className="text-xs font-black uppercase tracking-[.18em]">FECHA</p><p className="mt-3 text-2xl font-black">{event.date}</p></div>
        <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DÓNDE</p><p className="mt-3 text-2xl font-black text-zinc-950">{event.place}</p><a href={meta.mapUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-black text-orange-600">Abrir ubicación <ArrowRight className="h-4 w-4" /></a></div>
        <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-7 shadow-sm"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">DISTANCIAS</p><p className="mt-3 text-2xl font-black text-zinc-950">{distanceValue}</p></div>
      </div>
    </section>

    <section className="border-y border-zinc-200 bg-[#f4f6ee]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-16 sm:flex-row sm:items-center lg:px-8">
        <div>
          <p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">NÓMADA RACE EN LA RUTA</p>
          <h2 className="mt-3 text-4xl font-black leading-none tracking-[-.07em] text-zinc-950 sm:text-5xl">Cada kilómetro merece un recuerdo.</h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600">
            {isFedachi
              ? "Revive el FEDACHI Marathon 2026: explora las fotografías que tomamos durante la carrera y encuentra los momentos que hicieron especial tu participación."
              : isPast
                ? `La fecha de ${event.name} ya pasó. Por ahora no hay un álbum específico confirmado de esta edición; revisa nuestras galerías disponibles.`
                : `La carrera ${event.name} se realizará el ${event.date}. Consulta nuestra tienda para conocer las galerías que vayamos publicando.`}
          </p>
        </div>
        <a href={photoUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackAction("photo_search_click", { placement: "event_footer", event: event.name })} className="shrink-0"><Button className="h-12 px-6">{isFedachi ? "Buscar mis fotos" : "Ver galerías"} <ArrowRight className="ml-2 h-4 w-4" /></Button></a>
      </div>
    </section>
  </main></PublicShell>;
}

function EventPhotosPage({ event }: { event: RaceEvent }) {
  const [dorsal, setDorsal] = useState("");
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pack, setPack] = useState({ title: "Pack 12 fotos", price: "$18.990" });
  const [checkout, setCheckout] = useState<"review" | "done" | null>(null);
  const photos = useMemo(() => {
    if (!searched || !dorsal) return photoCards.slice(0, 18);
    const matches = photoCards.filter(photo => photo.number.toString().includes(dorsal));
    return Array.from(new Map([...matches, ...photoCards].map(photo => [photo.id, photo])).values()).slice(0, 18);
  }, [dorsal, searched]);
  const toggle = (id: string) => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  return <PublicShell><main className="mx-auto max-w-7xl px-5 py-10 lg:px-8"><Link href={`/eventos/${event.slug}`} className="text-sm font-bold text-zinc-500 hover:text-zinc-950">← {event.name}</Link><div className="mt-6 grid gap-7 lg:grid-cols-[1fr_330px]"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">FOTOS OFICIALES</p><h1 className="mt-2 text-4xl font-black tracking-[-.06em] sm:text-5xl">Encuentra. Elige. Compra.</h1><p className="mt-3 text-zinc-500">Usa una selfie, selecciona tus momentos favoritos y llévalos en alta resolución.</p><div className="mt-7 rounded-3xl bg-zinc-950 p-5 text-white sm:p-7"><div className="flex items-center gap-2 text-sm font-black"><Search className="h-4 w-4 text-lime-300" />Busca con una selfie</div><div className="mt-4 flex flex-col gap-3 sm:flex-row"><input value={dorsal} onChange={e => setDorsal(e.target.value)} placeholder="Sube una selfie para comenzar" className="h-12 flex-1 rounded-xl bg-white px-4 text-sm font-bold text-zinc-950 outline-none" /><Button onClick={() => setSearched(true)} className="h-12">Buscar fotos</Button></div><button onClick={() => setSearched(true)} className="mt-4 flex items-center gap-3 text-left text-sm text-zinc-300 hover:text-white"><span className="grid h-9 w-9 place-items-center rounded-full border border-white/20"><ScanFace className="h-4 w-4 text-lime-300" /></span><span><b>Encuentra tus fotos</b><br />Busca con una selfie <span className="text-lime-300">(demo)</span></span></button></div></div><aside className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-black">Tu compra</span><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-black">{selected.length} fotos</span></div><p className="mt-3 text-sm leading-6 text-zinc-500">Elige un pack y continúa con una compra segura en modo demo.</p><div className="mt-5 space-y-2"><PriceOption active={pack.title === "Foto individual"} onSelect={() => setPack({ title: "Foto individual", price: "$3.490" })} title="Foto individual" price="$3.490" /><PriceOption active={pack.title === "Pack 6 fotos"} onSelect={() => setPack({ title: "Pack 6 fotos", price: "$11.990" })} title="Pack 6 fotos" price="$11.990" /><PriceOption active={pack.title === "Pack 12 fotos"} onSelect={() => setPack({ title: "Pack 12 fotos", price: "$18.990" })} title="Pack 12 fotos" price="$18.990" best /></div><Button disabled={!selected.length} onClick={() => setCheckout("review")} className="mt-5 w-full">Continuar a compra <ArrowRight className="ml-2 h-4 w-4" /></Button><p className="mt-3 text-center text-[11px] text-zinc-400">Pago y entrega simulados</p></aside></div><div className="mt-10 flex items-center justify-between"><div><p className="text-xl font-black tracking-tight">{searched ? "Resultados para tu búsqueda" : "Momentos de la carrera"}</p><p className="mt-1 text-sm text-zinc-500">{photos.length} fotos de muestra · selecciona tus favoritas</p></div><button className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-bold"><SlidersHorizontal className="h-4 w-4" />Filtrar</button></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{photos.map(photo => <button key={photo.id} onClick={() => toggle(photo.id)} className={cn("group relative aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-200 text-left", selected.includes(photo.id) && "ring-4 ring-lime-300 ring-offset-2")}><img src={photo.src} alt={`Foto de carrera ${photo.id}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-1 text-[10px] font-black text-white">#{photo.number}</span><span className={cn("absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full border-2 border-white", selected.includes(photo.id) ? "bg-lime-300 text-zinc-950" : "bg-black/30 text-transparent")}><Check className="h-4 w-4" /></span><span className="absolute bottom-0 left-0 right-0 translate-y-full bg-gradient-to-t from-black/80 p-3 text-[10px] font-bold text-white transition group-hover:translate-y-0">{photo.photographer}</span></button>)}</div>{checkout && <CheckoutModal event={event} pack={pack} selected={selected.length} done={checkout === "done"} onClose={() => setCheckout(null)} onConfirm={() => setCheckout("done")} />}</main></PublicShell>;
}
function PriceOption({ active, title, price, best, onSelect }: { active?: boolean; title: string; price: string; best?: boolean; onSelect: () => void }) { return <button type="button" onClick={onSelect} className={cn("relative flex w-full items-center justify-between rounded-xl border p-3 text-left transition", active ? "border-lime-400 bg-lime-50 ring-1 ring-lime-300" : "border-zinc-200 hover:border-zinc-400")}><div className="flex items-center gap-2"><span className={cn("grid h-4 w-4 place-items-center rounded-full border", active ? "border-lime-500 bg-lime-400" : "border-zinc-300")}><Check className={cn("h-3 w-3", active ? "text-zinc-950" : "text-transparent")} /></span><div><p className="text-sm font-bold">{title}</p>{best && <p className="text-[10px] font-black uppercase text-orange-600">Más conveniente</p>}</div></div><p className="text-sm font-black">{price}</p></button>; }
function CheckoutModal({ event, pack, selected, done, onClose, onConfirm }: { event: RaceEvent; pack: { title: string; price: string }; selected: number; done: boolean; onClose: () => void; onConfirm: () => void }) { return <div className="fixed inset-0 z-50 grid place-items-center bg-zinc-950/60 p-5 backdrop-blur-sm"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">{done ? <div className="py-5 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime-200"><CheckCircle2 className="h-7 w-7 text-emerald-700" /></span><p className="mt-5 text-2xl font-black tracking-tight">¡Compra simulada lista!</p><p className="mt-3 text-sm leading-6 text-zinc-500">Tu pedido de {selected} fotos fue creado como demostración. En la versión real recibirías tu enlace de descarga.</p><Button onClick={onClose} className="mt-7 w-full">Seguir explorando</Button></div> : <><div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase tracking-[.17em] text-orange-600">RESUMEN DE COMPRA</p><h2 className="mt-2 text-2xl font-black tracking-tight">Tus recuerdos están casi listos.</h2></div><button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-zinc-100"><X className="h-4 w-4" /></button></div><div className="mt-6 rounded-2xl bg-zinc-50 p-4 text-sm"><div className="flex justify-between gap-4"><span className="text-zinc-500">Evento</span><b className="text-right">{event.name}</b></div><div className="mt-3 flex justify-between"><span className="text-zinc-500">Selección</span><b>{selected} fotos</b></div><div className="mt-3 flex justify-between"><span className="text-zinc-500">Pack</span><b>{pack.title}</b></div><div className="mt-4 flex justify-between border-t border-zinc-200 pt-4 text-base"><b>Total</b><b>{pack.price}</b></div></div><Button onClick={onConfirm} className="mt-6 w-full">Confirmar compra demo <ArrowRight className="ml-2 h-4 w-4" /></Button><p className="mt-3 text-center text-[11px] text-zinc-400">No se procesará ningún pago en esta maqueta.</p></>}</div></div>; }

const legalContent = {
  privacidad: {
    eyebrow: "INFORMACIÓN LEGAL", title: "Política de privacidad", intro: "Esta política explica, en términos generales, cómo Nómada Race trata la información vinculada al uso de nomadarace.cl. Última actualización: 26 de septiembre de 2026.",
    sections: [
      ["Información que puede tratarse", "Podemos recibir información que envías al escribirnos, como nombre, correo electrónico y el contenido de tu consulta. Al navegar, también pueden generarse datos técnicos habituales, como tipo de navegador, páginas visitadas, identificadores de sesión y dirección IP. Cuando usas la plataforma de fotos, el número de dorsal o el evento consultado puede ser procesado para mostrar resultados. Si eliges buscar mediante selfie, la imagen se envía a Fotop para ayudar a encontrar coincidencias; revisa también el aviso de privacidad y consentimiento que Fotop muestra en ese flujo."],
      ["Para qué la usamos", "Usamos esta información para atender consultas, facilitar el acceso a fotos de eventos, mantener la seguridad y funcionamiento del sitio, entender de forma agregada su uso y mejorar la experiencia. No vendemos datos personales como producto."],
      ["Servicios de terceros", "El sitio puede enlazar o integrar servicios de terceros, incluyendo la plataforma de fotografías, analítica, alojamiento, redes sociales y mapas. Cada servicio trata la información según sus propias políticas. Si realizas una compra, revisa las condiciones que se presenten durante ese proceso."],
      ["Cookies y controles", "Podemos usar cookies o tecnologías similares para recordar preferencias, medir el funcionamiento y proteger el sitio. Puedes restringirlas o eliminarlas desde la configuración de tu navegador; algunas funciones podrían verse afectadas."],
      ["Conservación y seguridad", "Aplicamos medidas técnicas y organizativas razonables para proteger la información. Conservamos los datos solo durante el tiempo necesario para la finalidad informada, cumplir obligaciones aplicables o resolver consultas."],
      ["Tus solicitudes", "Puedes solicitar información sobre tus datos, pedir corrección o eliminación cuando corresponda, o consultar cómo se tratan escribiendo a contacto@nomadafilms.cl. Evaluaremos cada solicitud conforme a la normativa aplicable."],
    ],
  },
  terminos: {
    eyebrow: "INFORMACIÓN LEGAL", title: "Términos y condiciones de compra digital", intro: "Estos términos regulan la compra de material fotográfico digital a través de Nómada Race y sus plataformas asociadas. Última actualización: 30 de septiembre de 2026.",
    sections: [
      ["Aceptación y alcance", "Al realizar una compra de fotografías o de otro material digital de Nómada Race, la persona compradora acepta estos términos y condiciones. La compra comprende únicamente los archivos seleccionados y las condiciones informadas durante el proceso de pago."],
      ["Previsualización y confirmación de compra", "Cada fotografía del catálogo se presenta mediante una vista previa con marca de agua y resolución suficiente para revisar su encuadre, enfoque, iluminación, expresión y calidad general. Antes de pagar, la persona compradora debe revisar la previsualización y los datos de su pedido. Al confirmar el pago, declara que conoce y acepta las características visibles del archivo elegido."],
      ["Ventas finales y exclusión de retracto", "Por tratarse de archivos digitales de acceso o descarga inmediata, Nómada Race no se adhiere al derecho de retracto respecto de estas compras, en la medida permitida por la legislación aplicable. Una vez habilitado el acceso al archivo, no se realizan cambios ni reembolsos por cambio de opinión, arrepentimiento, aspectos visibles en la previsualización, apariencia personal en la toma, ni expectativas de retoque o edición posterior."],
      ["Excepciones: reembolso o reemplazo", "Evaluaremos un reembolso o reemplazo únicamente si existe un error técnico de entrega que no pueda resolverse dentro de 48 horas hábiles, o un error de etiquetado que entregue la fotografía de otro corredor. Estas reglas se aplican sin perjuicio de los derechos irrenunciables que reconozca la ley."],
      ["Licencia de uso personal", "La compra otorga una licencia personal, no exclusiva e ilimitada en el tiempo para conservar, compartir en redes sociales, imprimir para uso personal y archivar la fotografía adquirida. Queda prohibida su reventa, cesión o uso comercial, publicitario, corporativo o de marca sin autorización previa y escrita de Nómada Race y la licencia comercial correspondiente."],
      ["Cambios y contacto", "La versión vigente será la publicada en esta página. Para consultas sobre una compra, un archivo o estas condiciones, escríbenos a contacto@nomadafilms.cl."],
    ],
  },
} as const;

function LegalPage({ kind }: { kind: keyof typeof legalContent }) {
  const content = legalContent[kind];
  return <PublicShell><main><header className="border-b border-zinc-200 bg-[#f2f6e7]"><div className="mx-auto max-w-5xl px-5 py-16 sm:py-20 lg:px-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">{content.eyebrow}</p><h1 className="mt-3 text-5xl font-black leading-[.92] tracking-[-.075em] text-zinc-950 sm:text-6xl">{content.title}</h1><p className="mt-6 max-w-3xl text-lg leading-8 text-zinc-600">{content.intro}</p></div></header><article className="mx-auto max-w-5xl px-5 py-14 sm:py-16 lg:px-8"><p className="max-w-3xl text-sm leading-7 text-zinc-500">Este texto busca explicar nuestras prácticas de forma clara y no reemplaza asesoría legal profesional.</p><div className="mt-10 grid gap-8">{content.sections.map(([title, copy], index) => <section key={title} className="border-t border-zinc-200 pt-8"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">{String(index + 1).padStart(2, "0")}</p><h2 className="mt-3 text-3xl font-black tracking-[-.055em] text-zinc-950">{title}</h2><p className="mt-4 max-w-3xl text-base leading-8 text-zinc-600">{copy}</p></section>)}</div><section className="mt-14 rounded-3xl bg-zinc-950 p-7 text-white sm:p-9"><h2 className="text-2xl font-black tracking-[-.05em]">¿Tienes una consulta?</h2><p className="mt-3 max-w-xl leading-7 text-zinc-300">Escríbenos y te orientaremos sobre el uso del sitio, las fotografías o estas condiciones.</p><a href={CONTACT_MAILTO} className="mt-6 inline-flex"><Button>Contactar a Nómada Race <Mail className="ml-2 h-4 w-4" /></Button></a></section></article></main></PublicShell>;
}

function PublicInfoPage({ kind }: { kind: "organizadores" | "fotografos" | "faq" | "blog" | "contacto" | "sobre" }) {
  const content = {
    organizadores: { eyebrow: "NÓMADA PARA EVENTOS", title: "Una carrera que se recuerda.", copy: "Transformamos la energía de tu evento en una experiencia fotográfica memorable para cada participante.", cta: "Conversemos sobre tu evento" },
    fotografos: { eyebrow: "COMUNIDAD NÓMADA", title: "Tu mirada mueve la carrera.", copy: "Buscamos fotógrafos que entiendan la velocidad, el esfuerzo y la alegría de cruzar una meta.", cta: "Acceder al portal" },
    faq: { eyebrow: "CENTRO DE AYUDA", title: "Preguntas que van al ritmo contigo.", copy: "Todo lo que necesitas saber para encontrar, elegir y guardar tus fotos.", cta: "Escríbenos" },
    blog: { eyebrow: "HISTORIAS EN MOVIMIENTO", title: "Todo lo que pasa entre la partida y la meta.", copy: "Entrenamiento, comunidad y personas que hacen del deporte una forma de estar presentes.", cta: "Ver eventos" },
    contacto: { eyebrow: "HABLEMOS", title: "Estamos en la ruta contigo.", copy: "Cuéntanos qué necesitas. Esta maqueta simula el formulario de contacto.", cta: "Enviar mensaje" },
    sobre: { eyebrow: "NÓMADA RACE", title: "La carrera también se queda contigo.", copy: "Conectamos a corredores con fotografías profesionales e información útil para seguir viviendo cada ruta después de la meta.", cta: "Buscar mis fotos" },
  }[kind];
  return <PublicShell><main><section className="border-b border-zinc-200 bg-[#f2f6e7]"><div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">{content.eyebrow}</p><h1 className="mt-3 max-w-3xl text-5xl font-black leading-[.92] tracking-[-.075em] text-zinc-950 sm:text-7xl">{content.title}</h1><p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600">{content.copy}</p></div></section>{kind === "faq" ? <FaqBody /> : kind === "blog" ? <BlogBody /> : kind === "contacto" ? <ContactBody /> : kind === "fotografos" ? <PhotographersBody /> : kind === "sobre" ? <AboutBody /> : <OrganizersBody cta={content.cta} />}</main></PublicShell>;
}
function OrganizersBody({ cta }: { cta: string }) { return <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="grid gap-5 md:grid-cols-3"><InfoTile icon={Camera} number="01" title="Cobertura a medida" copy="Una red experta de fotógrafos para cada tramo de tu evento." /><InfoTile icon={Sparkles} number="02" title="Experiencia de marca" copy="Una plataforma bella, simple y diseñada para tus corredores." /><InfoTile icon={BarChart3} number="03" title="Información clara" copy="Visibilidad sobre fotos, ventas y desempeño del evento." /></div><div className="mt-16 rounded-3xl bg-zinc-950 p-8 text-white sm:p-12"><h2 className="max-w-xl text-4xl font-black tracking-[-.06em]">Tu evento merece seguir vivo después de la meta.</h2><a href={CONTACT_MAILTO} className="mt-7 inline-flex"><Button>{cta} <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div></section>; }
function AboutBody() { return <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="grid gap-5 md:grid-cols-3"><InfoTile icon={Camera} number="01" title="Fotos que cuentan" copy="Encontramos la energía, el esfuerzo y la emoción que hacen única cada carrera." /><InfoTile icon={CalendarDays} number="02" title="Rutas todo el año" copy="Consulta carreras, fechas y distancias para elegir tu próximo desafío." /><InfoTile icon={Heart} number="03" title="Recuerdos para volver" copy="Accede a tus momentos y compártelos con quienes te acompañaron." /></div><div className="mt-16 rounded-3xl bg-zinc-950 p-8 text-white sm:p-12"><h2 className="max-w-xl text-4xl font-black tracking-[-.06em]">Tu próxima historia empieza en la ruta.</h2><p className="mt-4 max-w-xl leading-7 text-zinc-300">Explora tus fotos de carrera o descubre el calendario de próximos eventos.</p><div className="mt-7 flex flex-wrap gap-3"><a href={PHOTO_STORE_URL} target="_blank" rel="noreferrer"><Button>Buscar mis fotos <ArrowRight className="ml-2 h-4 w-4" /></Button></a><Link href="/eventos" className="inline-flex"><Button variant="dark">Ver calendario <CalendarDays className="ml-2 h-4 w-4" /></Button></Link></div></div></section>; }
function InfoTile({ icon: Icon, number, title, copy }: { icon: LucideIcon; number: string; title: string; copy: string }) { return <div className="rounded-3xl bg-white p-7"><div className="flex justify-between"><Icon className="h-7 w-7 text-orange-500" /><span className="text-sm font-black text-zinc-300">{number}</span></div><h3 className="mt-10 text-xl font-black">{title}</h3><p className="mt-3 text-sm leading-6 text-zinc-500">{copy}</p></div>; }
function PhotographersBody() { return <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><SectionHeading title="Detrás de cada gran foto" copy="Una comunidad de profesionales que corre con cámara en mano." /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{photographers.slice(0, 8).map(person => <div key={person.email} className="rounded-3xl bg-white p-5"><span className={cn("grid h-12 w-12 place-items-center rounded-2xl text-sm font-black text-zinc-950", person.color)}>{person.initials}</span><p className="mt-5 font-black">{person.name}</p><p className="mt-1 text-sm text-zinc-500">{person.specialty}</p></div>)}</div><div className="mt-12 rounded-3xl bg-orange-500 p-8 text-white sm:flex sm:items-center sm:justify-between"><div><p className="text-2xl font-black tracking-tight">¿Quieres estar en la próxima ruta?</p><p className="mt-1 text-orange-100">Revisa tu portal de fotógrafo en modo demo.</p></div><Link href="/fotografos/login"><Button variant="dark" className="mt-5 sm:mt-0">Ir al portal <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></div></section>; }
function PacksPricingPage() { return <PublicShell><main><section className="border-b border-zinc-200 bg-[#f2f6e7]"><div className="mx-auto max-w-5xl px-5 py-16 lg:px-8"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">FOTOS DE CARRERA</p><h1 className="mt-3 text-5xl font-black leading-[.92] tracking-[-.075em] text-zinc-950 sm:text-6xl">Packs y precios.</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">Revisa las alternativas disponibles dentro de la galería de cada evento. El valor final puede variar según la carrera y se confirma antes de pagar.</p></div></section><section className="mx-auto max-w-5xl px-5 py-16 lg:px-8"><div className="grid gap-4 md:grid-cols-3"><InfoTile icon={FileImage} number="01" title="Foto individual" copy="Descarga una imagen en alta resolución. Como referencia, algunas galerías parten desde $3.000." /><InfoTile icon={Images} number="02" title="Packs de fotos" copy="Elige la combinación disponible para guardar más momentos de tu carrera." /><InfoTile icon={Download} number="03" title="Entrega digital" copy="Recibe tus archivos listos para descargar y volver a compartir." /></div><div className="mt-12 rounded-3xl bg-zinc-950 p-8 text-white sm:p-10"><h2 className="text-3xl font-black tracking-[-.05em]">Consulta el precio de tu evento.</h2><p className="mt-3 max-w-xl leading-7 text-zinc-300">Entra a la galería, selecciona tus fotos y revisa el pack disponible antes de confirmar la compra.</p><a href={PHOTO_STORE_URL} target="_blank" rel="noreferrer" className="mt-7 inline-flex"><Button>Ver eventos y precios <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div><p className="mt-6 text-xs leading-6 text-zinc-500">Valores referenciales. El precio, los packs y las condiciones aplicables son los que muestra Fotop dentro de cada evento.</p></section></main></PublicShell>; }

function FaqBody() { const questions = [
  ["¿Cómo encuentro mis fotos?", "Entra al portal de fotografías desde el botón Comprar fotos, elige tu evento y revisa la galería disponible. Usa la búsqueda con selfie desde la galería del evento para ubicar tus imágenes."],
  ["¿Cuándo estarán disponibles las fotos?", "Las fotografías se publican una vez finalizada la cobertura y el proceso de selección del evento. Revisa el portal de fotografías para conocer la disponibilidad de tu carrera."],
  ["¿Puedo comprar más de una fotografía?", "Sí. En cada galería puedes elegir fotografías individuales o seleccionar varias imágenes y comprar el pack que más te acomode."],
  ["¿Qué es una preventa?", "La preventa te permite asegurar un pack de fotografías antes de la carrera, normalmente con una condición especial. Después del evento podrás ingresar al portal para revisar tu galería."],
  ["¿Cómo descargo mis fotos?", "Después de completar la compra, ingresa al portal de fotografías con los datos de tu pedido. Desde ahí podrás acceder a tus imágenes en alta resolución y descargarlas."],
  ["No encuentro mis fotos, ¿qué hago?", "Primero confirma que elegiste el evento correcto y que la galería ya está publicada. Si aún no encuentras tus fotos, escríbenos a contacto@nomadafilms.cl indicando tu nombre y evento."],
]; const [active, setActive] = useState<number | null>(0); return <section className="mx-auto max-w-3xl px-5 py-16">{questions.map(([question, answer], index) => <button key={question} onClick={() => setActive(active === index ? null : index)} className="w-full border-b border-zinc-200 py-6 text-left"><div className="flex items-center justify-between gap-4"><span className="text-lg font-black">{question}</span><ChevronDown className={cn("h-5 w-5 text-orange-600 transition", active === index && "rotate-180")} /></div>{active === index && <p className="mt-3 max-w-2xl pr-8 text-sm leading-7 text-zinc-500">{answer}</p>}</button>)}</section>; }
function BlogBody() { return <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><Link href="/blog/primeros-10k" className="group grid overflow-hidden rounded-[2rem] border border-zinc-200 bg-white shadow-[0_18px_55px_rgba(24,28,31,.09)] transition duration-300 hover:-translate-y-1 hover:border-orange-200 md:grid-cols-[1.1fr_.9fr]"><div className="relative min-h-72 overflow-hidden"><img src="https://images.unsplash.com/photo-1567856539622-15401a9e8317?auto=format&fit=crop&w=1500&q=85" alt="Corredor entrenando al amanecer en una ciudad" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" /></div><div className="flex flex-col justify-center p-7 sm:p-10"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">GUÍA PARA PRINCIPIANTES · 8 MIN</p><h2 className="mt-4 text-3xl font-black leading-[.95] tracking-[-.065em] text-zinc-950 sm:text-4xl">Tips previos a tu primer 10K</h2><p className="mt-5 max-w-lg leading-7 text-zinc-600">Un plan simple para llegar con calma a la línea de partida: ritmo, descanso, hidratación y lo que realmente necesitas para disfrutar la experiencia.</p><span className="mt-7 flex items-center gap-2 text-sm font-black text-zinc-950 group-hover:text-orange-600">Leer guía <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></div></Link></section>; }

function TenKArticle() { return <PublicShell><article><header className="relative isolate overflow-hidden bg-zinc-950 text-white"><img src="https://images.unsplash.com/photo-1567856539622-15401a9e8317?auto=format&fit=crop&w=2000&q=90" alt="Corredor preparando su primer 10K al amanecer" className="absolute inset-0 h-full w-full object-cover opacity-35" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/30" /><div className="relative mx-auto max-w-5xl px-5 py-20 sm:py-28 lg:px-8"><Link href="/blog" className="text-sm font-bold text-zinc-300 hover:text-white">← Volver al blog</Link><p className="mt-12 text-xs font-black uppercase tracking-[.2em] text-orange-300">GUÍA PARA PRINCIPIANTES · 8 MIN DE LECTURA</p><h1 className="mt-5 max-w-4xl text-5xl font-black leading-[.9] tracking-[-.08em] sm:text-7xl">Tips previos<br />a tu primer 10K.</h1><p className="mt-7 max-w-2xl text-lg leading-8 text-zinc-200">No necesitas correr perfecto: necesitas llegar con un plan realista, energía y ganas de cruzar la meta.</p><p className="mt-8 text-sm font-semibold text-zinc-400">Autor: <a href="https://nomadarace.cl" className="text-zinc-200 underline decoration-orange-400/70 underline-offset-4 transition hover:text-white">Nómada Race · nomadarace.cl</a> · {getBlogPublicationDate("primeros-10k").label}</p></div></header><div className="mx-auto grid max-w-5xl gap-12 px-5 py-16 lg:grid-cols-[minmax(0,1fr)_220px] lg:px-8"><div className="prose-like min-w-0 text-[1.0625rem] leading-8 text-zinc-700"><p className="text-xl leading-8 text-zinc-600">Tu primer 10K no se trata de perseguir un tiempo. Se trata de prepararte con la calma suficiente para que la carrera sea una buena experiencia de principio a fin.</p><h2 className="mt-12 text-3xl font-black tracking-[-.055em] text-zinc-950">1. Construye confianza, no kilómetros de golpe</h2><p>Si estás empezando, alternar caminata y trote es una estrategia inteligente. Prioriza tres sesiones semanales, deja al menos un día de descanso entre ellas y aumenta el volumen de forma gradual. Tu cuerpo necesita tiempo para adaptarse al impacto de correr.</p><div className="my-9 rounded-3xl border border-orange-100 bg-orange-50 p-6"><h3 className="text-lg font-black text-zinc-950">Una regla simple para tu ritmo</h3><p className="mt-2 text-base leading-7 text-zinc-600">La mayor parte de tus trotes debería permitirte decir una frase corta sin quedarte sin aire. Si no puedes hablar, baja el ritmo o intercala caminata.</p></div><h2 className="mt-12 text-3xl font-black tracking-[-.055em] text-zinc-950">2. La semana previa: menos es más</h2><p>No intentes compensar entrenamientos al final. Durante los últimos días prioriza sueño, comidas conocidas y trotes suaves. Llegar descansado vale más que añadir una sesión intensa que no alcanzará a darte una mejora real.</p><img src="https://images.unsplash.com/photo-1655071266455-28305eec0b4e?auto=format&fit=crop&w=1400&q=85" alt="Corredor avanzando por una avenida durante un entrenamiento matinal" className="my-10 aspect-[16/9] w-full rounded-[1.75rem] object-cover shadow-lg" /><h2 className="text-3xl font-black tracking-[-.055em] text-zinc-950">3. Prepara lo esencial la noche anterior</h2><p>Deja lista tu ropa, zapatillas cómodas, dorsal si corresponde, una capa ligera para antes de partir y una botella de agua. No estrenes zapatillas, calcetines ni alimentos el día de la carrera: lo conocido reduce sorpresas.</p><h3 className="mt-8 text-2xl font-black tracking-[-.045em] text-zinc-950">Checklist de salida</h3><ul className="mt-4 grid gap-3 text-base"><li>• Ropa cómoda para la temperatura del día.</li><li>• Zapatillas que ya hayas usado para correr.</li><li>• Agua para antes y después; ajusta según calor y duración.</li><li>• Un snack conocido si lo necesitas, idealmente con tiempo para digerirlo.</li></ul><h2 className="mt-12 text-3xl font-black tracking-[-.055em] text-zinc-950">4. El día del 10K: parte más lento de lo que crees</h2><p>Los primeros kilómetros deben sentirse controlados. Guarda energía para la segunda mitad, toma agua cuando lo necesites y escucha tu cuerpo. Si aparece dolor agudo, mareo o malestar que empeora, detente y pide ayuda.</p><h2 className="mt-12 text-3xl font-black tracking-[-.055em] text-zinc-950">5. Cruza la meta y date crédito</h2><p>Camina algunos minutos al terminar, hidrátate y come algo que ya sepas que te sienta bien. Tu primer 10K no define el siguiente; es el punto de partida de muchas más carreras.</p><aside className="mt-12 rounded-[1.75rem] bg-zinc-950 p-7 text-white"><h2 className="text-2xl font-black tracking-[-.05em]">Tu meta es disfrutar el proceso.</h2><p className="mt-3 leading-7 text-zinc-300">Este artículo es orientación general y no sustituye la evaluación de un profesional de salud. Si tienes una condición médica, dolor persistente o dudas antes de empezar a entrenar, busca asesoría profesional.</p></aside></div><aside className="h-fit rounded-3xl border border-zinc-200 bg-white p-5 text-sm lg:sticky lg:top-24"><p className="font-black text-zinc-950">En esta guía</p><nav className="mt-4 grid gap-3 text-zinc-500"><a href="#" className="hover:text-orange-600">Construye confianza</a><a href="#" className="hover:text-orange-600">Semana previa</a><a href="#" className="hover:text-orange-600">Checklist</a><a href="#" className="hover:text-orange-600">Día de carrera</a></nav></aside></div><section className="border-t border-zinc-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-12 lg:px-8"><h2 className="text-2xl font-black tracking-[-.05em] text-zinc-950">Fuentes para seguir aprendiendo</h2><ul className="mt-5 grid gap-3 text-sm leading-6 text-zinc-600"><li><a className="font-bold text-orange-600 hover:underline" href="https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/" target="_blank" rel="noreferrer">NHS: Couch to 5K running plan</a> — progresión, descanso y preparación para quienes comienzan.</li><li><a className="font-bold text-orange-600 hover:underline" href="https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down" target="_blank" rel="noreferrer">American Heart Association: Warm Up, Cool Down</a> — importancia de calentar y volver a la calma.</li><li><a className="font-bold text-orange-600 hover:underline" href="https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/" target="_blank" rel="noreferrer">NHS: lesiones frecuentes al correr</a> — señales para detenerse y consultar.</li></ul></div></section></article></PublicShell>; }
function ContactBody() { return <section className="mx-auto grid max-w-5xl gap-10 px-5 py-16 md:grid-cols-[.75fr_1.25fr]"><div><p className="text-2xl font-black tracking-tight">Hagamos que pase.</p><p className="mt-3 leading-7 text-zinc-500">Para corredores, organizaciones, prensa y quienes quieran sumarse a Nómada Race.</p><div className="mt-8 space-y-4 text-sm font-bold text-zinc-600"><a href={CONTACT_MAILTO} className="flex gap-3 transition hover:text-orange-600"><Mail className="h-5 w-5 text-orange-500" />{CONTACT_EMAIL}</a><p className="flex gap-3"><MapPin className="h-5 w-5 text-orange-500" />Santiago, Chile</p></div></div><div className="rounded-3xl bg-white p-6 sm:p-8"><Mail className="h-10 w-10 text-orange-500" /><h2 className="mt-5 text-2xl font-black">Escríbenos directamente.</h2><p className="mt-3 max-w-md text-sm leading-6 text-zinc-500">Abre tu correo para escribirnos. Cuéntanos lo que necesitas y te responderemos a la brevedad.</p><a href={CONTACT_MAILTO} className="mt-7 inline-flex"><Button>Enviar un correo <ArrowRight className="ml-2 h-4 w-4" /></Button></a></div></section>; }

function DemoPage() { return <main className="grid min-h-screen place-items-center bg-zinc-950 px-5 py-12 text-white"><div className="w-full max-w-3xl"><div className="text-center"><Logo inverse /><p className="mt-10 text-xs font-black uppercase tracking-[.25em] text-lime-300">MAQUETA FUNCIONAL V1</p><h1 className="mt-4 text-5xl font-black tracking-[-.08em] sm:text-7xl">Vive la carrera.<br /><span className="text-lime-300">Guarda el momento.</span></h1><p className="mx-auto mt-5 max-w-xl text-zinc-400">Explora la tienda de fotos para corredores o el acceso discreto para fotógrafos. Toda la información es una simulación de producto.</p></div><div className="mt-12 grid gap-5 md:grid-cols-2"><DemoCard index="01" icon={Heart} accent="bg-orange-500" title="Corredores" copy="Busca, selecciona y compra tus mejores momentos de carrera." href="/" action="Buscar mis fotos" /><DemoCard index="02" icon={Camera} accent="bg-lime-300" darkIcon title="Fotógrafos" copy="Gestiona eventos, fotos y entregas desde tu portal." href="/fotografos/login" action="Ingreso fotógrafos" /></div><p className="mt-10 text-center text-xs text-zinc-500">Nómada Race · Prototipo navegable · Sin conexión a servicios reales</p></div></main>; }
function DemoCard({ index, icon: Icon, accent, title, copy, href, action, darkIcon }: { index: string; icon: LucideIcon; accent: string; title: string; copy: string; href: string; action: string; darkIcon?: boolean }) { return <Link href={href} className="group rounded-3xl border border-zinc-800 bg-zinc-900 p-6 transition hover:-translate-y-1 hover:border-zinc-600"><div className="flex justify-between"><span className={cn("grid h-12 w-12 place-items-center rounded-2xl", accent, darkIcon ? "text-zinc-950" : "text-white")}><Icon className="h-6 w-6" /></span><span className="text-sm font-black text-zinc-600">{index}</span></div><h2 className="mt-9 text-2xl font-black">{title}</h2><p className="mt-3 text-sm leading-6 text-zinc-400">{copy}</p><span className="mt-8 flex items-center gap-2 text-sm font-black text-lime-300">{action}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>; }

type PortalKind = "photographer" | "admin";
const photogMenu = [["Resumen", "/fotografos/dashboard", LayoutDashboard], ["Mis eventos", "/fotografos/eventos", CalendarDays], ["Subir fotos", "/fotografos/subir", UploadCloud], ["Mi perfil", "/fotografos/perfil", CircleUserRound]] as const;
const adminMenu = [["Resumen", "/admin", LayoutDashboard], ["Eventos", "/admin/eventos", CalendarDays], ["Fotógrafos", "/admin/fotografos", Camera], ["Fotos", "/admin/fotos", Images], ["Productos", "/admin/productos", Tag], ["Ventas", "/admin/ventas", TrendingUp], ["Pedidos", "/admin/pedidos", Package], ["Clientes", "/admin/clientes", Users], ["Configuración", "/admin/configuracion", Settings2]] as const;

function PortalShell({ kind, children }: { kind: PortalKind; children: React.ReactNode }) {
  const path = usePathname();
  const [mobile, setMobile] = useState(false);
  const menu = kind === "admin" ? adminMenu : photogMenu;
  const name = kind === "admin" ? "Nómada CMS" : "Nómada Studio";
  const profile = kind === "admin" ? "Equipo Nómada" : "Camila Rojas";
  return <div className="min-h-screen bg-[#f7f7f5] text-zinc-950"><aside className={cn("fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col bg-zinc-950 p-5 text-white transition-transform lg:translate-x-0", mobile ? "translate-x-0" : "-translate-x-full")}><div className="flex items-center justify-between"><Logo inverse small /><button onClick={() => setMobile(false)} className="lg:hidden"><X className="h-5 w-5" /></button></div><p className="mt-2 pl-1 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-500">{kind === "admin" ? "Administración" : "Portal fotógrafo"}</p><nav className="mt-9 grid gap-1">{menu.map(([label, href, Icon]) => { const active = href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`); return <Link onClick={() => setMobile(false)} key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition", active ? "bg-lime-300 text-zinc-950" : "text-zinc-400 hover:bg-zinc-900 hover:text-white")}><Icon className="h-[1.125rem] w-[1.125rem]" />{label}</Link>; })}</nav><div className="mt-auto border-t border-zinc-800 pt-5"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-orange-400 text-xs font-black text-zinc-950">{kind === "admin" ? "NR" : "CR"}</span><div className="min-w-0"><p className="truncate text-sm font-black">{profile}</p><p className="text-[11px] text-zinc-500">Modo demostración</p></div></div><Link href="/demo" className="mt-5 flex items-center gap-3 px-2 text-xs font-bold text-zinc-500 hover:text-white"><LogOut className="h-4 w-4" />Salir al demo</Link></div></aside>{mobile && <button onClick={() => setMobile(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" aria-label="Cerrar menú" />}<div className="lg:pl-[17rem]"><header className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-zinc-200 bg-[#f7f7f5]/90 px-5 backdrop-blur lg:px-8"><button onClick={() => setMobile(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 bg-white lg:hidden"><Menu className="h-5 w-5" /></button><div className="hidden items-center gap-2 lg:flex"><span className="text-sm font-black">{name}</span><span className="rounded-full bg-lime-200 px-2 py-0.5 text-[10px] font-black">DEMO</span></div><div className="flex items-center gap-3"><ThemeToggle compact /><button className="grid h-9 w-9 place-items-center rounded-full bg-white text-zinc-500"><Mail className="h-4 w-4" /></button><span className="hidden text-sm font-bold sm:block">{profile}</span><span className="grid h-9 w-9 place-items-center rounded-full bg-zinc-900 text-[10px] font-black text-white">{kind === "admin" ? "NR" : "CR"}</span></div></header><main className="px-5 py-7 lg:px-8 lg:py-9">{children}</main></div></div>;
}

function MetricCard({ icon: Icon, label, value, detail, tone = "lime" }: { icon: LucideIcon; label: string; value: string; detail: string; tone?: "lime" | "orange" | "sky" | "violet" }) { const toneStyles = { lime: "bg-lime-200", orange: "bg-orange-200", sky: "bg-sky-200", violet: "bg-violet-200" }; return <div className="rounded-2xl border border-zinc-200 bg-white p-5"><div className="flex items-start justify-between"><span className={cn("grid h-10 w-10 place-items-center rounded-xl", toneStyles[tone])}><Icon className="h-5 w-5" /></span><MoreHorizontal className="h-4 w-4 text-zinc-400" /></div><p className="mt-6 text-xs font-bold text-zinc-500">{label}</p><p className="mt-1 text-2xl font-black tracking-[-.05em]">{value}</p><p className="mt-2 text-[11px] font-bold text-emerald-600">{detail}</p></div>; }

function PortalHeading({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy?: string; action?: React.ReactNode }) { return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div>{eyebrow && <p className="mb-1 text-[10px] font-black uppercase tracking-[.18em] text-orange-600">{eyebrow}</p>}<h1 className="text-3xl font-black tracking-[-.055em]">{title}</h1>{copy && <p className="mt-2 max-w-xl text-sm text-zinc-500">{copy}</p>}</div>{action}</div>; }

function PhotographerLogin() { return <LoginScreen kind="photographer" />; }
function AdminLogin() { return <LoginScreen kind="admin" />; }
function LoginScreen({ kind }: { kind: PortalKind }) { const [show, setShow] = useState(false); const href = kind === "admin" ? "/admin" : "/fotografos/dashboard"; const title = kind === "admin" ? "Tu operación, en orden." : "El próximo momento empieza aquí."; return <main className="grid min-h-screen bg-zinc-950 lg:grid-cols-2"><section className="relative hidden overflow-hidden p-10 text-white lg:block"><div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: `url(${kind === "admin" ? photoCards[2].src : photoCards[0].src})` }} /><div className="absolute inset-0 bg-gradient-to-b from-zinc-950/40 to-zinc-950" /><div className="relative flex h-full flex-col"><Logo inverse /><div className="mt-auto"><p className="text-xs font-black uppercase tracking-[.22em] text-lime-300">NÓMADA RACE</p><h1 className="mt-4 max-w-md text-5xl font-black leading-none tracking-[-.07em]">{title}</h1><p className="mt-5 max-w-md leading-7 text-zinc-300">{kind === "admin" ? "Panel de control para que cada detalle de la experiencia siga corriendo." : "Tu trabajo convierte esfuerzo en recuerdos. Gestiona tus eventos desde un solo lugar."}</p></div></div></section><section className="grid place-items-center bg-[#fbfbf9] px-5 py-12"><div className="w-full max-w-sm"><div className="lg:hidden"><Logo /></div><p className="mt-12 text-xs font-black uppercase tracking-[.2em] text-orange-600">{kind === "admin" ? "CMS EMPRESA" : "PORTAL FOTÓGRAFOS"}</p><h2 className="mt-3 text-3xl font-black tracking-[-.06em]">Bienvenido de vuelta.</h2><p className="mt-3 text-sm leading-6 text-zinc-500">Ingresa con tus credenciales o continúa con la cuenta demostración.</p><form className="mt-8 space-y-5" onSubmit={e => e.preventDefault()}><label className="block text-sm font-bold">Email<input type="email" defaultValue={kind === "admin" ? "admin@nomadarace.cl" : "camila@nomadarace.cl"} className="mt-2 h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm outline-none focus:border-orange-500" /></label><label className="block text-sm font-bold">Contraseña<div className="relative mt-2"><input type={show ? "text" : "password"} defaultValue="demo2026" className="h-12 w-full rounded-xl border border-zinc-200 bg-white px-4 pr-14 text-sm outline-none focus:border-orange-500" /><button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-xs font-bold text-zinc-500">{show ? "Ocultar" : "Ver"}</button></div></label><Link href={href}><Button className="mt-2 w-full">Ingresar <ArrowRight className="ml-2 h-4 w-4" /></Button></Link></form><div className="mt-6 rounded-xl border border-lime-200 bg-lime-50 p-3 text-xs leading-5 text-lime-900"><Sparkles className="mr-1 inline h-3.5 w-3.5" /><b>Modo demo:</b> cualquier dato permite entrar. No hay autenticación real.</div><Link href="/demo" className="mt-8 block text-center text-sm font-bold text-zinc-500 hover:text-zinc-950">← Volver a las experiencias</Link></div></section></main>; }

function PhotographerDashboard() { return <PortalShell kind="photographer"><PortalHeading eyebrow="HOLA, CAMILA" title="Tu semana en la ruta." copy="Aquí tienes un resumen de tu actividad y próximos eventos." action={<Link href="/fotografos/subir"><Button><UploadCloud className="mr-2 h-4 w-4" />Subir fotografías</Button></Link>} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={CalendarDays} label="Eventos asignados" value="4" detail="2 esta semana" /><MetricCard icon={Images} label="Fotos cargadas" value="2.840" detail="+380 esta semana" tone="sky" /><MetricCard icon={Sparkles} label="Procesadas" value="2.166" detail="76% de tu carga" tone="violet" /><MetricCard icon={Wallet} label="Tus ingresos" value="$248.680" detail="+12,5% vs. agosto" tone="orange" /></div><div className="mt-7 grid gap-6 xl:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-black">Próximos eventos</h2><p className="mt-1 text-sm text-zinc-500">Tus próximas coberturas asignadas</p></div><Link href="/fotografos/eventos" className="text-xs font-black text-orange-600">Ver todos</Link></div><div className="mt-5 divide-y divide-zinc-100">{events.slice(0, 3).map((event, index) => <Link href={`/fotografos/eventos/${event.id}`} key={event.id} className="flex items-center gap-4 py-4 first:pt-0"><div className="grid h-11 w-11 place-items-center rounded-xl bg-zinc-100 text-center text-[10px] font-black"><span>{event.shortDate.split(" ")[0]}<br />{event.shortDate.split(" ")[1]}</span></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-black">{event.name}</p><p className="mt-1 text-xs text-zinc-500">{event.place} · {event.city}</p></div><StatusPill status={index === 0 ? "Confirmado" : event.status} /><ChevronRight className="h-4 w-4 text-zinc-400" /></Link>)}</div></section><section className="rounded-2xl bg-zinc-950 p-6 text-white"><p className="text-xs font-black uppercase tracking-[.17em] text-lime-300">PROGRESO DEL MES</p><p className="mt-5 text-4xl font-black tracking-[-.06em]">76%</p><p className="mt-1 text-sm text-zinc-400">de tus fotos ya procesadas</p><div className="mt-7 h-3 overflow-hidden rounded-full bg-zinc-800"><div className="h-full w-[76%] rounded-full bg-lime-300" /></div><div className="mt-8 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-5"><div><p className="text-lg font-black">2.166</p><p className="text-[11px] text-zinc-500">completadas</p></div><div><p className="text-lg font-black">674</p><p className="text-[11px] text-zinc-500">en proceso</p></div></div></section></div></PortalShell>; }

function PhotographerEvents({ detail }: { detail?: string }) { const event = events.find(item => item.id === detail) ?? events[0]; if (detail) return <PortalShell kind="photographer"><Link href="/fotografos/eventos" className="text-sm font-bold text-zinc-500">← Mis eventos</Link><div className="mt-6 overflow-hidden rounded-3xl bg-white"><div className="relative h-56"><img src={event.cover} alt="Evento" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" /><div className="absolute bottom-6 left-6 text-white"><StatusPill status="Confirmado" /><h1 className="mt-3 text-3xl font-black tracking-[-.05em]">{event.name}</h1></div></div><div className="grid gap-8 p-6 lg:grid-cols-[1fr_260px]"><div><div className="grid gap-5 sm:grid-cols-2"><InfoLine icon={CalendarDays} label="Fecha y horario" value={`${event.date} · 07:00 hrs`} /><InfoLine icon={MapPin} label="Punto de encuentro" value={event.place} /><InfoLine icon={Users} label="Equipo asignado" value="4 fotógrafos" /><InfoLine icon={Images} label="Meta de cobertura" value="4.500 fotografías" /></div><div className="mt-8 border-t border-zinc-100 pt-6"><p className="text-sm font-black">Instrucciones de cobertura</p><ul className="mt-4 grid gap-3 text-sm leading-6 text-zinc-600"><li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />Acreditación disponible desde las 06:15 en zona de producción.</li><li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />Sube un primer bloque antes de las 11:30 para iniciar procesamiento.</li><li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />Prioriza arcos, animación y los últimos 200 metros de meta.</li></ul></div></div><aside className="rounded-2xl bg-[#eef6d4] p-5"><p className="text-xs font-black uppercase tracking-[.16em] text-zinc-600">TU AVANCE</p><p className="mt-3 text-3xl font-black">1.240 <span className="text-sm text-zinc-500">fotos</span></p><div className="mt-4 h-2 overflow-hidden rounded-full bg-white"><div className="h-full w-[28%] bg-orange-500" /></div><p className="mt-2 text-xs font-bold text-zinc-500">28% de meta estimada</p><Link href="/fotografos/subir"><Button className="mt-6 w-full">Subir fotografías</Button></Link></aside></div></div></PortalShell>;
  return <PortalShell kind="photographer"><PortalHeading title="Mis eventos" copy="Revisa tus coberturas, instrucciones y avance de carga." action={<Link href="/fotografos/subir"><Button><UploadCloud className="mr-2 h-4 w-4" />Subir fotos</Button></Link>} /><div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><div className="hidden grid-cols-[1.4fr_1fr_.9fr_.7fr_32px] gap-4 border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-400 md:grid"><span>Evento</span><span>Fecha</span><span>Estado</span><span>Fotos</span><span /></div>{events.slice(0, 4).map(event => <Link key={event.id} href={`/fotografos/eventos/${event.id}`} className="grid gap-3 border-b border-zinc-100 px-5 py-4 last:border-0 md:grid-cols-[1.4fr_1fr_.9fr_.7fr_32px] md:items-center md:gap-4"><div className="flex items-center gap-3"><img src={event.cover} alt="" className="h-11 w-11 rounded-xl object-cover" /><div><p className="text-sm font-black">{event.name}</p><p className="mt-1 text-xs text-zinc-500">{event.city}</p></div></div><span className="text-sm text-zinc-600">{event.date}</span><StatusPill status={event.status === "Fotos listas" ? "Completado" : "Confirmado"} /><span className="text-sm font-bold">{event.photos.toLocaleString("es-CL") || "—"}</span><ChevronRight className="hidden h-4 w-4 text-zinc-400 md:block" /></Link>)}</div></PortalShell>;
}
function InfoLine({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) { return <div className="flex gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-zinc-100"><Icon className="h-4 w-4" /></span><div><p className="text-[11px] font-bold text-zinc-400">{label}</p><p className="mt-1 text-sm font-bold">{value}</p></div></div>; }

function UploadPage() { const [files, setFiles] = useState<{ name: string; size: string; status: string; progress: number }[]>([{ name: "IMG_4821.CR3", size: "24.8 MB", status: "Completado", progress: 100 }, { name: "IMG_4822.CR3", size: "25.1 MB", status: "Procesando", progress: 68 }, { name: "IMG_4823.CR3", size: "23.6 MB", status: "En cola", progress: 0 }]); const simulate = () => { setFiles(current => [...current, { name: `IMG_${4824 + current.length}.CR3`, size: "24.3 MB", status: "Procesando", progress: 62 }]); }; return <PortalShell kind="photographer"><PortalHeading title="Subir fotografías" copy="Media Maratón de Viña · Los archivos se procesarán automáticamente." /><div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]"><section><button onClick={simulate} className="grid min-h-64 w-full place-items-center rounded-3xl border-2 border-dashed border-zinc-300 bg-white p-8 text-center transition hover:border-orange-500 hover:bg-orange-50"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-200"><UploadCloud className="h-6 w-6" /></span><p className="mt-5 text-lg font-black">Arrastra tus fotos aquí</p><p className="mt-2 text-sm text-zinc-500">o haz clic para seleccionar archivos · RAW, JPG, PNG</p><span className="mt-5 inline-flex rounded-full bg-zinc-950 px-4 py-2 text-xs font-black text-white">Elegir fotografías</span></div></button><div className="mt-6 rounded-2xl border border-zinc-200 bg-white"><div className="flex items-center justify-between border-b border-zinc-100 p-5"><div><p className="font-black">Cola de carga</p><p className="mt-1 text-xs text-zinc-500">{files.length} archivos en esta sesión</p></div><button onClick={simulate} className="text-xs font-black text-orange-600">+ Simular archivo</button></div><div className="divide-y divide-zinc-100">{files.map((file, index) => <div key={`${file.name}-${index}`} className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-zinc-100"><FileImage className="h-4 w-4 text-zinc-500" /></span><div className="min-w-0 flex-1"><div className="flex justify-between gap-4"><p className="truncate text-sm font-bold">{file.name}</p><span className="text-xs text-zinc-400">{file.size}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className={cn("h-full rounded-full", file.status === "Completado" ? "bg-emerald-500" : "bg-orange-500")} style={{ width: `${file.progress}%` }} /></div></div><StatusPill status={file.status} /></div>)}</div></div></section><aside className="space-y-5"><div className="rounded-2xl bg-zinc-950 p-6 text-white"><p className="text-xs font-black uppercase tracking-[.16em] text-lime-300">RESUMEN DE SESIÓN</p><p className="mt-5 text-4xl font-black">{files.length} <span className="text-base text-zinc-400">archivos</span></p><div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-5"><div><p className="font-black">48.7 MB</p><p className="mt-1 text-[11px] text-zinc-500">tamaño total</p></div><div><p className="font-black">1 listo</p><p className="mt-1 text-[11px] text-zinc-500">para procesar</p></div></div></div><div className="rounded-2xl border border-zinc-200 bg-white p-6"><p className="font-black">Cómo funciona</p><div className="mt-5 grid gap-4">{[["1", "Selecciona las fotos", "Agrega tus archivos desde tu equipo."], ["2", "Revisamos la carga", "Mostramos el avance de cada foto."], ["3", "Comienza el procesamiento", "El equipo Nómada prepara la galería."]].map(([number, title, copy]) => <div key={number} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-200 text-xs font-black">{number}</span><p className="text-xs leading-5 text-zinc-500"><b className="block text-sm text-zinc-900">{title}</b>{copy}</p></div>)}</div></div></aside></div></PortalShell>; }

function PhotographerProfile() { return <PortalShell kind="photographer"><PortalHeading title="Mi perfil" copy="Tu información visible para el equipo Nómada." /><div className="max-w-3xl overflow-hidden rounded-3xl border border-zinc-200 bg-white"><div className="h-28 bg-gradient-to-r from-orange-400 to-rose-500" /><div className="px-6 pb-7"><span className="-mt-10 grid h-20 w-20 place-items-center rounded-3xl border-4 border-white bg-lime-300 text-xl font-black">CR</span><div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row"><div><h2 className="text-2xl font-black">Camila Rojas</h2><p className="mt-1 text-sm text-zinc-500">Fotógrafa deportiva · Santiago, Chile</p></div><StatusPill status="Activa" /></div><div className="mt-8 grid gap-5 border-t border-zinc-100 pt-6 sm:grid-cols-2"><ProfileInput label="Nombre completo" value="Camila Rojas" /><ProfileInput label="Email" value="camila@nomadarace.cl" /><ProfileInput label="Teléfono" value="+56 9 6834 2901" /><ProfileInput label="Especialidad" value="Running y retrato deportivo" /></div><Button className="mt-7">Guardar cambios <Check className="ml-2 h-4 w-4" /></Button></div></div></PortalShell>; }
function ProfileInput({ label, value }: { label: string; value: string }) { return <label className="text-xs font-bold text-zinc-500">{label}<input defaultValue={value} className="mt-2 h-11 w-full rounded-xl border border-zinc-200 px-3 text-sm font-bold text-zinc-950 outline-none focus:border-orange-500" /></label>; }

function AdminDashboard() { return <PortalShell kind="admin"><PortalHeading eyebrow="RESUMEN GENERAL" title="La operación está en movimiento." copy="Revisa el desempeño de Nómada Race en tiempo real simulado." action={<Link href="/admin/eventos"><Button><Plus className="mr-2 h-4 w-4" />Nuevo evento</Button></Link>} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><MetricCard icon={TrendingUp} label="Ventas del mes" value="$4.842.600" detail="+18,4% vs. agosto" tone="lime" /><MetricCard icon={ShoppingBag} label="Pedidos" value="326" detail="+11,2% vs. agosto" tone="sky" /><MetricCard icon={CalendarDays} label="Eventos activos" value="5" detail="2 con fotos disponibles" tone="orange" /><MetricCard icon={Camera} label="Fotógrafos activos" value="10" detail="2 nuevos este mes" tone="violet" /><MetricCard icon={Images} label="Fotografías" value="92.460" detail="+14.830 este mes" tone="lime" /><MetricCard icon={CircleDollarSign} label="Ticket promedio" value="$14.855" detail="+6,8% vs. agosto" tone="orange" /></div><div className="mt-7 grid gap-6 xl:grid-cols-[1.15fr_.85fr]"><section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"><div className="flex items-start justify-between"><div><p className="font-black">Ventas de los últimos 7 días</p><p className="mt-1 text-sm text-zinc-500">Ingresos consolidados por fecha</p></div><span className="rounded-lg bg-lime-100 px-2 py-1 text-xs font-black text-emerald-700">+18,4%</span></div><div className="mt-8 flex h-48 items-end justify-between gap-2">{[46, 58, 35, 76, 62, 91, 84].map((height, index) => <div key={index} className="flex h-full flex-1 flex-col justify-end gap-2"><div className={cn("rounded-t-lg transition hover:bg-orange-500", index === 5 ? "bg-orange-500" : "bg-zinc-200")} style={{ height: `${height}%` }} /><span className="text-center text-[10px] font-bold text-zinc-400">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][index]}</span></div>)}</div></section><section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"><div className="flex justify-between"><div><p className="font-black">Eventos con más actividad</p><p className="mt-1 text-sm text-zinc-500">Por ventas acumuladas</p></div><MoreHorizontal className="h-5 w-5 text-zinc-400" /></div><div className="mt-5 divide-y divide-zinc-100">{events.slice(0, 4).map((event, index) => <div key={event.id} className="flex items-center gap-3 py-3 first:pt-0"><span className="grid h-8 w-8 place-items-center rounded-lg bg-zinc-100 text-xs font-black">{index + 1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{event.name}</p><p className="text-[11px] text-zinc-500">{["$1.840.290", "$1.253.880", "$829.340", "$631.990"][index]}</p></div><span className="text-xs font-black text-emerald-600">+{28 - index * 5}%</span></div>)}</div></section></div><section className="mt-7 rounded-2xl border border-zinc-200 bg-white"><div className="flex items-center justify-between p-5 sm:p-6"><div><p className="font-black">Últimos pedidos</p><p className="mt-1 text-sm text-zinc-500">Actualización simulada hace 2 minutos</p></div><Link href="/admin/pedidos" className="text-xs font-black text-orange-600">Ver pedidos</Link></div><OrdersTable limit={5} /></section></PortalShell>; }

function OrdersTable({ limit }: { limit?: number }) { return <div className="overflow-auto"><div className="min-w-[700px]"><div className="grid grid-cols-[.8fr_1fr_1.4fr_1fr_.8fr_.7fr] gap-4 border-y border-zinc-100 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-400"><span>Pedido</span><span>Cliente</span><span>Evento</span><span>Producto</span><span>Total</span><span>Estado</span></div>{orders.slice(0, limit).map(order => <div key={order[0]} className="grid grid-cols-[.8fr_1fr_1.4fr_1fr_.8fr_.7fr] gap-4 border-b border-zinc-100 px-5 py-4 text-sm last:border-0"><span className="font-black">{order[0]}</span><span className="font-bold">{order[1]}</span><span className="text-zinc-500">{order[2]}</span><span className="text-zinc-500">{order[3]}</span><span className="font-black">{order[4]}</span><StatusPill status={order[5]} /></div>)}</div></div>; }

function AdminEvents({ detail }: { detail?: string }) { const event = events.find(item => item.id === detail) ?? events[0]; if (detail) return <PortalShell kind="admin"><Link href="/admin/eventos" className="text-sm font-bold text-zinc-500">← Eventos</Link><PortalHeading title={`Editar: ${event.name}`} copy="Cambios simulados. No se guardará información real." action={<Button>Guardar cambios <Check className="ml-2 h-4 w-4" /></Button>} /><div className="grid max-w-5xl gap-6 lg:grid-cols-[1.1fr_.9fr]"><section className="rounded-2xl border border-zinc-200 bg-white p-6"><p className="font-black">Información del evento</p><div className="mt-6 grid gap-5 sm:grid-cols-2"><ProfileInput label="Nombre del evento" value={event.name} /><ProfileInput label="Estado" value={event.status} /><ProfileInput label="Fecha" value={event.date} /><ProfileInput label="Ciudad" value={event.city} /><ProfileInput label="Ubicación" value={event.place} /><ProfileInput label="Fotógrafos asignados" value={`${event.assigned} fotógrafos`} /></div><label className="mt-5 block text-xs font-bold text-zinc-500">Descripción<textarea defaultValue={event.description} className="mt-2 min-h-28 w-full rounded-xl border border-zinc-200 p-3 text-sm text-zinc-950 outline-none focus:border-orange-500" /></label></section><aside className="space-y-5"><div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><img src={event.cover} alt="Portada del evento" className="h-32 w-full object-cover" /><div className="p-5"><p className="font-black">Portada del evento</p><p className="mt-1 text-xs text-zinc-500">Imagen demostrativa asociada al evento.</p><Button variant="outline" className="mt-4 w-full">Cambiar portada</Button></div></div><div className="rounded-2xl bg-[#eef6d4] p-5"><p className="text-xs font-black uppercase tracking-wider text-zinc-600">PRECIOS</p><p className="mt-3 text-xl font-black">Packs habilitados</p><p className="mt-2 text-sm text-zinc-600">Individual $3.490 · Pack 6 $11.990 · Pack 12 $18.990</p></div></aside></div></PortalShell>;
 return <PortalShell kind="admin"><PortalHeading title="Eventos" copy="Administra los eventos publicados y próximos a publicar." action={<Link href="/admin/eventos/EV-2027-001"><Button><Plus className="mr-2 h-4 w-4" />Nuevo evento</Button></Link>} /><div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><div className="hidden grid-cols-[1.5fr_1fr_1fr_.8fr_.7fr_32px] gap-4 border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-400 md:grid"><span>Evento</span><span>Fecha</span><span>Ubicación</span><span>Estado</span><span>Fotos</span><span /></div>{events.map(event => <Link key={event.id} href={`/admin/eventos/${event.id}`} className="grid gap-3 border-b border-zinc-100 px-5 py-4 last:border-0 md:grid-cols-[1.5fr_1fr_1fr_.8fr_.7fr_32px] md:items-center md:gap-4"><div className="flex items-center gap-3"><img src={event.cover} alt="" className="h-10 w-10 rounded-lg object-cover" /><div><p className="text-sm font-black">{event.name}</p><p className="mt-1 text-[11px] text-zinc-500">{event.id}</p></div></div><span className="text-sm text-zinc-600">{event.shortDate} 2026</span><span className="text-sm text-zinc-600">{event.city}</span><StatusPill status={event.status} /><span className="text-sm font-bold">{event.photos.toLocaleString("es-CL") || "—"}</span><ChevronRight className="hidden h-4 w-4 text-zinc-400 md:block" /></Link>)}</div></PortalShell>; }

function AdminPhotographers() { return <PortalShell kind="admin"><PortalHeading title="Fotógrafos" copy="Gestiona la red de profesionales y sus coberturas." action={<Button><Plus className="mr-2 h-4 w-4" />Agregar fotógrafo</Button>} /><div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><div className="hidden grid-cols-[1.4fr_1.3fr_.7fr_.7fr_.8fr_32px] gap-4 border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-400 md:grid"><span>Fotógrafo</span><span>Email</span><span>Estado</span><span>Eventos</span><span>Fotos cargadas</span><span /></div>{photographers.map(person => <div key={person.email} className="grid gap-3 border-b border-zinc-100 px-5 py-4 last:border-0 md:grid-cols-[1.4fr_1.3fr_.7fr_.7fr_.8fr_32px] md:items-center md:gap-4"><div className="flex items-center gap-3"><span className={cn("grid h-9 w-9 place-items-center rounded-xl text-[10px] font-black text-zinc-950", person.color)}>{person.initials}</span><span className="text-sm font-black">{person.name}</span></div><span className="text-sm text-zinc-500">{person.email}</span><StatusPill status={person.status} /><span className="text-sm font-bold">{person.events}</span><span className="text-sm font-bold">{person.photos.toLocaleString("es-CL")}</span><MoreHorizontal className="hidden h-4 w-4 text-zinc-400 md:block" /></div>)}</div></PortalShell>; }

function AdminPhotos() { const [grid, setGrid] = useState(true); return <PortalShell kind="admin"><PortalHeading title="Fotografías" copy="Biblioteca visual de todos los eventos y estados de procesamiento." action={<div className="flex gap-2"><button onClick={() => setGrid(!grid)} className="grid h-11 w-11 place-items-center rounded-xl border border-zinc-200 bg-white"><PanelLeftClose className="h-4 w-4" /></button><Button><Download className="mr-2 h-4 w-4" />Exportar</Button></div>} /><div className="mb-6 flex flex-wrap gap-2">{["Todas", "Procesadas", "En revisión", "Con error"].map((name, index) => <button key={name} className={cn("rounded-full px-4 py-2 text-sm font-bold", index === 0 ? "bg-zinc-950 text-white" : "bg-white text-zinc-600")}>{name}</button>)}</div>{grid ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{photoCards.slice(0, 20).map(photo => <div key={photo.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-200"><img src={photo.src} alt="Foto de biblioteca" className="h-full w-full object-cover transition group-hover:scale-105" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-3 text-[10px] font-bold text-white"><p>{photo.id}</p><p className="mt-0.5 text-zinc-300">{photo.photographer}</p></div></div>)}</div> : <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">Vista de lista simulada.</div>}</PortalShell>; }

function AdminProducts() { return <PortalShell kind="admin"><PortalHeading title="Productos y precios" copy="Configura los productos disponibles en cada evento." action={<Button><Plus className="mr-2 h-4 w-4" />Nuevo producto</Button>} /><div className="grid gap-5 md:grid-cols-3"><ProductCard icon={FileImage} title="Foto individual" price="$3.490" description="Una fotografía en alta resolución." status="Activo" /><ProductCard icon={Images} title="Pack 6 fotos" price="$11.990" description="Seis recuerdos para volver a vivir la carrera." status="Activo" accent /><ProductCard icon={Sparkles} title="Preventa" price="$9.990" description="Pack especial antes de la carrera." status="Activo" /></div><section className="mt-8 rounded-2xl border border-zinc-200 bg-white"><div className="border-b border-zinc-100 p-5"><p className="font-black">Reglas de disponibilidad</p><p className="mt-1 text-sm text-zinc-500">Configuración demostrativa de productos.</p></div><div className="divide-y divide-zinc-100">{[["Preventa", "Disponible hasta 24 hrs antes del evento", "Activa"], ["Fotos individuales", "Disponible cuando la galería esté publicada", "Activa"], ["Pack 12 fotos", "Aplicar 10% de descuento", "Activa"]].map(row => <div key={row[0]} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><p className="text-sm font-black">{row[0]}</p><p className="mt-1 text-xs text-zinc-500">{row[1]}</p></div><StatusPill status={row[2]} /></div>)}</div></section></PortalShell>; }
function ProductCard({ icon: Icon, title, price, description, status, accent }: { icon: LucideIcon; title: string; price: string; description: string; status: string; accent?: boolean }) { return <div className={cn("rounded-3xl border p-6", accent ? "border-lime-300 bg-lime-100" : "border-zinc-200 bg-white")}><div className="flex justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-zinc-950 text-lime-300"><Icon className="h-5 w-5" /></span><StatusPill status={status} /></div><p className="mt-8 text-xl font-black">{title}</p><p className="mt-2 text-3xl font-black tracking-[-.06em]">{price}</p><p className="mt-4 text-sm leading-6 text-zinc-500">{description}</p><button className="mt-7 text-sm font-black text-orange-600">Editar producto →</button></div>; }

function AdminSales({ ordersPage = false }: { ordersPage?: boolean }) { return <PortalShell kind="admin"><PortalHeading title={ordersPage ? "Pedidos" : "Ventas"} copy={ordersPage ? "Revisa el estado de cada compra realizada." : "Resultados comerciales de todos los eventos."} action={<Button variant="outline"><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>} />{!ordersPage && <div className="mb-7 grid gap-4 sm:grid-cols-3"><MetricCard icon={TrendingUp} label="Ventas totales" value="$18.429.840" detail="Periodo seleccionado" /><MetricCard icon={Ticket} label="Transacciones" value="1.284" detail="+14% mensual" tone="sky" /><MetricCard icon={Wallet} label="Comisión promedio" value="18,6%" detail="Rendimiento saludable" tone="orange" /></div>}<section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><div className="flex items-center justify-between border-b border-zinc-100 p-5"><div><p className="font-black">{ordersPage ? "Todos los pedidos" : "Detalle de ventas"}</p><p className="mt-1 text-sm text-zinc-500">{orders.length} registros demostrativos</p></div><button className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-black"><SlidersHorizontal className="h-3.5 w-3.5" />Filtrar</button></div><OrdersTable /></section></PortalShell>; }

function AdminClients() { return <PortalShell kind="admin"><PortalHeading title="Clientes" copy="Personas que han guardado sus recuerdos con Nómada Race." /><div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"><div className="hidden grid-cols-[1.3fr_1.3fr_.7fr_.8fr_32px] gap-4 border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-400 md:grid"><span>Cliente</span><span>Email</span><span>Pedidos</span><span>Total gastado</span><span /></div>{clients.map(client => <div key={client.email} className="grid gap-3 border-b border-zinc-100 px-5 py-4 last:border-0 md:grid-cols-[1.3fr_1.3fr_.7fr_.8fr_32px] md:items-center md:gap-4"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-zinc-100 text-xs font-black">{client.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</span><span className="text-sm font-black">{client.name}</span></div><span className="text-sm text-zinc-500">{client.email}</span><span className="text-sm font-bold">{client.orders}</span><span className="text-sm font-black">{client.total}</span><ChevronRight className="hidden h-4 w-4 text-zinc-400 md:block" /></div>)}</div></PortalShell>; }

function AdminSettings() { return <PortalShell kind="admin"><PortalHeading title="Configuración" copy="Personaliza los parámetros generales de la operación." /><div className="max-w-3xl space-y-5"><SettingsSection title="Empresa" copy="Información visible en comunicaciones y comprobantes." fields={[["Nombre comercial", "Nómada Race"], ["Email de contacto", CONTACT_EMAIL]]} /><SettingsSection title="Notificaciones" copy="Preferencias de alertas internas." fields={[["Ventas nuevas", "Recibir resumen diario"], ["Procesamiento completado", "Notificar al fotógrafo"]]} toggles /><SettingsSection title="Integraciones" copy="Conexiones que se activarán en una próxima etapa." fields={[["Pagos", "Próximamente"], ["Almacenamiento", "Próximamente"]]} /></div></PortalShell>; }
function SettingsSection({ title, copy, fields, toggles }: { title: string; copy: string; fields: string[][]; toggles?: boolean }) { return <section className="rounded-2xl border border-zinc-200 bg-white p-6"><p className="font-black">{title}</p><p className="mt-1 text-sm text-zinc-500">{copy}</p><div className="mt-6 divide-y divide-zinc-100">{fields.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"><div><p className="text-sm font-bold">{label}</p><p className="mt-1 text-xs text-zinc-500">{value}</p></div>{toggles ? <button className="h-6 w-11 rounded-full bg-lime-300 p-1"><span className="block ml-auto h-4 w-4 rounded-full bg-white" /></button> : <button className="text-xs font-black text-orange-600">Configurar</button>}</div>)}</div></section>; }

type Guide = {
  slug: string;
  category: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  readTime: string;
  sections: { title: string; copy: string; tipTitle?: string; tip?: string }[];
  sources: readonly [string, string][];
};

const guides: Guide[] = [
  {
    slug: "primeros-10k", category: "Guía para principiantes", title: "Tips previos a tu primer 10K", readTime: "8 min de lectura",
    description: "Un plan simple para llegar con calma a la línea de partida: ritmo, descanso, hidratación y lo que realmente necesitas para disfrutar la experiencia.",
    image: "https://images.unsplash.com/photo-1567856539622-15401a9e8317?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor preparando su primer 10K al amanecer",
    sections: [
      { title: "Construye confianza, no kilómetros de golpe", copy: "Alternar caminata y trote es una estrategia inteligente si estás empezando. Prioriza sesiones separadas por descanso y aumenta la carga gradualmente; el cuerpo necesita tiempo para adaptarse al impacto de correr.", tipTitle: "La señal de un buen ritmo", tip: "Durante la mayor parte del trote deberías poder decir una frase corta. Si no puedes hablar, baja el ritmo o intercala caminata." },
      { title: "La semana previa: menos es más", copy: "No intentes recuperar entrenamientos a última hora. Prioriza sueño, comidas conocidas y trotes suaves. Llegar descansado vale más que sumar una sesión intensa sin tiempo para asimilarla." },
      { title: "Prepara lo esencial la noche anterior", copy: "Deja lista tu ropa, zapatillas que ya usaste, dorsal si corresponde y agua. No estrenes zapatillas, calcetines ni alimentos el día de la carrera: lo conocido reduce sorpresas." },
      { title: "Parte más lento de lo que crees", copy: "Los primeros kilómetros deberían sentirse controlados. Guarda energía para la segunda mitad, hidrátate según lo necesites y detente si aparece dolor agudo, mareo o un malestar que empeora." },
    ],
    sources: [["NHS: Couch to 5K running plan", "https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/"], ["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"]],
  },
  {
    slug: "como-correr-mas-rapido", category: "Entrenamiento", title: "Cómo correr más rápido sin quemarte en el intento", readTime: "7 min de lectura",
    description: "Una guía práctica para sumar cambios de ritmo, recuperar mejor y construir velocidad de forma gradual en tus carreras.",
    image: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor entrenando velocidad en una pista al atardecer",
    sections: [
      { title: "Primero crea una base que puedas repetir", copy: "La velocidad se sostiene sobre semanas consistentes, no sobre un entrenamiento heroico. Mantén la mayoría de tus salidas a un esfuerzo cómodo y reserva los estímulos intensos para cuando ya recuperas bien entre sesiones.", tipTitle: "Habla antes de acelerar", tip: "Si tu trote fácil ya te deja sin aire, todavía no es el momento de añadir series. Baja el ritmo y prioriza regularidad." },
      { title: "Usa cambios de ritmo cortos", copy: "Una opción accesible es incluir tramos breves algo más rápidos dentro de una salida fácil, con recuperación caminando o trotando suave. El objetivo es terminar con buena técnica, no vaciarte en la primera repetición." },
      { title: "Calienta y vuelve a la calma", copy: "Antes de acelerar, camina o trota suave varios minutos y mueve articulaciones de manera dinámica. Al terminar, baja el ritmo de forma gradual. Preparar y cerrar la sesión ayuda a que el cambio de intensidad sea más tolerable." },
      { title: "Mide progreso con paciencia", copy: "Compara sensaciones y constancia, no solo el reloj. Si aparece dolor persistente, fatiga inusual o deterioro de la técnica, reduce la carga y considera la evaluación de un profesional." },
    ],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "ejercicios-fuerza-corredores", category: "Fuerza para running", title: "Ejercicios de fuerza que complementan tu carrera", readTime: "7 min de lectura",
    description: "Sentadillas, bisagra de cadera, pantorrillas y estabilidad: una rutina simple para complementar tus kilómetros con fuerza útil.",
    image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=2000&q=90", imageAlt: "Persona realizando un ejercicio de fuerza en un gimnasio luminoso",
    sections: [
      { title: "La fuerza es un complemento, no un castigo", copy: "Entrenar fuerza ayuda a desarrollar capacidad muscular y a tolerar mejor el volumen de actividad. Para corredores recreativos, una rutina simple y repetible suele aportar más que perseguir ejercicios complejos.", tipTitle: "Empieza con poco", tip: "Dos sesiones semanales bien espaciadas son un buen punto de partida. Deja repeticiones en reserva y aprende el movimiento antes de aumentar la carga." },
      { title: "Trabaja los patrones que usas al correr", copy: "Incluye una sentadilla o zancada, una bisagra de cadera como peso muerto ligero, elevaciones de pantorrilla y un ejercicio de empuje o tracción. Añade estabilidad con planchas o trabajo unilateral si lo toleras bien." },
      { title: "Cuida la técnica y la recuperación", copy: "La carga adecuada te permite controlar el movimiento y terminar sin dolor articular. Evita estrenar una sesión pesada antes de una carrera o del día de series; ubícala lejos de los entrenamientos exigentes al comenzar." },
      { title: "Busca ayuda si la necesitas", copy: "Dolor agudo, una lesión reciente o una condición médica cambian el plan. Un kinesiólogo, médico o profesional de ejercicio puede adaptar la selección de ejercicios a tu caso." },
    ],
    sources: [["ACSM: Resistance Training and Injury Prevention", "https://www.acsm.org/docs/default-source/files-for-resource-library/smb-resistance-training-and-injury-prevention.pdf"], ["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/"]],
  },
  {
    slug: "alimentacion-para-corredores", category: "Nutrición deportiva", title: "Alimentación para corredores: cómo acompañar tus entrenamientos", readTime: "8 min de lectura",
    description: "Ideas simples para planificar comida, hidratación y recuperación alrededor de tus entrenamientos sin seguir fórmulas rígidas.",
    image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=2000&q=90", imageAlt: "Comida equilibrada con vegetales, cereales y proteínas para apoyar el entrenamiento",
    sections: [
      { title: "No copies la dieta de otro corredor", copy: "La cantidad y el momento de comer dependen de la duración, la intensidad, el clima, horarios y tolerancia individual. Empieza observando qué comidas conocidas te sientan bien antes y después de entrenar.", tipTitle: "Prueba durante el entrenamiento", tip: "Nunca estrenes geles, bebidas o una comida distinta el día de una carrera. Ensáyalos primero en una salida fácil." },
      { title: "Antes de correr, prioriza lo tolerable", copy: "La Academy of Nutrition and Dietetics sugiere que muchas personas se sienten mejor al comer con antelación, ajustando el tiempo según tolerancia. Una combinación simple de carbohidrato y algo de proteína puede ser práctica, sin necesidad de complicarla." },
      { title: "Después, vuelve a comer e hidratarte", copy: "Tras una sesión, retoma una comida o colación que combine alimentos habituales y líquidos. La recuperación no depende de un producto específico: importa la alimentación diaria, el descanso y reponer lo que gastaste de una forma que te resulte sostenible." },
      { title: "Hidratación: escucha el contexto", copy: "El calor, la duración y cuánto sudas cambian lo que necesitas. Bebe de acuerdo con sed y condiciones; en entrenamientos largos o con mucho calor puede ser útil recibir asesoría individual, especialmente si tienes una condición médica." },
    ],
    sources: [["Academy of Nutrition and Dietetics: Timing Your Pre- and Post-Workout Nutrition", "https://www.eatright.org/fitness/physical-activity/exercise-nutrition/timing-your-pre-and-post-workout-nutrition"], ["Academy of Nutrition and Dietetics: How Much Water Do You Need?", "https://www.eatright.org/health/essential-nutrients/water/how-much-water-do-you-need"]],
  },
  {
    slug: "plan-para-correr-5k", category: "Entrenamiento", title: "Plan simple para correr tus primeros 5K", readTime: "7 min de lectura",
    description: "Cómo alternar trote, caminata y descanso para construir una base sostenible hacia tus primeros 5 kilómetros.",
    image: "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor avanzando por un parque durante un entrenamiento suave",
    sections: [{ title: "Empieza donde estás", copy: "Combinar caminata rápida y trote reduce la presión de correr continuo desde el primer día. Deja días de recuperación entre sesiones y aumenta solo cuando el esfuerzo anterior se sienta manejable.", tipTitle: "Una semana que sí puedes repetir", tip: "Tres salidas no consecutivas son suficientes para empezar. La regularidad vale más que una sesión larga aislada." }, { title: "Mantén el esfuerzo conversable", copy: "Una salida fácil debería dejarte decir una frase corta. Esa intensidad ayuda a practicar el gesto de correr sin convertir cada día en una prueba." }, { title: "Celebra el proceso", copy: "No necesitas un tiempo objetivo para que el primer 5K sea valioso. Dormir, comer de forma habitual y llegar sin dolor son buenos indicadores de avance." }],
    sources: [["NHS: Couch to 5K running plan", "https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/"], ["American Heart Association: 5K training plan", "https://www2.heart.org/site/DocServer/LHH-5K.pdf?docID=6363"]],
  },
  {
    slug: "recuperacion-despues-de-correr", category: "Recuperación", title: "Cómo recuperarte después de correr y volver con energía", readTime: "6 min de lectura",
    description: "Descanso, vuelta a la calma, sueño y señales que conviene escuchar después de tus entrenamientos de running.",
    image: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=2000&q=90", imageAlt: "Persona estirando suavemente después de entrenar al aire libre",
    sections: [{ title: "No frenes de golpe", copy: "Después de una sesión, baja gradualmente el ritmo caminando o trotando suave. Darle tiempo al pulso y a la respiración para volver a la calma hace el cierre de la salida más amable.", tipTitle: "Cinco minutos cuentan", tip: "Una vuelta a la calma breve es más útil que omitirla por completo cuando terminas apurado." }, { title: "Recuperar no es quedarse inmóvil", copy: "El descanso puede incluir caminatas suaves y movilidad cómoda. La idea es respetar la fatiga sin asumir que cada molestia se arregla con más intensidad." }, { title: "Distingue cansancio de dolor", copy: "Rigidez leve puede ser normal tras una carga nueva, pero dolor agudo, inflamación o síntomas que empeoran requieren detenerse y pedir orientación profesional." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["NHS: lesiones frecuentes al correr", "https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/"]],
  },
  {
    slug: "hidratacion-para-corredores", category: "Nutrición deportiva", title: "Hidratación para corredores: qué considerar antes, durante y después", readTime: "6 min de lectura",
    description: "Consejos prácticos para planificar líquidos según duración, calor y tolerancia personal durante tus entrenamientos.",
    image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=2000&q=90", imageAlt: "Botella de agua junto a zapatillas de running después de entrenar",
    sections: [{ title: "El contexto cambia lo que necesitas", copy: "No todos los entrenamientos requieren la misma estrategia. Duración, temperatura, humedad, intensidad y cuánto sudas modifican la necesidad de líquidos.", tipTitle: "No esperes una fórmula universal", tip: "Usa tus entrenamientos para observar sed, comodidad y recuperación. Las estrategias de otras personas no necesariamente se adaptan a ti." }, { title: "Llega preparado", copy: "Tener agua disponible antes y después de correr facilita recuperar líquidos de forma regular. Para sesiones muy largas o con calor, la planificación individual cobra más importancia." }, { title: "Atiende las señales", copy: "Mareo, náuseas, confusión o malestar importante no son señales para ignorar. Detente y busca ayuda si te sientes mal, especialmente con altas temperaturas." }],
    sources: [["Academy of Nutrition and Dietetics: How Much Water Do You Need?", "https://www.eatright.org/health/essential-nutrients/water/how-much-water-do-you-need"], ["Academy of Nutrition and Dietetics: Vitamin Needs of Athletes", "https://www.eatright.org/fitness/sports-and-athletic-performance/advanced/vitamin-needs-of-athletes"]],
  },
  {
    slug: "tecnica-de-carrera-cadencia", category: "Entrenamiento", title: "Técnica de carrera y cadencia: corre con más control", readTime: "7 min de lectura",
    description: "Claves simples de postura, zancada y cadencia para observar tu forma de correr sin perseguir una técnica perfecta.",
    image: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora practicando técnica de carrera en una pista deportiva",
    sections: [{ title: "No existe una técnica idéntica para todos", copy: "Cada persona tiene historia, movilidad y ritmo distintos. En vez de copiar una postura rígida, busca una sensación de control: mirada al frente, hombros relajados y pasos que no se sientan forzados.", tipTitle: "Cambia una cosa a la vez", tip: "Si pruebas un ajuste de cadencia o postura, úsalo primero en un tramo corto y fácil. Dale semanas, no minutos, para evaluar cómo te resulta." }, { title: "Piensa en pasos, no en saltos", copy: "Los corredores suelen beneficiarse de evitar sobreextender la pierna al aterrizar. Una cadencia que sube gradualmente puede reducir una zancada excesiva, pero no es una receta universal." }, { title: "La fuerza también influye", copy: "Trabajo gradual de pantorrillas, cadera y tronco puede darte más capacidad para sostener una técnica cómoda cuando aparece la fatiga." }],
    sources: [["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"], ["ACSM: Resistance Training and Injury Prevention", "https://www.acsm.org/docs/default-source/files-for-resource-library/smb-resistance-training-and-injury-prevention.pdf"]],
  },
  {
    slug: "semana-antes-de-una-carrera", category: "Preparación de carrera", title: "La semana antes de una carrera: qué hacer y qué evitar", readTime: "6 min de lectura",
    description: "Una guía de preparación para llegar a la línea de partida con calma, logística resuelta y energía para disfrutar la carrera.",
    image: "https://images.unsplash.com/photo-1486218119243-13883505764c?auto=format&fit=crop&w=2000&q=90", imageAlt: "Zapatillas de running preparadas antes de una carrera",
    sections: [{ title: "No compenses a última hora", copy: "La semana final no es el lugar para estrenar una sesión exigente o recuperar entrenamientos perdidos. Reduce el volumen si hace falta y conserva movimientos que ya conoces.", tipTitle: "Tu lista la noche anterior", tip: "Deja ropa, zapatillas usadas, identificación, dorsal y plan de llegada preparados. Menos decisiones el día de carrera significa menos estrés." }, { title: "Practica la logística", copy: "Revisa hora de partida, traslado, baño, punto de encuentro y clima. Llegar con margen te permite empezar más tranquilo y calentar sin apuro." }, { title: "Come y duerme de forma familiar", copy: "Evita cambios radicales en comidas o suplementos. Una rutina conocida y suficiente descanso suelen aportar más que buscar una solución milagrosa." }],
    sources: [["American Heart Association: 5K training plan", "https://www2.heart.org/site/DocServer/LHH-5K.pdf?docID=6363"], ["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"]],
  },
  {
    slug: "media-maraton-primeriza", category: "Entrenamiento", title: "Tu primera media maratón: cómo preparar los 21K", readTime: "8 min de lectura",
    description: "Cómo abordar el paso de distancias cortas a una media maratón con progresión, recuperación y expectativas realistas.",
    image: "https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=2000&q=90", imageAlt: "Grupo de corredores participando en una media maratón urbana",
    sections: [{ title: "Construye tiempo en movimiento", copy: "Para una primera media maratón, importa más la consistencia que perseguir ritmos altos. Aumenta duración de forma gradual, conserva días fáciles y adapta el plan si la fatiga se acumula.", tipTitle: "La tirada larga no debe ser una carrera", tip: "Mantén un esfuerzo controlado en las salidas más largas. El objetivo es aprender a sostener tiempo, no demostrar velocidad cada semana." }, { title: "Ensaya alimentación e hidratación", copy: "Usa entrenamientos largos para probar lo que comerás y beberás. Llegar a la carrera con una rutina ensayada reduce incertidumbre digestiva y logística." }, { title: "Dale lugar a la recuperación", copy: "Con más distancia también sube la importancia del sueño, días suaves y fuerza complementaria. Si algo duele de manera persistente, frena el aumento de carga." }],
    sources: [["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/"], ["NHS: lesiones frecuentes al correr", "https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/"]],
  },
  {
    slug: "correr-con-calor", category: "Recuperación", title: "Correr con calor: ajusta el ritmo y cuida tu cuerpo", readTime: "6 min de lectura",
    description: "Cómo adaptar horarios, ritmo, ropa e hidratación cuando entrenas o compites con temperaturas altas.",
    image: "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor entrenando bajo el sol en una mañana calurosa",
    sections: [{ title: "El ritmo del invierno no siempre sirve", copy: "El calor aumenta la exigencia. Reduce expectativas de velocidad, busca horarios más frescos y prioriza rutas con sombra cuando sea posible.", tipTitle: "El plan se adapta al clima", tip: "Acortar o cambiar una sesión no es fallar: es una decisión responsable cuando las condiciones cambian." }, { title: "Usa ropa y agua a tu favor", copy: "Elige prendas ligeras que conozcas y lleva líquidos según la duración y el acceso que tendrás en la ruta. La práctica previa ayuda a decidir qué te resulta cómodo." }, { title: "Reconoce cuándo parar", copy: "Mareo, escalofríos, confusión, dolor de cabeza fuerte o malestar progresivo requieren detenerse, buscar sombra y pedir ayuda. No intentes completar el entrenamiento a cualquier costo." }],
    sources: [["Academy of Nutrition and Dietetics: How Much Water Do You Need?", "https://www.eatright.org/health/essential-nutrients/water/how-much-water-do-you-need"], ["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/"]],
  },
  {
    slug: "trail-running-principiantes", category: "Entrenamiento", title: "Trail running para principiantes: cómo empezar en cerro", readTime: "7 min de lectura",
    description: "Una introducción al trail running con claves de seguridad, ritmo, equipo probado y respeto por la ruta.",
    image: "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora avanzando por un sendero de montaña durante una carrera trail",
    sections: [{ title: "El cerro cambia el ritmo", copy: "En senderos importan el desnivel, el terreno y la orientación; no compares el ritmo del reloj con el de una ruta plana. Caminar en subidas puede ser una estrategia completamente válida.", tipTitle: "Parte con rutas conocidas", tip: "Elige un sendero corto, revisa clima y señal, y cuéntale a alguien tu plan antes de salir." }, { title: "Prueba tu equipo antes", copy: "Zapatillas, calcetines, hidratación y mochila deben conocerse en salidas cortas. Lleva lo necesario para las condiciones, pero no uses una carrera como primera prueba." }, { title: "Cuida la ruta y a otros", copy: "Respeta señalética, condiciones del parque y el paso de otras personas. Si el clima cambia o pierdes orientación, prioriza volver seguro antes que sumar kilómetros." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "planificar-entrenamiento-semanal-running", category: "Entrenamiento", title: "Cómo organizar una semana de running sin sobrecargarte", readTime: "12 min de lectura",
    description: "Una guía extensa para ordenar trotes fáciles, calidad, descanso y fuerza en una semana que puedas sostener de verdad.",
    image: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora planificando una semana de entrenamiento al aire libre",
    sections: [{ title: "Define el objetivo de la semana", copy: "Antes de abrir la aplicación o decidir un ritmo, aclara qué necesitas: crear hábito, llegar con energía a una carrera, volver después de una pausa o sumar una sesión de calidad. Un objetivo sencillo evita convertir cada salida en una evaluación. Si estás empezando, la prioridad puede ser simplemente completar dos o tres sesiones cómodas y recuperarte bien entre ellas.", tipTitle: "Una pregunta útil", tip: "Al terminar la semana, pregúntate si podrías repetirla. Si la respuesta es no, probablemente la carga fue demasiado alta para tu momento actual." }, { title: "Da espacio a los días fáciles", copy: "El trote fácil no es un relleno del plan: es el lugar donde practicas la regularidad sin exigirle al cuerpo resolver fatiga acumulada. Mantén una intensidad que permita conversar y no persigas el ritmo de otras personas. Si una ruta tiene cuestas, calor o poco descanso previo, ajusta las expectativas y deja que el esfuerzo, no el reloj, guíe la salida." }, { title: "Reserva la intensidad para cuando tenga sentido", copy: "Cambios de ritmo, cuestas o intervalos pueden ser una herramienta, pero no necesitan aparecer varias veces por semana. Ubícalos lejos de tu tirada más larga y evita sumarlos cuando ya tienes dolor, poco sueño o estrés alto. Una sesión de calidad bien recuperada suele aportar más que dos entrenamientos exigentes hechos con técnica deteriorada." }, { title: "Integra fuerza y movilidad con criterio", copy: "Dos sesiones breves de fuerza pueden convivir con el running si eliges movimientos que dominas y los ubicas lejos de la sesión más importante. La movilidad puede ser una pausa corta y cómoda, no una obligación de convertir cada día en una rutina interminable. Al principio, deja margen: las agujetas de una novedad también cuentan como carga." }, { title: "Haz del descanso una decisión activa", copy: "El descanso no aparece cuando ya no puedes más; se planifica. Alterna días de carrera con descanso total o actividad suave según tu experiencia, y ajusta si aparecen cansancio persistente, irritabilidad, dolor que altera la zancada o una caída marcada en las ganas de entrenar. Dormir y comer de forma regular son parte del entrenamiento, no premios después de terminarlo." }, { title: "Revisa y adapta en lugar de obedecer a ciegas", copy: "Un plan es un mapa, no un contrato. Anota en pocas palabras cómo se sintieron las sesiones, el sueño y cualquier molestia; esa información vale más que un número aislado. Si una semana se complica, quitar una sesión es mejor que intentar compensarla con una salida larga o muy intensa. La continuidad de meses se construye con decisiones pequeñas y repetibles." }],
    sources: [["American Heart Association: Develop a Physical Activity Plan", "https://www.heart.org/en/health-topics/cardiac-rehab/getting-physically-active/develop-a-physical-activity-plan-for-you"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "series-cuestas-running-principiantes", category: "Entrenamiento", title: "Series y cuestas para corredores: cuándo agregarlas y cómo empezar", readTime: "12 min de lectura",
    description: "Aprende a incorporar estímulos de velocidad y desnivel con una progresión prudente, mejor técnica y recuperación suficiente.",
    image: "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor entrenando en una subida urbana al atardecer",
    sections: [{ title: "Antes de las series, construye una base", copy: "Las sesiones rápidas funcionan mejor cuando ya puedes correr con comodidad varias veces por semana y recuperar sin molestias persistentes. Si cada salida se siente intensa, primero baja el ritmo y acumula semanas de trote fácil. La velocidad no se pierde por esperar; se vuelve más fácil de tolerar cuando tu base y tus hábitos están listos." }, { title: "El calentamiento prepara el entrenamiento", copy: "Empieza caminando o trotando suave y sube el esfuerzo poco a poco. Incluye movimientos dinámicos que ya conozcas y unos minutos de carrera fácil antes de acelerar. Un calentamiento no busca cansarte: permite que respiración, pulso y sensación de movimiento lleguen gradualmente al trabajo principal." }, { title: "Usa cambios cortos y recuperaciones generosas", copy: "Para una primera sesión, los tramos rápidos pueden ser breves y controlados, seguidos de caminata o trote suave hasta recuperar la respiración. Termina con la sensación de que podrías hacer una repetición más con buena forma. Esa reserva protege la técnica y evita que una sesión aislada comprometa los siguientes días." }, { title: "Las cuestas enseñan paciencia", copy: "Una subida cambia el ritmo y exige más fuerza, por lo que es normal avanzar más lento. Elige una pendiente segura, de superficie conocida, y concéntrate en pasos cortos, postura estable y esfuerzo parejo. Baja caminando o muy suave si hace falta: el objetivo es acumular repeticiones de calidad, no convertir el descenso en otra serie." }, { title: "No mezcles todas las exigencias", copy: "No necesitas sumar cuestas, series, tirada larga y fuerza pesada en pocos días. Mantén al menos un día fácil o de descanso entre cargas duras y evalúa cómo responde tu cuerpo. Si hay dolor agudo, mareo, molestias que cambian tu técnica o fatiga que no mejora, detén la sesión y busca orientación profesional si corresponde." }, { title: "Mide el éxito por control, no solo por velocidad", copy: "Una buena sesión se reconoce porque terminaste con forma estable, recuperaste en los días siguientes y pudiste volver a tu rutina. Registra el tipo de terreno, sensaciones y descanso previo para aprender qué dosis te resulta sostenible. Con el tiempo, la mejora suele aparecer como mayor control al mismo esfuerzo antes que como un salto inmediato en el cronómetro." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "fuerza-pies-tobillos-corredores", category: "Fuerza para running", title: "Fuerza para pies y tobillos: una base olvidada para corredores", readTime: "12 min de lectura",
    description: "Ejercicios simples y criterios de progresión para trabajar pies, tobillos y pantorrillas como complemento del running.",
    image: "https://images.unsplash.com/photo-1517838277536-f5f99be501e9?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora ajustando sus zapatillas antes de un entrenamiento",
    sections: [{ title: "Tus pies reciben cada paso", copy: "Correr implica impactos repetidos y cambios de apoyo; por eso los pies, tobillos y pantorrillas merecen atención gradual. No se trata de perseguir ejercicios complejos ni de corregir una forma de pie por cuenta propia. Se trata de desarrollar tolerancia con movimientos cómodos, buena técnica y una carga que puedas repetir." }, { title: "Comienza con elevaciones de pantorrilla", copy: "Las elevaciones de talón pueden ser un punto de partida simple si no generan dolor. Hazlas con apoyo, lento y con rango que puedas controlar; más adelante puedes probar una pierna a la vez si ya toleras el movimiento. La calidad importa más que el número de repeticiones: evita rebotar o usar impulso para completar la serie." }, { title: "Practica el equilibrio de manera progresiva", copy: "Sostenerte sobre un pie cerca de una pared o respaldo ayuda a observar estabilidad sin convertirlo en una prueba. Puedes sumar pequeños cambios, como girar la cabeza o alcanzar un objeto, solo cuando el ejercicio básico se sienta seguro. Si tienes antecedentes de esguinces, dolor persistente o inestabilidad, consulta antes de aumentar la dificultad." }, { title: "La fuerza se suma, no se impone", copy: "Una rutina de pies y tobillos puede ir después de un trote fácil o en un día aparte, pero evita estrenar muchas series antes de una carrera. Deja días para que el tejido se adapte y reduce volumen si aparecen molestias nuevas que duran más de lo habitual. El cuerpo responde mejor a dosis pequeñas y sostenidas que a una sesión enorme cada tanto." }, { title: "El calzado también forma parte del contexto", copy: "Usa zapatillas cómodas y adecuadas para la actividad, pero no esperes que un modelo por sí solo resuelva fuerza, técnica o una lesión. Si cambias de calzado, hazlo con salidas cortas y observa la respuesta de tus pies y pantorrillas. Calcetines secos, una talla adecuada y revisar el desgaste también son decisiones prácticas." }, { title: "Saber cuándo pedir ayuda", copy: "Dolor localizado que aumenta, inflamación, pérdida de sensibilidad o una molestia que cambia tu forma de caminar no son señales para entrenar encima. Pausa la carga que lo provoca y busca evaluación clínica o kinesiológica. Una recomendación individual es especialmente importante después de una lesión, cirugía o si tienes una condición de salud que afecta pies o circulación." }],
    sources: [["American Heart Association: Treat Your Feet Right", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/treat-your-feet-right"], ["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/"]],
  },
  {
    slug: "fuerza-core-corredores", category: "Fuerza para running", title: "Core para corredores: estabilidad que acompaña tu zancada", readTime: "12 min de lectura",
    description: "Cómo trabajar tronco, cadera y control corporal con ejercicios simples que complementen tus sesiones de running.",
    image: "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?auto=format&fit=crop&w=2000&q=90", imageAlt: "Persona realizando ejercicios de estabilidad y fuerza sobre una colchoneta",
    sections: [{ title: "Core no significa hacer cientos de abdominales", copy: "Para correr, el trabajo de tronco puede entenderse como la capacidad de sostener una postura cómoda mientras brazos y piernas se mueven. Planchas modificadas, puentes de cadera, ejercicios de equilibrio y movimientos lentos pueden ser más útiles que buscar fatiga extrema. Elige versiones que puedas respirar y controlar sin dolor de espalda o cuello." }, { title: "Empieza por aprender a estabilizar", copy: "Un puente de cadera o una plancha con rodillas apoyadas permiten practicar tensión moderada y respiración continua. Mantén series cortas y descansa antes de que la postura se desarme. Cuando controlas la versión fácil durante varias semanas, puedes aumentar tiempo, añadir una extremidad o cambiar el apoyo de forma gradual." }, { title: "Incluye trabajo unilateral", copy: "Correr es una sucesión de apoyos sobre una pierna. Ejercicios como zancadas asistidas, peso muerto ligero a una pierna o subir a un escalón pueden enseñar control de cadera y equilibrio si se hacen con una carga manejable. Usa apoyo cuando lo necesites; quitarlo no es un requisito para que el movimiento sea valioso." }, { title: "Ubícalo en la semana con intención", copy: "Dos sesiones breves de fuerza pueden ser suficientes al empezar. Evita hacer una rutina nueva y exigente antes de una carrera o el día anterior a tu salida larga. Si eliges hacerlo después de un trote fácil, mantén la carga moderada para no convertir una sesión de recuperación en un estímulo doble." }, { title: "Busca señales de una dosis adecuada", copy: "Una dosis útil te deja sentir trabajo muscular sin dolor articular ni agotamiento que arruina tus salidas siguientes. Si aparecen agujetas muy fuertes, baja volumen o dificultad la próxima vez. La fuerza debe ayudarte a sostener el running, no competir con él por toda tu energía semanal." }, { title: "Adapta cuando tu contexto cambia", copy: "Embarazo, posparto, lesiones, cirugía reciente, dolor persistente o una condición médica requieren orientación profesional antes de copiar una rutina de internet. También es válido ajustar por sueño, trabajo o estrés. La mejor rutina es aquella que responde a tu vida real y que puedes mantener durante meses." }],
    sources: [["ACSM: Resistance Training and Injury Prevention", "https://www.acsm.org/docs/default-source/files-for-resource-library/smb-resistance-training-and-injury-prevention.pdf"], ["American Heart Association: Strength and Resistance Training", "https://www.heart.org/en/healthy-living/fitness/fitness-basics/strength-and-resistance-training-exercise"]],
  },
  {
    slug: "colaciones-para-corredores", category: "Nutrición deportiva", title: "Colaciones para corredores: ideas antes y después de entrenar", readTime: "9 min de lectura",
    description: "Cómo elegir colaciones simples, conocidas y adaptables a tu horario, tolerancia y tipo de entrenamiento.",
    image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=2000&q=90", imageAlt: "Frutas, avena y alimentos frescos preparados como colación para corredor",
    sections: [{ title: "Parte por tu horario real", copy: "Una colación útil depende de cuánto tiempo tienes antes de correr, la duración de la sesión y cómo responde tu estómago. No necesitas comer igual que otros corredores. Si entrenas temprano, puede bastar algo pequeño y familiar; si han pasado muchas horas desde tu última comida, quizás te resulte más cómodo planificar con anticipación." }, { title: "Antes de correr, elige lo que toleras", copy: "Muchas personas prefieren opciones con carbohidratos que ya conocen y que no resultan pesadas. Pan, fruta, yogur, cereal o avena pueden funcionar según el tiempo disponible, pero no existe una elección universal. Prueba primero en una salida fácil y observa energía, digestión y hambre sin convertir el día de carrera en un experimento." }, { title: "Después, vuelve a una rutina normal", copy: "Tras entrenar, una comida o colación que combine alimentos habituales y líquidos puede acompañar la recuperación. No dependes de un producto especial para recuperarte; la alimentación del día completo, el descanso y la regularidad importan más. Ajusta por apetito y duración del esfuerzo en vez de forzarte a seguir una regla rígida." }, { title: "Prepara opciones portables", copy: "Dejar una fruta, sándwich sencillo, frutos secos o yogur listo puede resolver días de trabajo, traslados o entrenamiento al final de la tarde. Llevar agua y una opción conocida evita llegar a la sesión con demasiada hambre. La preparación práctica suele ser más útil que buscar la colación perfecta." }, { title: "Consulta si necesitas un plan individual", copy: "Restricciones alimentarias, molestias digestivas frecuentes, pérdida de peso no buscada, embarazo, diabetes u otras condiciones cambian las recomendaciones. Un nutricionista o nutricionista deportivo puede ayudarte a planificar sin eliminar grupos de alimentos ni poner en riesgo tu salud." }],
    sources: [["Academy of Nutrition and Dietetics: Top Snacks for Runners", "https://www.eatright.org/fitness/physical-activity/exercise-nutrition/top-snacks-for-runners"], ["Academy of Nutrition and Dietetics: Beginner's Guide to Running Your Personal Best", "https://www.eatright.org/fitness/sports-and-athletic-performance/advanced/beginners-guide-to-running-your-personal-best"]],
  },
  {
    slug: "alimentacion-dia-carrera", category: "Nutrición deportiva", title: "Qué comer el día de una carrera: una guía sin improvisaciones", readTime: "9 min de lectura",
    description: "Planifica desayuno, líquidos y alternativas conocidas para llegar a tu carrera con una estrategia tranquila y personal.",
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredores preparándose antes de una carrera al aire libre",
    sections: [{ title: "No estrenes nada importante", copy: "El consejo más útil para el día de carrera suele ser simple: usa comida, líquidos y horarios que ya probaste en entrenamientos. Una carrera no es el momento de ensayar un suplemento, bebida o desayuno muy distinto. La familiaridad reduce la incertidumbre digestiva y te permite concentrarte en la ruta." }, { title: "Organiza la mañana desde la noche anterior", copy: "Revisa la hora de salida, traslado y acceso a baños para calcular cuándo comer y beber. Deja lista una opción conocida y un plan alternativo por si no tienes hambre o cambia la logística. Tenerlo definido evita decisiones apresuradas cuando aparecen nervios normales antes de competir." }, { title: "Ajusta al tipo de esfuerzo", copy: "Una salida corta y cómoda no requiere la misma preparación que una carrera larga o con calor. Considera duración, intensidad, clima y lo que has tolerado en tus tiradas de entrenamiento. Si la carrera supera una hora o tienes necesidades específicas, vale la pena conversar con un profesional de nutrición deportiva." }, { title: "Líquidos y calor requieren atención", copy: "Lleva agua si sabes que la necesitarás y revisa los puntos de hidratación de la organización. Bebe de acuerdo con tu contexto y evita forzar grandes cantidades solo por una pauta genérica. Mareo, náuseas, confusión o debilidad importante son señales para parar y pedir ayuda." }, { title: "Después de cruzar la meta", copy: "Camina unos minutos, abrígate si hace frío y retoma líquidos y comida cuando te resulte cómodo. La recuperación continúa con una comida habitual, descanso y sueño; no se define por una única ventana perfecta. Celebra la carrera y toma nota de lo que funcionó para ajustar la próxima vez." }],
    sources: [["Academy of Nutrition and Dietetics: Beginner's Guide to Running Your Personal Best", "https://www.eatright.org/fitness/sports-and-athletic-performance/advanced/beginners-guide-to-running-your-personal-best"], ["Academy of Nutrition and Dietetics: Hydrate Right", "https://www.eatright.org/fitness/physical-activity/exercise-nutrition/hydrate-right"]],
  },
  {
    slug: "proteina-carbohidratos-running", category: "Nutrición deportiva", title: "Carbohidratos y proteína para correr: cómo pensar tu alimentación diaria", readTime: "9 min de lectura",
    description: "Una explicación clara sobre energía, recuperación y comidas cotidianas para corredores recreativos sin dietas extremas.",
    image: "https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=2000&q=90", imageAlt: "Plato colorido con legumbres, cereales, vegetales y proteína para un corredor",
    sections: [{ title: "La alimentación diaria es el punto de partida", copy: "Antes de pensar en productos deportivos, mira la base: comidas suficientes, variadas y que puedas repetir. Los carbohidratos, proteínas, grasas, vitaminas, minerales y líquidos cumplen roles distintos; no necesitas convertirlos en enemigos ni perseguir una fórmula perfecta. Tu volumen de entrenamiento, horarios y preferencias cambian lo que te resulta práctico." }, { title: "Los carbohidratos acompañan el esfuerzo", copy: "Frutas, verduras, cereales, papas, legumbres y panes son ejemplos cotidianos de alimentos que aportan carbohidratos. Su papel en la alimentación de un corredor depende de la intensidad y duración de cada jornada. En vez de eliminar grupos completos, observa si llegas a entrenar con energía y si recuperas bien con una alimentación que disfrutas." }, { title: "La proteína suma en la recuperación", copy: "La proteína forma parte del mantenimiento y reparación de tejidos, pero no necesita aparecer como una bebida obligatoria después de cada trote. Huevos, lácteos, legumbres, pescado, carnes, tofu y frutos secos pueden integrarse según tus preferencias. Distribuir alimentos nutritivos a lo largo del día suele ser más fácil de sostener que concentrarlo todo en una sola comida." }, { title: "No ignores grasas, frutas y verduras", copy: "Las grasas insaturadas, micronutrientes y fibra también pertenecen a una alimentación completa. Cerca de una sesión intensa algunas personas ajustan fibra o grasa por comodidad digestiva, pero eso no significa eliminarlas del día. Prueba con calma y adapta según tu tolerancia individual." }, { title: "Cuando pedir orientación", copy: "Si tienes una condición médica, cambios importantes de peso, fatiga persistente, trastornos de la conducta alimentaria o preguntas específicas sobre rendimiento, busca a un nutricionista acreditado. La información general puede orientar hábitos, pero un plan personal necesita conocer tu salud, entrenamiento y contexto." }],
    sources: [["Academy of Nutrition and Dietetics: Beginner's Guide to Running Your Personal Best", "https://www.eatright.org/fitness/sports-and-athletic-performance/advanced/beginners-guide-to-running-your-personal-best"], ["Academy of Nutrition and Dietetics: Sports and Athletic Performance", "https://www.eatright.org/fitness/sports-and-athletic-performance"]],
  },
  {
    slug: "recuperacion-activa-descanso-running", category: "Entrenamiento", title: "Descanso y recuperación activa: cómo decidir qué necesita tu semana", readTime: "9 min de lectura",
    description: "Diferencia entre descanso total, movimiento suave y volver a correr para recuperar mejor sin caer en la culpa.",
    image: "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor caminando tranquilo en un parque durante un día de recuperación",
    sections: [{ title: "Descansar también es entrenar", copy: "El cuerpo se adapta en los periodos entre estímulos, no solo mientras acumulas kilómetros. Un día sin correr no borra tu condición ni tu disciplina; puede ser lo que permite volver con una zancada más cómoda. Planificar descanso reduce la tentación de esperar a estar exhausto para detenerte." }, { title: "Recuperación activa no es otro entrenamiento duro", copy: "Caminar, pedalear suave, hacer movilidad cómoda o simplemente moverte en las tareas cotidianas pueden ser opciones de recuperación activa. La intensidad debe sentirse baja y dejarte mejor, no más cansado. Si terminas mirando el ritmo o buscando récords, probablemente dejó de ser un día suave." }, { title: "Lee el contexto completo", copy: "Una mala noche, mucho calor, carga laboral o estrés emocional también influyen en cómo recuperas. No necesitas justificar cada ajuste con una lesión. Cambiar una sesión exigente por un trote fácil o descanso puede ser una decisión madura que protege la continuidad." }, { title: "Diferencia rigidez de señales de alerta", copy: "Una sensación muscular leve después de una carga nueva puede mejorar con movimiento suave, pero dolor agudo, inflamación, debilidad, cambios en la marcha o síntomas que empeoran requieren parar. Si no estás seguro, prioriza la evaluación de un profesional de salud antes de aumentar la carga." }, { title: "Vuelve de forma gradual", copy: "Después de una carrera, viaje, enfermedad o pausa, no intentes recuperar el volumen perdido en una semana. Retoma con sesiones fáciles, menos duración de la que crees necesaria y revisa cómo respondes al día siguiente. La paciencia es una forma de progreso cuando quieres seguir corriendo por mucho tiempo." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["ACSM: Proper Recovery", "https://www.acsm.org/docs/default-source/nyshsi_resources/resources/sssi-nyshsi-recovery.pdf"]],
  },
  {
    slug: "correr-por-salud-mental", category: "Recuperación", title: "Correr para cuidar tu salud mental: hábitos que sí se pueden sostener", readTime: "8 min de lectura",
    description: "Cómo usar el running como espacio de bienestar, conexión y rutina sin convertirlo en una obligación.", image: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora disfrutando un trote tranquilo al aire libre",
    sections: [{ title: "Piensa en bienestar, no en castigo", copy: "Correr puede ser una forma de despejarte, dormir mejor y crear un momento propio. La actividad física regular se asocia con beneficios para la salud mental, pero no tienes que convertir cada salida en una prueba de rendimiento.", tipTitle: "Hazlo fácil de repetir", tip: "Define una duración breve, una ruta conocida y una intensidad que te permita terminar con sensación de energía." }, { title: "La rutina protege la motivación", copy: "Anota tus salidas como una cita flexible: elige dos o tres momentos de la semana y permite cambiar trote por caminata cuando sea necesario. La constancia nace de reducir fricciones, no de exigirte perfección." }, { title: "Busca apoyo cuando corresponda", copy: "Correr puede acompañar tu bienestar, pero no reemplaza atención psicológica o médica. Si tienes tristeza persistente, ansiedad intensa o pensamientos que te preocupan, habla con un profesional." }],
    sources: [["WHO: Guidelines on physical activity and sedentary behaviour", "https://www.who.int/publications/b/55501"], ["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/fitness"]],
  },
  {
    slug: "entrenamiento-5k-8-semanas", category: "Entrenamiento", title: "Entrenamiento de 5K en 8 semanas: una progresión amable", readTime: "9 min de lectura",
    description: "Una estructura práctica para combinar caminata, trote fácil, fuerza y descanso rumbo a tus primeros 5K.", image: "https://images.unsplash.com/photo-1483721310020-03333e577078?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredores entrenando juntos en una avenida",
    sections: [{ title: "Tres sesiones son suficientes para empezar", copy: "Alterna días de caminata-trote, una salida fácil y una caminata activa o sesión de fuerza. Deja al menos un día de recuperación entre las sesiones que cargan las piernas.", tipTitle: "Progresión de ejemplo", tip: "Durante las primeras semanas prioriza minutos en movimiento; después aumenta poco a poco los tramos de trote y reduce las pausas solo si te sientes cómodo." }, { title: "No persigas el ritmo", copy: "El ritmo conversable permite acumular práctica sin convertir cada salida en una competencia. Si no puedes decir una frase corta, baja la velocidad o camina un minuto." }, { title: "La última semana baja la carga", copy: "Antes de tu 5K final, reduce la duración y conserva solo movimientos suaves. Llegar descansado es parte del entrenamiento, no una pérdida de tiempo." }],
    sources: [["NHS: Couch to 5K", "https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/"], ["American Heart Association: 5K training plan", "https://www2.heart.org/site/DocServer/LHH-5K.pdf?docID=6363"]],
  },
  {
    slug: "mejorar-ritmo-10k", category: "Entrenamiento", title: "Cómo mejorar tu ritmo en 10K sin correr rápido todos los días", readTime: "8 min de lectura",
    description: "Distribuye intensidad, trotes fáciles y recuperación para avanzar con menos desgaste.", image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredores participando en una carrera urbana",
    sections: [{ title: "La velocidad necesita una base", copy: "Antes de sumar intervalos, asegúrate de tolerar semanas regulares de trote fácil. La base aeróbica y la fuerza ayudan a que una sesión rápida sea un estímulo manejable.", tipTitle: "Una sesión de calidad", tip: "Prueba cambios de ritmo cortos, con recuperación completa, una vez por semana. El resto debe sentirse claramente más fácil." }, { title: "Recupera después de acelerar", copy: "World Athletics recomienda dejar días suaves después del trabajo de velocidad porque estas sesiones cansan más que un trote normal. Observa fatiga, dolor y calidad del sueño." }, { title: "Mide sensaciones además del reloj", copy: "El clima, las pendientes y el cansancio cambian el ritmo. Compara esfuerzos parecidos y busca terminar con técnica controlada, no con una última repetición desordenada." }],
    sources: [["World Athletics: Speed training for endurance runners", "https://worldathletics.org/personal-best/performance/speed-training-endurance-runners-benefits-limits"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "cuestas-para-correr", category: "Entrenamiento", title: "Cuestas para correr: el entrenamiento que fortalece sin pista", readTime: "7 min de lectura",
    description: "Aprende a elegir una pendiente, dosificar el esfuerzo y recuperar entre repeticiones.", image: "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor subiendo una cuesta durante un entrenamiento",
    sections: [{ title: "Elige una pendiente controlable", copy: "Una subida corta y regular permite concentrarte en postura y apoyo. Evita comenzar con rampas muy inclinadas o superficies resbaladizas; el objetivo es correr con control, no sobrevivir a la pendiente." }, { title: "Corre por esfuerzo", copy: "En subida el ritmo baja de forma natural. Mantén pasos cortos, brazos activos y torso estable; termina cada repetición con la sensación de que podrías hacer una más.", tipTitle: "Sesión inicial", tip: "Después de calentar, prueba seis repeticiones de 20 a 30 segundos y vuelve caminando. Reduce la cantidad si tu cuerpo no está acostumbrado." }, { title: "Recupera en la bajada", copy: "Camina o trota suave hasta respirar con normalidad. Si la bajada castiga tus rodillas, cambia el recorrido o vuelve por una ruta más amable." }],
    sources: [["World Athletics: Speed training", "https://worldathletics.org/personal-best/performance/speed-training-endurance-runners-benefits-limits"], ["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"]],
  },
  {
    slug: "fuerza-gluteos-corredores", category: "Fuerza para running", title: "Glúteos fuertes para correr: ejercicios y progresión", readTime: "7 min de lectura",
    description: "Puentes, zancadas y trabajo unilateral para acompañar tu zancada con fuerza útil.", image: "https://images.unsplash.com/photo-1517838277536-f5f99be501e9?auto=format&fit=crop&w=2000&q=90", imageAlt: "Persona realizando ejercicios de fuerza para piernas",
    sections: [{ title: "Entrena el movimiento completo", copy: "Los glúteos trabajan junto con cadera, tronco y pantorrillas. Puentes, sentadillas, zancadas y subidas a un escalón son opciones simples para empezar sin equipamiento sofisticado." }, { title: "Prioriza control sobre carga", copy: "Haz repeticiones lentas y observa que la rodilla siga la dirección del pie. Dos sesiones semanales con una o dos series iniciales son suficientes para aprender la técnica.", tipTitle: "Progresión sencilla", tip: "Aumenta repeticiones o añade una mochila ligera, pero no subas volumen y dificultad al mismo tiempo." }, { title: "Ubica la fuerza con inteligencia", copy: "Evita una sesión pesada justo antes de series o carrera larga. Al comienzo, deja al menos 24 horas antes del entrenamiento más exigente." }],
    sources: [["ACSM: Resistance Training and Injury Prevention", "https://www.acsm.org/docs/default-source/files-for-resource-library/smb-resistance-training-and-injury-prevention.pdf"], ["WHO: Physical activity recommendations", "https://www.who.int/publications/b/55501"]],
  },
  {
    slug: "movilidad-antes-de-correr", category: "Preparación de carrera", title: "Movilidad antes de correr: una rutina breve para empezar mejor", readTime: "6 min de lectura",
    description: "Movimientos dinámicos para elevar la temperatura y preparar tobillos, caderas y tronco.", image: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora realizando movilidad antes de entrenar",
    sections: [{ title: "Primero eleva la temperatura", copy: "Camina o trota suave durante cinco a diez minutos. Un calentamiento progresivo aumenta gradualmente la respiración y deja al cuerpo listo para moverse.", tipTitle: "Secuencia de cinco minutos", tip: "Camina, trota suave, haz círculos controlados de tobillos y caderas, y termina con dos aceleraciones cortas solo si la sesión lo requiere." }, { title: "Elige movimientos dinámicos", copy: "Balanceos suaves, elevación de rodillas y pasos laterales pueden preparar el gesto sin dejarte fatigado. No necesitas forzar estiramientos largos antes de correr." }, { title: "Cierra también de forma gradual", copy: "Después de entrenar, camina cinco a diez minutos y estira solo hasta una tensión cómoda, sin rebotes ni dolor." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["BHF: Cool-down exercises", "https://www.bhf.org.uk/informationsupport/heart-matters-magazine/activity/cool-down-exercises"]],
  },
  {
    slug: "dormir-mejor-para-correr", category: "Recuperación", title: "Dormir mejor para correr mejor: guía práctica para corredores", readTime: "7 min de lectura",
    description: "Rutinas de sueño, carga de entrenamiento y señales de fatiga que conviene observar.", image: "https://images.unsplash.com/photo-1515894203077-9cd36032142f?auto=format&fit=crop&w=2000&q=90", imageAlt: "Persona descansando en una habitación tranquila",
    sections: [{ title: "El sueño es parte de la carga", copy: "Una semana de entrenamientos no se mide solo en kilómetros. El trabajo, el estrés y dormir poco cambian la capacidad de recuperar; si duermes mal, ajusta el esfuerzo antes de añadir intensidad." }, { title: "Crea una rutina repetible", copy: "Acuéstate y levántate en horarios parecidos, baja la luz antes de dormir y deja el equipo de entrenamiento preparado para reducir decisiones. Evita convertir la cama en una oficina o sala de entrenamiento." }, { title: "Lee las señales", copy: "Fatiga persistente, irritabilidad, pulso en reposo inusualmente alto o pérdida de motivación pueden indicar que necesitas descanso. Si se mantienen, busca orientación médica." }],
    sources: [["WHO: Physical activity and health", "https://www.who.int/publications/b/55501"], ["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/fitness"]],
  },
  {
    slug: "volver-a-correr-despues-pausa", category: "Recuperación", title: "Volver a correr después de una pausa: cómo retomar sin apurarte", readTime: "8 min de lectura",
    description: "Un camino gradual para volver después de vacaciones, enfermedad, lesión o semanas difíciles.", image: "https://images.unsplash.com/photo-1502904550040-7534597429ae?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor retomando un trote en la ciudad",
    sections: [{ title: "Parte por menos de lo que recuerdas", copy: "El corazón puede sentirse listo antes que músculos y tendones. Alterna caminata y trote, reduce duración y deja un día de descanso entre sesiones durante la primera semana.", tipTitle: "Aumenta solo una variable", tip: "Sube minutos o frecuencia, pero no ambos al mismo tiempo. Revisa cómo te sientes al día siguiente antes de progresar." }, { title: "No intentes recuperar kilómetros", copy: "El volumen perdido no se recupera acumulando sesiones. Volver demasiado rápido aumenta el riesgo de molestias y hace más difícil sostener el hábito." }, { title: "Si hubo lesión, sigue el plan", copy: "Dolor, inflamación o cambios en tu forma de caminar justifican consultar a un kinesiólogo o médico. Retomar no es ignorar señales, es volver con información." }],
    sources: [["NHS: Knee pain and running injuries", "https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/"], ["Berkshire NHS: Return to running programme", "https://www.berkshirehealthcare.nhs.uk/advice/return-to-running-programme"]],
  },
  {
    slug: "evitar-lesiones-running", category: "Recuperación", title: "Lesiones al correr: señales para ajustar tu entrenamiento", readTime: "8 min de lectura",
    description: "Qué molestias observar, cuándo bajar la carga y cuándo buscar evaluación profesional.", image: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora revisando su técnica durante un entrenamiento",
    sections: [{ title: "Distingue esfuerzo de dolor", copy: "Respirar fuerte o sentir fatiga muscular no es lo mismo que dolor agudo, inflamación o una molestia que cambia tu pisada. Ante una señal nueva, baja intensidad y observa su evolución." }, { title: "Evita los saltos bruscos", copy: "Aumentar distancia, velocidad y desnivel a la vez deja poco margen de adaptación. Alterna semanas de carga con días fáciles y conserva fuerza complementaria.", tipTitle: "Regla de prudencia", tip: "Si una molestia empeora durante la sesión o dura más de lo habitual, reemplaza el trote por caminata y busca orientación." }, { title: "Consulta cuando corresponde", copy: "Si el dolor persiste, aparece en reposo, hay inflamación, debilidad o no puedes moverte normalmente, no entrenes encima: consulta a un profesional de salud." }],
    sources: [["NHS: Knee pain and other running injuries", "https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/"], ["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"]],
  },
  {
    slug: "correr-en-ciudad-seguro", category: "Preparación de carrera", title: "Correr en la ciudad con seguridad: ruta, visibilidad y convivencia", readTime: "6 min de lectura",
    description: "Consejos para entrenar en calles y parques compartiendo el espacio con peatones y vehículos.", image: "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor entrenando en una avenida urbana",
    sections: [{ title: "Elige una ruta que puedas leer", copy: "Prefiere calles conocidas, buena iluminación y cruces previsibles. Revisa el recorrido antes de salir y evita aislarte con volumen alto en los audífonos.", tipTitle: "Visibilidad primero", tip: "Con poca luz usa prendas visibles y elementos reflectantes. Si corres de noche, comparte tu ruta y hora estimada de regreso." }, { title: "Comparte el espacio", copy: "Baja la velocidad en zonas de peatones, avisa al adelantar y respeta semáforos. En parques, deja espacio a bicicletas, niños, mascotas y otras personas que entrenan." }, { title: "Ten un plan simple", copy: "Lleva identificación y un teléfono con batería. Si el clima, la ruta o tu estado cambian, vuelve antes: completar menos kilómetros también es una buena decisión." }],
    sources: [["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"], ["WHO: Physical activity guidelines", "https://www.who.int/publications/b/55501"]],
  },
  {
    slug: "trail-running-equipo-basico", category: "Entrenamiento", title: "Equipo básico para trail running: qué llevar de verdad", readTime: "8 min de lectura",
    description: "Zapatillas, capas, agua, navegación y elementos de seguridad para tus primeras rutas.", image: "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora en un sendero de montaña",
    sections: [{ title: "La ruta decide el equipo", copy: "Distancia, desnivel, clima y señal cambian lo que necesitas. Una salida corta y señalizada no exige lo mismo que una travesía remota; revisa el pronóstico y el estado del sendero antes de partir." }, { title: "Prueba todo antes", copy: "Zapatillas, mochila, calcetines, bastones y capas deben probarse en entrenamientos. La comodidad y el ajuste importan más que comprar el equipo más técnico.", tipTitle: "Lista corta", tip: "Agua, teléfono, identificación, capa ligera, protección solar y una forma de orientación son una base razonable; añade lo que exija la ruta." }, { title: "Respeta el entorno", copy: "Sigue la señalética, no abras atajos y avisa a alguien de tu itinerario. Si pierdes orientación o empeora el clima, regresa mientras todavía tienes luz y energía." }],
    sources: [["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "entrenar-lluvia", category: "Preparación de carrera", title: "Entrenar con lluvia: cómo adaptar tu salida sin perder la motivación", readTime: "6 min de lectura",
    description: "Ropa, seguridad, superficies y decisiones sensatas para correr cuando cambia el clima.", image: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor entrenando bajo la lluvia",
    sections: [{ title: "No todo clima exige demostrar nada", copy: "Una lluvia suave puede permitir un trote cómodo, pero tormentas eléctricas, viento fuerte, inundaciones o poca visibilidad justifican cambiar el plan por caminata o entrenamiento bajo techo." }, { title: "Protege pies y visibilidad", copy: "Usa prendas que ya conozcas, una capa ligera y calcetines que no se deslicen. Evita ropa que retenga agua y revisa el agarre de tus zapatillas.", tipTitle: "Plan B", tip: "Ten una rutina corta de movilidad, bicicleta o fuerza para no depender de que el clima sea perfecto." }, { title: "Después seca y revisa", copy: "Cambia la ropa húmeda, seca las zapatillas sin calor directo y observa si aparecen rozaduras. Recuperarte bien también cuenta como entrenamiento." }],
    sources: [["American Heart Association: Warm Up, Cool Down", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down"], ["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"]],
  },
  {
    slug: "planificar-carrera-por-esfuerzo", category: "Entrenamiento", title: "Cómo planificar una carrera por esfuerzo y no solo por ritmo", readTime: "7 min de lectura",
    description: "Usa respiración, conversación y sensaciones para correr mejor cuando el recorrido o el clima cambian.", image: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredora controlando su esfuerzo durante una carrera",
    sections: [{ title: "El ritmo es un dato, no un mandato", copy: "Una pendiente, el viento o el calor pueden cambiar tu ritmo sin cambiar tu esfuerzo. Usa una escala sencilla: fácil, controlado, exigente y máximo, y decide en qué nivel debe estar cada tramo." }, { title: "Parte conservador", copy: "Los primeros minutos suelen sentirse más fáciles por la emoción. Empieza un poco por debajo de tu esfuerzo objetivo y revisa la respiración antes de acelerar.", tipTitle: "Prueba de conversación", tip: "En una sesión fácil deberías poder decir una frase breve. Si no puedes, baja el ritmo o intercala caminata." }, { title: "Cierra con control", copy: "Si te queda energía en la segunda mitad, aumenta gradualmente. Terminar más fuerte que como empezaste suele ser una señal de que administraste bien el esfuerzo." }],
    sources: [["World Athletics: Summer training and adapting pace", "https://worldathletics.org/competitions/world-athletics-road-running-championships/world-athletics-road-running-championships-7204187/news/news/summer-training"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "usar-gps-running", category: "Entrenamiento", title: "GPS para running: qué mirar y qué ignorar durante tu entrenamiento", readTime: "7 min de lectura",
    description: "Distancia, ritmo, pausas y tendencias: una guía para usar los datos sin dejar de escuchar el cuerpo.", image: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?auto=format&fit=crop&w=2000&q=90", imageAlt: "Reloj deportivo y zapatillas de running",
    sections: [{ title: "Mide lo que te ayuda a decidir", copy: "Distancia, duración y ritmo promedio pueden ayudarte a ordenar la semana. Elige dos o tres datos; mirar cada segundo durante una salida fácil puede distraerte de las sensaciones." }, { title: "Entiende el margen de error", copy: "Edificios, árboles, curvas y señal débil afectan el GPS. No compares automáticamente un recorrido urbano con otro abierto ni tomes una diferencia pequeña como un cambio real.", tipTitle: "Úsalo después", tip: "Corre por esfuerzo y revisa los datos al terminar. La tendencia de varias semanas vale más que un kilómetro aislado." }, { title: "Protege tu motivación", copy: "Si los números te generan ansiedad, apaga alertas o usa solo un reloj básico. La tecnología debe servir a tu experiencia, no dictar si una salida fue buena." }],
    sources: [["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"], ["WHO: Physical activity guidelines", "https://www.who.int/publications/b/55501"]],
  },
  {
    slug: "carrera-social-beneficios", category: "Recuperación", title: "Por qué correr en grupo puede ayudarte a ser constante", readTime: "7 min de lectura",
    description: "Los beneficios de los social runs, la motivación compartida y cómo elegir un grupo que te cuide.", image: "https://images.unsplash.com/photo-1518600506278-4e8ef466b810?auto=format&fit=crop&w=2000&q=90", imageAlt: "Grupo de corredores compartiendo una salida",
    sections: [{ title: "La comunidad reduce la fricción", copy: "Quedar con otras personas transforma una salida en un compromiso amable. La conversación y el sentido de pertenencia pueden ayudarte a mantener una rutina cuando la motivación individual baja." }, { title: "Busca un ritmo inclusivo", copy: "Un buen grupo ofrece alternativas, reagrupa y no deja atrás a quien recién empieza. Pregunta por distancia, ritmo, seguridad y si puedes caminar cuando lo necesites.", tipTitle: "Tu primera salida", tip: "Llega unos minutos antes, cuenta tu experiencia y acuerda un punto de encuentro claro por si te separas del grupo." }, { title: "Correr acompañado no elimina el autocuidado", copy: "Sigue escuchando tu cuerpo, lleva agua y comunica si algo duele. Una comunidad saludable celebra adaptar la sesión y volver otro día." }],
    sources: [["WHO: Physical activity and social health", "https://www.who.int/publications/b/55501"], ["England Athletics: Runner FAQs", "https://www.englandathletics.org/runtogether/support/runner-frequently-asked-questions/"]],
  },
  {
    slug: "preparar-media-maraton-12-semanas", category: "Entrenamiento", title: "Plan de 12 semanas para preparar una media maratón", readTime: "10 min de lectura",
    description: "Una hoja de ruta con base, tirada larga, fuerza y semanas de descarga para llegar con confianza a los 21K.", image: "https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=2000&q=90", imageAlt: "Grupo de corredores en una media maratón",
    sections: [{ title: "Divide el proceso en bloques", copy: "Las primeras semanas construyen regularidad, el bloque central aumenta con cuidado la salida larga y las últimas semanas reducen carga. No necesitas correr 21 kilómetros en cada entrenamiento para estar preparado.", tipTitle: "Semana tipo", tip: "Un trote fácil, una sesión de calidad moderada, una salida larga controlada y una sesión de fuerza pueden formar la estructura; el resto es recuperación." }, { title: "Ensaya la estrategia", copy: "En las tiradas largas prueba ropa, líquidos y alimentos que podrías usar el día de carrera. También practica salir más lento de lo que te pide la emoción." }, { title: "Descarga antes de competir", copy: "Reduce volumen durante las últimas semanas sin dejar de moverte. Llegar fresco permite aprovechar el entrenamiento acumulado." }],
    sources: [["American Heart Association: Exercise and Physical Activity", "https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics"], ["NHS: Running injuries", "https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/"]],
  },
  {
    slug: "maraton-primeriza", category: "Preparación de carrera", title: "Primera maratón: decisiones importantes antes de los 42K", readTime: "10 min de lectura",
    description: "Qué revisar de volumen, recuperación, alimentación, logística y expectativas antes de inscribirte.", image: "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor preparándose para una maratón",
    sections: [{ title: "Pregunta si tienes una base suficiente", copy: "Una maratón exige semanas de disponibilidad, recuperación y adaptación. Revisa si puedes entrenar con regularidad, dormir y resolver la logística antes de fijar una fecha.", tipTitle: "Expectativa realista", tip: "Para una primera maratón, terminar con una estrategia estable puede ser un mejor objetivo que perseguir una marca desde el primer kilómetro." }, { title: "La tirada larga enseña, no castiga", copy: "Las salidas largas construyen confianza y prueban nutrición, equipo y ritmo. Deben alternarse con días fáciles; no son carreras semanales." }, { title: "Planifica la carrera completa", copy: "Transporte, baños, puntos de agua, clima y ropa forman parte del resultado. Practicar la logística reduce estrés y permite concentrarte en el esfuerzo." }],
    sources: [["World Athletics: Road running training", "https://worldathletics.org/personal-best/performance/speed-training-endurance-runners-benefits-limits"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "alimentacion-hidratacion-10k", category: "Nutrición deportiva", title: "Alimentación e hidratación para un 10K: lo simple funciona", readTime: "7 min de lectura",
    description: "Cómo llegar con energía, beber según tu contexto y evitar experimentos el día de la carrera.", image: "https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=2000&q=90", imageAlt: "Agua y alimentos preparados para una carrera",
    sections: [{ title: "Llega con una rutina conocida", copy: "Desayuna o come lo que ya probaste antes de entrenamientos similares. La cantidad depende del horario, la duración y tu tolerancia; no necesitas copiar el desayuno de otra persona." }, { title: "Bebe según la ruta y el calor", copy: "Revisa si hay puntos de hidratación y cuánto tiempo estarás corriendo. Bebe de acuerdo con sed y contexto, evitando forzar grandes cantidades solo por una pauta genérica.", tipTitle: "Ensaya antes", tip: "Prueba bebida, geles o una colación en sesiones largas. Si algo te cae mal entrenando, no será mejor el día de carrera." }, { title: "Atiende las señales de alerta", copy: "Mareo, confusión, náuseas intensas o debilidad progresiva exigen detenerse y pedir ayuda. La meta nunca vale más que tu seguridad." }],
    sources: [["Academy of Nutrition and Dietetics: Hydrate Right", "https://www.eatright.org/fitness/physical-activity/exercise-nutrition/hydrate-right"], ["Academy of Nutrition and Dietetics: Pre- and post-workout nutrition", "https://www.eatright.org/fitness/physical-activity/exercise-nutrition/timing-your-pre-and-post-workout-nutrition"]],
  },
  {
    slug: "correr-en-altura", category: "Entrenamiento", title: "Correr en altura: cómo adaptarte al desnivel y al aire distinto", readTime: "7 min de lectura",
    description: "Ritmo, hidratación y progresión para entrenar o competir en lugares con mayor altitud.", image: "https://images.unsplash.com/photo-1464278533981-50106e6176b1?auto=format&fit=crop&w=2000&q=90", imageAlt: "Corredor en un paisaje de montaña",
    sections: [{ title: "El ritmo cambia antes que tu voluntad", copy: "En altura puedes respirar más fuerte a un ritmo que en plano se siente fácil. Baja expectativas, usa esfuerzo percibido y permite varios días de adaptación si vas a quedarte más tiempo." }, { title: "Cuida el contexto", copy: "Frío, sol, viento y acceso a agua suelen combinarse en rutas de montaña. Lleva capas, protección solar y líquidos; revisa la ruta y avisa a alguien de tu plan.", tipTitle: "Primera salida", tip: "Hazla corta y fácil. Caminar las subidas no es un retroceso: es una forma inteligente de conservar energía y observar cómo respondes." }, { title: "No ignores síntomas importantes", copy: "Dolor de cabeza intenso, confusión, falta de aire inusual o deterioro rápido requieren detenerse y buscar ayuda. Una carrera puede esperar." }],
    sources: [["AOSSM: Running and Jogging", "https://www.sportsmed.org/running-and-jogging"], ["ACSM: Healthy Habits for Distance Running", "https://acsm.org/distance-running-form-tips/"]],
  },
  {
    slug: "noticias-running-2026-world-athletics", category: "Noticias y comunidad", title: "Running 2026: tendencias que están marcando las carreras de ruta", readTime: "8 min de lectura",
    description: "Calor, adaptación, tecnología y comunidad: ideas que están transformando la preparación de corredores.", image: "https://images.unsplash.com/photo-1504159506876-f8338247a14a?auto=format&fit=crop&w=2000&q=90", imageAlt: "Pelotón de corredores en una carrera de ruta",
    sections: [{ title: "Adaptarse al clima gana protagonismo", copy: "World Athletics ha destacado que entrenar con calor requiere ajustar horario, ritmo, hidratación y recuperación. La tendencia es clara: la consistencia importa más que perseguir un récord en cada sesión." }, { title: "La velocidad se usa con más criterio", copy: "Las sesiones rápidas siguen siendo útiles, pero se integran con días fáciles y fuerza. La conversación actual pone el foco en progresar sin saltos bruscos ni convertir cada entrenamiento en una competencia.", tipTitle: "Qué aplicar hoy", tip: "Elige una sola sesión de calidad por semana, registra cómo recuperas y deja que los datos guíen el siguiente ajuste." }, { title: "La comunidad mantiene vivo el running", copy: "Social runs, clubes y carreras locales están ampliando el acceso al deporte. Compartir una ruta puede ayudar tanto a la motivación como a descubrir nuevos lugares para correr." }],
    sources: [["World Athletics: Summer training is part of the journey", "https://worldathletics.org/competitions/world-athletics-road-running-championships/world-athletics-road-running-championships-7204187/news/news/summer-training"], ["World Athletics: Speed training for endurance runners", "https://worldathletics.org/personal-best/performance/speed-training-endurance-runners-benefits-limits"], ["WHO: Physical activity guidelines", "https://www.who.int/publications/b/55501"]],
  },
];

const runnerGuideCategories = ["Todos", "Entrenamiento", "Preparación de carrera", "Recuperación", "Nutrición deportiva", "Fuerza para running"] as const;

function RunnerContentHub() {
  const [category, setCategory] = useState<(typeof runnerGuideCategories)[number]>("Todos");
  const visibleGuides = category === "Todos" ? guides : guides.filter(guide => guide.category === category);
  const featured = visibleGuides.slice(0, 3);
  const rest = visibleGuides.slice(3);
  return <PublicShell><main>
    <section className="border-b border-zinc-200 bg-[#f2f6e7]"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1fr_.7fr] lg:items-end lg:px-8"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-600">CENTRO DEL CORREDOR</p><h1 className="mt-3 max-w-3xl text-5xl font-black leading-[.9] tracking-[-.075em] text-zinc-950 sm:text-7xl">Corre con más información.</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">Ideas claras para entrenar, prepararte, recuperarte y disfrutar cada kilómetro. Elige una guía, llévala a tu próxima salida y vuelve cuando necesites otra.</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/eventos"><Button>Ver próximas carreras <ArrowRight className="ml-2 h-4 w-4" /></Button></Link><Link href="/preguntas-frecuentes" className="inline-flex h-11 items-center rounded-xl border border-zinc-300 px-4 text-sm font-black text-zinc-800 transition hover:border-orange-300 hover:bg-white">Resolver dudas</Link></div></div><div className="rounded-[1.75rem] bg-zinc-950 p-6 text-white shadow-xl"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-300">PARA GUARDAR</p><p className="mt-3 text-2xl font-black leading-tight tracking-[-.05em]">Una biblioteca que crece contigo.</p><p className="mt-3 text-sm leading-6 text-zinc-300">Nuevas guías, consejos de carrera y recursos prácticos durante todo el año.</p></div></div></section>
    <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8"><div className="flex gap-2 overflow-x-auto pb-2">{runnerGuideCategories.map(item => <button key={item} type="button" onClick={() => setCategory(item)} className={cn("whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-black transition", category === item ? "bg-zinc-950 text-white" : "border border-zinc-200 bg-white text-zinc-600 hover:border-orange-300 hover:text-zinc-950")}>{item}</button>)}</div><div className="mt-10 flex items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">RECOMENDADAS PARA TI</p><h2 className="mt-2 text-3xl font-black tracking-[-.06em] text-zinc-950 sm:text-4xl">Empieza por aquí.</h2></div><p className="hidden text-sm font-bold text-zinc-500 sm:block">{visibleGuides.length} guías disponibles</p></div><div className="mt-6 grid gap-5 lg:grid-cols-3">{featured.map(guide => <Link key={guide.slug} href={`/blog/${guide.slug}`} className="group relative flex min-h-[25rem] flex-col justify-end overflow-hidden rounded-[1.75rem] border border-zinc-200 bg-zinc-950 p-6 text-white shadow-[0_15px_40px_rgba(24,28,31,.1)]"><img src={guide.image} alt={guide.imageAlt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/75 to-zinc-950/15" /><div className="relative z-10"><p className="text-[10px] font-black uppercase tracking-[.15em] text-orange-300">{guide.category} · {guide.readTime}</p><h3 className="mt-3 text-2xl font-black leading-tight tracking-[-.05em]">{guide.title}</h3><p className="mt-3 text-sm leading-6 text-zinc-200">{guide.description}</p><span className="mt-5 flex items-center gap-2 text-sm font-black text-white group-hover:text-orange-300">Leer guía <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></div></Link>)}</div><div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{rest.map(guide => <Link key={guide.slug} href={`/blog/${guide.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-zinc-200 bg-white shadow-[0_12px_32px_rgba(24,28,31,.07)] transition duration-300 hover:-translate-y-1 hover:border-orange-200"><div className="relative aspect-[4/3] overflow-hidden"><img src={guide.image} alt={guide.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /></div><div className="flex flex-1 flex-col p-5"><p className="text-[10px] font-black uppercase tracking-[.14em] text-orange-600">{guide.category} · {guide.readTime}</p><h3 className="mt-3 text-xl font-black leading-[.98] tracking-[-.05em] text-zinc-950">{guide.title}</h3><p className="mt-3 text-sm leading-6 text-zinc-600">{guide.description}</p><span className="mt-5 flex items-center gap-2 text-sm font-black text-zinc-950 group-hover:text-orange-600">Leer artículo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></div></Link>)}</div></section>
    <section className="border-t border-zinc-200 bg-zinc-950 text-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 py-12 sm:flex-row sm:items-center lg:px-8"><div><p className="text-xs font-black uppercase tracking-[.18em] text-orange-300">TU PRÓXIMO PASO</p><h2 className="mt-2 text-3xl font-black tracking-[-.06em]">Lee una guía. Sal a correr. Cuéntanos cómo te fue.</h2></div><a href={PHOTO_STORE_URL} target="_blank" rel="noreferrer" className="shrink-0"><Button className="h-12">Buscar mis fotos <Camera className="ml-2 h-4 w-4" /></Button></a></div></section>
  </main></PublicShell>;
}

function BlogHub() { return <RunnerContentHub />; }

function GuideArticle({ guide }: { guide: Guide }) { const current = guides.findIndex(item => item.slug === guide.slug); const recommendations = [guides[(current + 1) % guides.length], guides[(current + 2) % guides.length]]; return <PublicShell><article><header className="relative isolate overflow-hidden bg-zinc-950 text-white"><img src={guide.image} alt={guide.imageAlt} className="absolute inset-0 h-full w-full object-cover opacity-35" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/30" /><div className="relative mx-auto max-w-5xl px-5 py-16 sm:py-28 lg:px-8"><Link href="/blog" className="text-sm font-bold text-zinc-300 hover:text-white">← Volver al blog</Link><p className="mt-10 text-xs font-black uppercase tracking-[.2em] text-orange-300">{guide.category} · {guide.readTime}</p><h1 className="mt-5 max-w-4xl text-5xl font-black leading-[.9] tracking-[-.08em] sm:text-7xl">{guide.title}</h1><p className="mt-7 max-w-2xl text-lg leading-8 text-zinc-200">{guide.description}</p><p className="mt-8 text-sm font-semibold text-zinc-400">Autor: <a href="https://nomadarace.cl" className="text-zinc-200 underline decoration-orange-400/70 underline-offset-4 transition hover:text-white">Nómada Race · nomadarace.cl</a> · {getBlogPublicationDate(guide.slug).label}</p></div></header><div className="mx-auto max-w-5xl px-5 py-14 sm:py-16 lg:px-8"><div className="max-w-3xl text-[1.0625rem] leading-8 text-zinc-700"><p className="text-xl leading-8 text-zinc-600">Esta guía entrega orientación general para corredores recreativos. Ajusta la carga según tu experiencia y pide apoyo profesional si tienes dolor persistente, una lesión o una condición de salud.</p>{guide.sections.map((section, index) => <section key={section.title} className="mt-12"><h2 className="text-3xl font-black tracking-[-.055em] text-zinc-950">{index + 1}. {section.title}</h2><p className="mt-4">{section.copy}</p>{section.tip && <div className="mt-7 rounded-3xl border border-orange-100 bg-orange-50 p-6"><h3 className="text-lg font-black text-zinc-950">{section.tipTitle}</h3><p className="mt-2 text-base leading-7 text-zinc-600">{section.tip}</p></div>}</section>)}<section className="mt-12 rounded-[1.75rem] bg-zinc-950 p-7 text-white"><h2 className="text-2xl font-black tracking-[-.05em]">La constancia gana a la perfección.</h2><p className="mt-3 leading-7 text-zinc-300">El mejor plan es el que puedes sostener. Avanza de forma gradual y consulta a un profesional de salud, nutrición o movimiento cuando necesites una recomendación personal.</p></section><section className="mt-12 border-t border-zinc-200 pt-10"><h2 className="text-2xl font-black tracking-[-.05em] text-zinc-950">Fuentes para seguir aprendiendo</h2><ul className="mt-5 grid gap-3 text-sm leading-6 text-zinc-600">{guide.sources.map(([label, href]) => <li key={href}><a className="font-bold text-orange-600 hover:underline" href={href} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></section></div></div><section className="border-t border-zinc-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-14 lg:px-8"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-600">SIGUE LEYENDO</p><h2 className="mt-3 text-3xl font-black tracking-[-.06em] text-zinc-950">Artículos que te pueden servir después.</h2><div className="mt-7 grid gap-5 md:grid-cols-2">{recommendations.map(item => <Link key={item.slug} href={`/blog/${item.slug}`} className="group rounded-[1.75rem] border border-zinc-200 bg-[#f7f8fa] p-6 transition hover:-translate-y-1 hover:border-orange-200"><p className="text-xs font-black uppercase tracking-[.15em] text-orange-600">{item.category}</p><h3 className="mt-3 text-2xl font-black leading-tight text-zinc-950">{item.title}</h3><p className="mt-3 text-sm leading-6 text-zinc-600">{item.description}</p><span className="mt-5 flex items-center gap-2 text-sm font-black text-zinc-950 group-hover:text-orange-600">Leer siguiente <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></Link>)}</div></div></section></article></PublicShell>; }

export function NomadaApp({ initialCalendarDate, featuredPhotoAlbum, showAlbumDirectory }: { initialCalendarDate?: string; featuredPhotoAlbum?: FeaturedPhotoAlbum; showAlbumDirectory?: boolean } = {}) {
  const path = usePathname();
  useEffect(() => {
    const protectStockImages = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && target.src.includes("/stock/")) event.preventDefault();
    };
    const preventStockDrag = (event: DragEvent) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && target.src.includes("/stock/")) event.preventDefault();
    };
    document.addEventListener("contextmenu", protectStockImages);
    document.addEventListener("dragstart", preventStockDrag);
    return () => {
      document.removeEventListener("contextmenu", protectStockImages);
      document.removeEventListener("dragstart", preventStockDrag);
    };
  }, []);
  if (path === "/home-2") return <Home2Page />;
  if (path === "/demo") return <DemoPage />;
  if (path === "/fotografos/login") return <PhotographerLogin />;
  if (path === "/fotografos/dashboard") return <PhotographerDashboard />;
  if (path === "/fotografos/eventos") return <PhotographerEvents />;
  if (path.startsWith("/fotografos/eventos/")) return <PhotographerEvents detail={path.split("/").pop()} />;
  if (path === "/fotografos/subir") return <UploadPage />;
  if (path === "/fotografos/perfil") return <PhotographerProfile />;
  if (path === "/admin/login") return <AdminLogin />;
  if (path === "/admin") return <AdminDashboard />;
  if (path === "/admin/eventos") return <AdminEvents />;
  if (path.startsWith("/admin/eventos/")) return <AdminEvents detail={path.split("/").pop()} />;
  if (path === "/admin/fotografos") return <AdminPhotographers />;
  if (path === "/admin/fotos") return <AdminPhotos />;
  if (path === "/admin/productos") return <AdminProducts />;
  if (path === "/admin/ventas") return <AdminSales />;
  if (path === "/admin/pedidos") return <AdminSales ordersPage />;
  if (path === "/admin/clientes") return <AdminClients />;
  if (path === "/admin/configuracion") return <AdminSettings />;
  if (path === "/eventos/detalles") return <EventDetailsPage />;
  if (path === "/eventos") return <CalendarPage serverToday={initialCalendarDate ?? chileTodayKey()} />;
  if (path === "/eventos/2027") return <CalendarPage serverToday={initialCalendarDate ?? chileTodayKey()} />;
  if (path.endsWith("/fotos") && path.startsWith("/eventos/")) { const slug = path.split("/")[2]; return <EventPhotosPage event={events.find(item => item.slug === slug) ?? events[1]} />; }
  if (path.startsWith("/eventos/")) { const event = events.find(item => item.slug === path.split("/")[2]) ?? events[0]; return <CoverageEventPageV2 event={event} />; }
  if (path === "/organizadores") return <PublicInfoPage kind="organizadores" />;
  if (path === "/sobre-nomada-race") return <PublicInfoPage kind="sobre" />;
  if (path === "/packs-y-precios") return <PacksPricingPage />;
  if (path === "/fotografos") return <PublicInfoPage kind="fotografos" />;
  if (path === "/preguntas-frecuentes") return <PublicInfoPage kind="faq" />;
  const guide = guides.find(item => path === `/blog/${item.slug}`);
  if (guide) return <GuideArticle guide={guide} />;
  if (path === "/blog") return <BlogHub />;
  if (path === "/contacto") return <PublicInfoPage kind="contacto" />;
  if (path === "/privacidad") return <LegalPage kind="privacidad" />;
  if (path === "/terminos") return <LegalPage kind="terminos" />;
  return <HomePage featuredPhotoAlbum={featuredPhotoAlbum} showAlbumDirectory={showAlbumDirectory} />;
}
