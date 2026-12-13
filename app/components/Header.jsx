"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ejesNav, matchHeaderSearchEntries } from "../data/headerSearchIndex";
import { MenuIcon, SearchIcon, XIcon } from "./icons";
import HeaderSearch, { SEARCH_FIELD, SEARCH_INPUT } from "./HeaderSearch";
import InstallAppButton from "./InstallAppButton";
import TabStripe from "./TabStripe";
import { limpiarDatosHeredados } from "../lib/datosSesion";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[0.5px] focus-visible:outline-ds-blue-600";

function isActivePath(pathname, link) {
  if (link === "/") return pathname === "/";
  return pathname === link || pathname.startsWith(`${link}/`);
}

export default function Header({ navItems }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // El header está en todas las páginas: al cargar la app se borra lo que versiones anteriores guardaban en localStorage
  useEffect(() => {
    limpiarDatosHeredados();
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return matchHeaderSearchEntries(searchQuery).slice(0, 8);
  }, [searchQuery]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prevOpen) => !prevOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const goToResult = (entry) => {
    if (!entry?.href) return;
    router.push(entry.href);
    setSearchQuery("");
    closeMobileMenu();
  };

  const handleSearchSubmit = () => {
    if (!searchResults.length) return;
    goToResult(searchResults[0]);
  };

  return (
    <header className="sticky top-0 z-50">
      <div className="border-b border-ds-n-200 bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-4 xl:px-8 min-[1440px]:px-20">
          {/* 63/71px + 1px de borde = barra de 64/72px */}
          <div className="flex h-[63px] items-center gap-2 xl:h-[71px] xl:gap-4">
            <Link href="/" className={`flex shrink-0 items-center rounded-md ${FOCUS_RING}`}>
              <img
                className="h-8 w-auto xl:h-10"
                src="/logo-dge.png"
                alt="Protocolo de Actuacion Escolar"
              />
            </Link>

            <nav className="hidden h-full xl:ml-2 xl:flex min-[1440px]:ml-[46px]">
              {navItems.map((item) => {
                const isActive = isActivePath(pathname, item.link);
                return (
                  <Link
                    href={item.link}
                    key={item.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex h-full items-center whitespace-nowrap rounded-md px-4 text-base transition-colors hover:bg-ds-navy-100 hover:text-ds-navy-900 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ds-blue-600 ${
                      isActive
                        ? "font-semibold text-ds-navy-900 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-ds-navy-900"
                        : "font-medium text-ds-n-600"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <HeaderSearch
              className="hidden min-w-[200px] shrink xl:ml-auto xl:block"
              fieldClassName="w-[288px] max-w-full"
              dropdownClassName="right-0 w-[360px]"
            />

            <InstallAppButton variant="header" className="ml-auto xl:ml-0" />

            <button
              type="button"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 xl:hidden ${FOCUS_RING}`}
              aria-label={isMobileMenuOpen ? "Cerrar menu" : "Abrir menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={toggleMobileMenu}
            >
              {isMobileMenuOpen ? (
                <XIcon className="h-6 w-6" />
              ) : (
                <MenuIcon className="h-6 w-6" />
              )}
            </button>
          </div>

          <div
            id="mobile-navigation"
            className={`overflow-hidden transition-all duration-200 xl:hidden ${
              isMobileMenuOpen ? "max-h-[500px] pb-4" : "invisible max-h-0"
            }`}
          >
            {/* El padding deja lugar al anillo de foco, que si no queda recortado por overflow-hidden */}
            <div className="p-1">
              <label className={SEARCH_FIELD}>
                <SearchIcon className="h-5 w-5 shrink-0 text-ds-n-600" />
                <input
                  type="text"
                  placeholder="Buscar títulos..."
                  aria-label="Buscar"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    handleSearchSubmit();
                  }}
                  className={SEARCH_INPUT}
                />
              </label>

              {searchQuery.trim() ? (
                <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-ds-n-200 bg-white">
                  {searchResults.length ? (
                    searchResults.map((result) => (
                      <button
                        key={`mobile-${result.id}`}
                        type="button"
                        onClick={() => goToResult(result)}
                        className="flex w-full items-start justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left transition last:border-b-0 hover:bg-slate-50"
                      >
                        <span className="control-text font-medium text-slate-900">{result.title}</span>
                        <span className="text-xs text-slate-500">{result.subtitle}</span>
                      </button>
                    ))
                  ) : (
                    <p className="supporting-copy px-3 py-2">Sin resultados por título.</p>
                  )}
                </div>
              ) : null}

              <nav className="mt-3 flex flex-col gap-1">
                {navItems.map((item) => {
                  const isActive = isActivePath(pathname, item.link);
                  return (
                    <Link
                      key={item.label}
                      href={item.link}
                      onClick={closeMobileMenu}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-11 items-center rounded-md px-4 text-base transition-colors hover:bg-ds-navy-100 hover:text-ds-navy-900 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ds-blue-600 ${
                        isActive ? "font-semibold text-ds-navy-900" : "font-medium text-ds-n-600"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      </div>

      <TabStripe ejes={ejesNav} onNavigate={closeMobileMenu} className="h-9 xl:h-10" />
    </header>
  );
}
