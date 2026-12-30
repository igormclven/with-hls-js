"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { CloseIcon, MenuIcon } from "@/components/icons";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NAV_LINKS } from "@/lib/site";

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, []);

  const openMenu = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    setMenuOpen(true);
  }, []);

  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  return (
    <header className="site-header">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="rounded-lg">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <span className="hidden lg:inline-flex">
            <span className="version-chip" aria-label="Versión de HLS.js">
              hls.js 1.7.5
            </span>
          </span>
          <ThemeToggle />
        </div>

        <div className="flex md:hidden">
          <button
            type="button"
            className="icon-button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={openMenu}
          >
            {menuOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="mobile-dialog"
        aria-label="Menú de navegación"
        onClose={() => setMenuOpen(false)}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <BrandMark compact />
          <button
            type="button"
            className="icon-button"
            aria-label="Cerrar menú"
            onClick={closeMenu}
          >
            <CloseIcon className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-4" aria-label="Menú móvil">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link w-full justify-start px-3 py-3 text-base"
                aria-current={active ? "page" : undefined}
                onClick={closeMenu}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
          <span className="version-chip">hls.js 1.7.5</span>
          <ThemeToggle />
        </div>
      </dialog>
    </header>
  );
}
