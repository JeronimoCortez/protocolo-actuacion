import HeaderSearch from "./HeaderSearch";

// Banda azul de la home: 296px (título de 4 líneas + buscador) por debajo de xl y 300px desde xl.
// Sin z-index propio para que el desplegable del buscador quede por encima de ActionsSection (z-10).
export default function HeroSection() {
  return (
    <section className="bg-ds-navy-900" aria-label="Presentacion">
      <div className="mx-auto h-[296px] w-full max-w-[1440px] px-4 pt-6 md:px-10 xl:h-[300px] xl:px-20 xl:pt-14">
        <h1 className="max-w-[340px] text-balance text-[28px] font-bold leading-[34px] text-white xl:max-w-none xl:text-[36px] xl:leading-[44px]">
          {/* Desde xl el corte va después de "emergentes", como en el diseño */}
          <span className="xl:block">Protocolo de Actuación ante situaciones emergentes</span> en el ámbito escolar
        </h1>

        {/* En desktop el buscador está en el header */}
        <HeaderSearch
          size="lg"
          ariaLabel="Buscar títulos"
          className="z-30 mt-8 xl:hidden"
          fieldClassName="w-full"
          dropdownClassName="inset-x-0"
        />
      </div>
    </section>
  );
}
