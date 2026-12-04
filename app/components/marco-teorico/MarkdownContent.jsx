"use client";

import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EjeIcon } from "../brandIcons";
import { getEjeTheme } from "../protocolos/ejeTheme";
import { splitHeadingNumber, stripInlineMarkdown } from "../../lib/marcoTeorico";
import { leafKey, tokenizeInline } from "../../lib/documentSearch";
import CopyAnchorButton from "./CopyAnchorButton";
import { useDocumentSearch } from "./SearchContext";

// Medida de lectura: 65–75 caracteres por línea a 17px
const PROSE_WIDTH = "max-w-[640px]";
const SCROLL_MARGIN = "scroll-mt-[calc(var(--header-h)+80px)]";
const BODY_TEXT = "text-[17px] leading-7 text-ds-n-900";

// Pinta una hoja de texto con sus coincidencias como <mark>; la actual suma contorno navy (no solo color)
function renderLeaf(text, key, highlight) {
  const leafMatches = highlight?.byLeaf.get(key);
  if (!leafMatches) return text;

  const parts = [];
  let lastIndex = 0;
  leafMatches.forEach((match) => {
    if (match.start > lastIndex) parts.push(text.slice(lastIndex, match.start));
    const isCurrent = match.index === highlight.currentIndex;
    parts.push(
      <mark
        key={match.index}
        data-match-index={match.index}
        className={`rounded-sm bg-ds-amber-400 text-ds-navy-900 box-decoration-clone ${
          isCurrent ? "outline outline-2 outline-offset-0 outline-ds-navy-900" : ""
        }`}
      >
        {text.slice(match.start, match.end)}
      </mark>
    );
    lastIndex = match.end;
  });
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

// Markdown en línea (negritas y enlaces). `fieldKey` identifica el campo para ubicar sus coincidencias.
export function renderInlineMarkdown(text, fieldKey = null, highlight = null) {
  let leafIndex = 0;
  const leaf = (value) => {
    const key = fieldKey ? leafKey(fieldKey[0], fieldKey[1], leafIndex) : null;
    leafIndex += 1;
    return key ? renderLeaf(value, key, highlight) : value;
  };
  const renderToken = (token, index) =>
    token.kind === "strong" ? (
      <strong key={index} className="font-semibold">
        {leaf(token.text)}
      </strong>
    ) : (
      <Fragment key={index}>{leaf(token.text)}</Fragment>
    );

  return tokenizeInline(text).map((token, index) =>
    token.kind === "link" ? (
      <a
        key={index}
        href={token.href}
        className="rounded-sm text-ds-blue-600 underline underline-offset-2 hover:decoration-2 focus-visible:shadow-ds-focus focus-visible:outline-none"
      >
        {token.children.map(renderToken)}
      </a>
    ) : (
      renderToken(token, index)
    )
  );
}

function PartHeading({ block, blockIndex, highlight }) {
  return (
    <div className={`mt-16 mb-8 first:mt-0 ${PROSE_WIDTH}`}>
      <div aria-hidden="true" className="h-1.5 w-[52px] rounded-[3px] bg-ds-amber-400 print:hidden" />
      <h2
        id={block.id}
        className={`mt-3 text-[28px] font-bold leading-9 text-ds-navy-900 md:text-[34px] md:leading-[42px] ${SCROLL_MARGIN}`}
      >
        {renderInlineMarkdown(block.text, [blockIndex, "title"], highlight)}
      </h2>
    </div>
  );
}

function SectionHeading({ block, blockIndex, highlight }) {
  const { number, title } = splitHeadingNumber(block.text);
  return (
    <div className={`group/heading relative mt-14 mb-6 flex items-start gap-2 border-b border-ds-n-200 pb-3 first:mt-0 ${PROSE_WIDTH}`}>
      <h2
        id={block.id}
        className={`min-w-0 flex-1 break-words text-[22px] font-bold leading-[30px] text-ds-navy-900 md:text-[26px] md:leading-[34px] ${SCROLL_MARGIN}`}
      >
        {number ? <span className="text-ds-n-600">{renderInlineMarkdown(number, [blockIndex, "num"], highlight)} </span> : null}
        {renderInlineMarkdown(title, [blockIndex, "title"], highlight)}
      </h2>
      <CopyAnchorButton
        targetId={block.id}
        headingText={stripInlineMarkdown(block.text)}
        className="-mt-[7px] md:-mt-[5px] xl:absolute xl:-left-[52px] xl:-top-[5px] xl:mt-0"
      />
    </div>
  );
}

function SubsectionHeading({ block, blockIndex, highlight }) {
  return (
    <div className={`group/heading relative mt-10 mb-5 flex items-start gap-2 first:mt-0 ${PROSE_WIDTH}`}>
      <h3
        id={block.id}
        className={`min-w-0 flex-1 break-words border-l-4 border-ds-navy-900 pl-3 text-lg font-semibold leading-[26px] text-ds-navy-900 md:text-[20px] md:leading-7 ${SCROLL_MARGIN}`}
      >
        {renderInlineMarkdown(block.text, [blockIndex, "title"], highlight)}
      </h3>
      <CopyAnchorButton
        targetId={block.id}
        headingText={stripInlineMarkdown(block.text)}
        className="-mt-[9px] md:-mt-2 xl:absolute xl:-left-[52px] xl:-top-2 xl:mt-0"
      />
    </div>
  );
}

function EjeLinkList({ ejes, blockIndex, highlight }) {
  return (
    <ul className={`mt-6 divide-y divide-ds-n-200 overflow-hidden rounded-lg border border-ds-n-200 bg-white ${PROSE_WIDTH}`}>
      {ejes.map((eje, index) => (
        <li key={eje.href}>
          <Link
            href={eje.href}
            className="flex min-h-[60px] items-center gap-3 px-4 py-3 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)] focus-visible:outline-none motion-reduce:transition-none"
          >
            <EjeIcon numero={eje.numero} className="h-9 w-9" data-print-hide="" />
            <span className="min-w-0 flex-1 text-base font-semibold leading-6 text-ds-navy-900 md:text-[17px]">
              <span className="font-bold" style={{ color: getEjeTheme(eje.numero).label }}>
                {renderInlineMarkdown(eje.prefix, [blockIndex, `eje${index}p`], highlight)}
              </span>{" "}
              {renderInlineMarkdown(eje.name, [blockIndex, `eje${index}n`], highlight)}
            </span>
            <ArrowRight size={20} strokeWidth={2} aria-hidden="true" data-print-hide="" className="shrink-0 text-ds-navy-900" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function List({ block, blockIndex, highlight }) {
  if (block.kind === "ejes") return <EjeLinkList ejes={block.ejes} blockIndex={blockIndex} highlight={highlight} />;

  if (block.kind === "principles") {
    return (
      <ul className={`mt-6 space-y-3 rounded-r-lg border-l-4 border-ds-navy-900 bg-ds-navy-100 px-5 py-4 md:px-6 ${BODY_TEXT} ${PROSE_WIDTH}`}>
        {block.items.map((item, itemIndex) => (
          <li
            key={itemIndex}
            className="relative pl-5 before:absolute before:left-0 before:top-[11px] before:h-1.5 before:w-1.5 before:bg-ds-navy-900 [&_strong]:text-ds-navy-900"
          >
            {renderInlineMarkdown(item, [blockIndex, `li${itemIndex}`], highlight)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={`mt-4 list-disc space-y-2 pl-6 marker:text-ds-navy-900 ${BODY_TEXT} ${PROSE_WIDTH}`}>
      {block.items.map((item, itemIndex) => (
        <li key={itemIndex} className="pl-1">
          {renderInlineMarkdown(item, [blockIndex, `li${itemIndex}`], highlight)}
        </li>
      ))}
    </ul>
  );
}

// Desktop/tablet: tabla con cabecera navy-100 y filas alternas. Mobile (<768px): cada fila es una tarjeta;
// los roles explícitos conservan la semántica de tabla aunque cambie el display.
function Table({ block, blockIndex, caption, highlight }) {
  const headerLabel = block.headers.map(stripInlineMarkdown).join(" · ");
  return (
    <div className="mt-6 md:overflow-x-auto md:rounded-lg md:border md:border-ds-n-200 md:bg-white">
      <p
        aria-hidden="true"
        data-print-hide=""
        className="rounded-t-lg bg-ds-navy-100 px-4 py-2.5 text-[13px] font-bold uppercase leading-5 tracking-[0.08em] text-ds-n-700 md:hidden"
      >
        {headerLabel}
      </p>
      <table role="table" className="w-full border-collapse text-left table-cards:block">
        <caption data-print-hide="" className="sr-only">
          {caption || headerLabel}
        </caption>
        <thead role="rowgroup" className="bg-ds-navy-100 table-cards:sr-only">
          <tr role="row">
            {block.headers.map((header, headerIndex) => (
              <th
                key={headerIndex}
                role="columnheader"
                scope="col"
                className="px-4 py-3 text-[13px] font-bold uppercase leading-5 tracking-[0.08em] text-ds-n-700"
              >
                {renderInlineMarkdown(header, [blockIndex, `th${headerIndex}`], highlight)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="table-cards:mt-2 table-cards:block table-cards:space-y-2">
          {block.rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              role="row"
              className="align-top even:bg-ds-navy-50 table-cards:block table-cards:rounded-lg table-cards:border table-cards:border-ds-n-200 table-cards:bg-white table-cards:px-4 table-cards:py-3 md:border-t md:border-ds-n-200"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  role="cell"
                  className="px-4 py-3 text-base leading-6 text-ds-n-900 first:font-semibold first:text-ds-navy-900 table-cards:block table-cards:p-0 md:border-l md:border-ds-n-200 md:first:w-[33%] md:first:border-l-0"
                >
                  {renderInlineMarkdown(cell, [blockIndex, `td${rowIndex}-${cellIndex}`], highlight)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Artículo del documento. Se renderiza en el servidor igual que antes (sin búsqueda activa) y en el cliente
// vuelve a pintarse con las coincidencias, sin tocar el DOM a mano.
export default function MarkdownContent({ blocks }) {
  const { results, currentIndex } = useDocumentSearch();
  const highlight = results ? { byLeaf: results.byLeaf, currentIndex } : null;
  let lastHeadingText = "";

  return blocks.map((block, index) => {
    const props = { block, blockIndex: index, highlight };

    if (block.type === "heading") {
      lastHeadingText = stripInlineMarkdown(block.text);
      if (block.level === 1) return <PartHeading key={block.id} {...props} />;
      if (block.level === 2) return <SectionHeading key={block.id} {...props} />;
      return <SubsectionHeading key={block.id} {...props} />;
    }

    if (block.type === "paragraph") {
      return (
        <p key={`p-${index}`} className={`mt-4 first:mt-0 ${BODY_TEXT} ${PROSE_WIDTH}`}>
          {renderInlineMarkdown(block.text, [index, "p"], highlight)}
        </p>
      );
    }

    if (block.type === "list") return <List key={`ul-${index}`} {...props} />;

    if (block.type === "table") return <Table key={`table-${index}`} {...props} caption={lastHeadingText} />;

    return null;
  });
}
