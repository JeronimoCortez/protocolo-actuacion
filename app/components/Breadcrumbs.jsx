import Link from "next/link";
import { ChevronRight, House } from "lucide-react";

// Migas de pan sobre la banda navy. `items`: [{ label, href? }]; el último es la página actual.
export default function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Migas de pan">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-sm text-sm font-medium leading-[18px] text-ds-n-300 hover:underline focus-visible:shadow-ds-focus focus-visible:outline-none md:text-[15px] md:leading-5"
          >
            <House size={18} strokeWidth={2} aria-hidden="true" />
            Inicio
          </Link>
        </li>
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          return [
            <li key={`sep-${item.label}`} aria-hidden="true" className="text-ds-n-300">
              <ChevronRight size={16} strokeWidth={2} />
            </li>,
            <li
              key={item.label}
              aria-current={isCurrent ? "page" : undefined}
              className={isCurrent ? "text-sm font-bold leading-[18px] text-white md:text-[15px] md:leading-5" : undefined}
            >
              {isCurrent || !item.href ? (
                item.label
              ) : (
                <Link
                  href={item.href}
                  className="rounded-sm text-sm font-medium leading-[18px] text-ds-n-300 hover:underline focus-visible:shadow-ds-focus focus-visible:outline-none md:text-[15px] md:leading-5"
                >
                  {item.label}
                </Link>
              )}
            </li>,
          ];
        })}
      </ol>
    </nav>
  );
}
