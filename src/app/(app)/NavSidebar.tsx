"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBox, IconCart, IconChart, IconClose, IconDashboard, IconFactory, IconFlask, IconLogout, IconMenu,
} from "@/components/icons";

const NAV = [
  { href: "/",          label: "Dashboard", Icon: IconDashboard },
  { href: "/inventory", label: "Inventory", Icon: IconBox },
  { href: "/recipes",   label: "Recipes",   Icon: IconFlask },
  { href: "/produce",   label: "Produce",   Icon: IconFactory },
  { href: "/sales",     label: "Sales",     Icon: IconCart },
  { href: "/reports",   label: "Reports",   Icon: IconChart },
];

function Brand({ shopName }: { shopName: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent text-white">
        <IconBox size={20} />
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-display text-base font-semibold">{shopName}</span>
        <span className="text-xs text-ink-soft">Inventory &amp; Sales</span>
      </div>
    </div>
  );
}

export default function NavSidebar({ username, shopName }: { username: string; shopName: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-30 flex h-14 items-center justify-between bg-ink px-4 text-white md:hidden">
        <Brand shopName={shopName} />
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-ink-3"
        >
          {open ? <IconClose size={20} /> : <IconMenu size={20} />}
        </button>
      </header>

      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`
          fixed left-0 top-0 z-20 flex h-full w-60 flex-col gap-7 bg-ink px-4 py-6 text-white
          transition-transform duration-200
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:sticky md:w-44 md:translate-x-0 md:h-screen md:shrink-0
        `}
      >
        <div className="hidden px-1 md:block"><Brand shopName={shopName} /></div>
        <div className="h-10 md:hidden" />

        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-accent-active font-medium text-white shadow-[inset_3px_0_0_#2FBF9B]"
                    : "text-ink-soft hover:bg-ink-3 hover:text-white"
                }`}
              >
                <Icon />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 rounded-xl bg-ink-2 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-bright text-[13px] font-semibold text-[#0B2A23]">
            {username.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[13px] font-medium">{username}</span>
            <span className="text-xs text-ink-soft">Owner</span>
          </div>
          <form action="/logout" method="post">
            <button aria-label="Log out" title="Log out" className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-ink-3 hover:text-white">
              <IconLogout />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
