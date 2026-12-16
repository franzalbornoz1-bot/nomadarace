"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumnIncreasing, FolderOpen, House, Users } from "lucide-react";

const home = "/home-2/panel";
const links = [
  { href: home, label: "Inicio", icon: House },
  { href: `${home}/albumes`, label: "Álbumes", icon: FolderOpen },
  { href: `${home}/ventas`, label: "Ventas", icon: ChartNoAxesColumnIncreasing },
  { href: `${home}/usuarios`, label: "Usuarios", icon: Users },
];

export function PhotographerNavigation({ canManageUsers }: { canManageUsers: boolean }) {
  const path = usePathname();
  return <nav aria-label="Portal" className="flex flex-wrap gap-1 md:flex-col">
    {links.filter(link => canManageUsers || link.label !== "Usuarios").map(({ href, label, icon: Icon }) => {
      const active = path === href || (href !== home && path.startsWith(`${href}/`));
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-orange-400/15 text-orange-200" : "text-zinc-300 hover:bg-white/10 hover:text-white"}`}>
        <Icon size={18} aria-hidden="true" /> {label}
      </Link>;
    })}
  </nav>;
}
