"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Sobre navy el azul de foco no contrasta: el anillo del footer es blanco.
const FOOTER_FOCUS_RING =
  "rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function isActivePath(pathname, link) {
  if (link === "/") return pathname === "/";
  return pathname === link || pathname.startsWith(`${link}/`);
}

export default function FooterNav({ navItems }) {
  const pathname = usePathname() ?? "/";

  return (
    <nav aria-label="Navegación del pie">
      <ul className="flex flex-col items-start">
        {navItems.map((item) => {
          const isActive = isActivePath(pathname, item.link);
          return (
            <li key={item.label}>
              <Link
                href={item.link}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-11 items-center text-base leading-6 underline-offset-4 transition-colors hover:text-white hover:underline md:min-h-[34px] ${FOOTER_FOCUS_RING} ${
                  isActive ? "font-semibold text-white" : "font-medium text-ds-n-300"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
