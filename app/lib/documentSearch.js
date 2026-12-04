// Búsqueda dentro del Marco Teórico. Trabaja sobre los bloques parseados (no sobre el DOM): el render usa
// la misma segmentación (tokenizeInline + blockFields), así cada coincidencia se pinta como <mark> en React.

import { splitHeadingNumber } from "./marcoTeorico";

export const MIN_QUERY_LENGTH = 2;

const LINK_REGEX = /\[([^\]]+)\]\(([^)]+)\)/g;
const STRONG_REGEX = /\*\*(.+?)\*\*/g;
const COMBINING_MARKS = /[̀-ͯ]/g;

function splitStrong(input) {
  const tokens = [];
  let lastIndex = 0;
  for (const match of input.matchAll(STRONG_REGEX)) {
    if (match.index > lastIndex) tokens.push({ kind: "text", text: input.slice(lastIndex, match.index) });
    tokens.push({ kind: "strong", text: match[1] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < input.length) tokens.push({ kind: "text", text: input.slice(lastIndex) });
  return tokens;
}

// Markdown en línea → [{ kind: "text" | "strong", text } | { kind: "link", href, children }]
export function tokenizeInline(text) {
  const input = String(text ?? "");
  const tokens = [];
  let lastIndex = 0;
  for (const match of input.matchAll(LINK_REGEX)) {
    if (match.index > lastIndex) tokens.push(...splitStrong(input.slice(lastIndex, match.index)));
    tokens.push({ kind: "link", href: match[2], children: splitStrong(match[1]) });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < input.length) tokens.push(...splitStrong(input.slice(lastIndex)));
  return tokens;
}

// Hojas de texto en orden de lectura (el texto de los enlaces sí, sus href no)
function inlineLeaves(text) {
  return tokenizeInline(text).flatMap((token) => (token.kind === "link" ? token.children : [token])).map((token) => token.text);
}

// Campos de texto visibles de cada bloque, con la misma clave que usa el render
export function blockFields(block) {
  if (block.type === "heading") {
    if (block.level === 2) {
      const { number, title } = splitHeadingNumber(block.text);
      return number ? [{ key: "num", text: number }, { key: "title", text: title }] : [{ key: "title", text: block.text }];
    }
    return [{ key: "title", text: block.text }];
  }
  if (block.type === "paragraph") return [{ key: "p", text: block.text }];
  if (block.type === "list") {
    if (block.kind === "ejes") {
      return block.ejes.flatMap((eje, index) => [
        { key: `eje${index}p`, text: eje.prefix },
        { key: `eje${index}n`, text: eje.name },
      ]);
    }
    return block.items.map((item, index) => ({ key: `li${index}`, text: item }));
  }
  if (block.type === "table") {
    return [
      ...block.headers.map((header, column) => ({ key: `th${column}`, text: header })),
      ...block.rows.flatMap((row, rowIndex) => row.map((cell, column) => ({ key: `td${rowIndex}-${column}`, text: cell }))),
    ];
  }
  return [];
}

export function leafKey(blockIndex, fieldKey, leafIndex) {
  return `${blockIndex}|${fieldKey}|${leafIndex}`;
}

// Minúsculas y sin acentos, carácter por carácter, guardando a qué índice original corresponde cada uno
function normalizeWithMap(text) {
  let normalized = "";
  const map = [];
  for (let index = 0; index < text.length; index += 1) {
    const piece = text[index].normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
    for (const char of piece) {
      normalized += char;
      map.push(index);
    }
  }
  return { normalized, map };
}

export function normalizeQuery(query) {
  return String(query ?? "")
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Coincidencias en orden de documento. Cada una sabe en qué hoja está, su sección (h2, o la Parte si
// aparece antes de la primera sección) y el título más profundo que la contiene (para el índice).
export function searchDocument(blocks, rawQuery) {
  const query = normalizeQuery(rawQuery);
  if (query.length < MIN_QUERY_LENGTH) return null;

  const matches = [];
  const byLeaf = new Map();
  const sections = [];
  const sectionsById = new Map();
  let currentSection = null;
  let currentHeadingId = null;

  blocks.forEach((block, blockIndex) => {
    if (block.type === "heading") {
      currentHeadingId = block.id;
      if (block.level <= 2) currentSection = { id: block.id, text: block.text };
    }

    blockFields(block).forEach((field) => {
      inlineLeaves(field.text).forEach((leaf, leafIndex) => {
        const { normalized, map } = normalizeWithMap(leaf);
        let position = normalized.indexOf(query);
        while (position !== -1) {
          const match = {
            index: matches.length,
            key: leafKey(blockIndex, field.key, leafIndex),
            start: map[position],
            end: map[position + query.length - 1] + 1,
            sectionId: currentSection?.id ?? null,
            headingId: currentHeadingId,
          };
          matches.push(match);
          if (!byLeaf.has(match.key)) byLeaf.set(match.key, []);
          byLeaf.get(match.key).push(match);

          if (currentSection) {
            let section = sectionsById.get(currentSection.id);
            if (!section) {
              section = { id: currentSection.id, text: currentSection.text, count: 0, firstIndex: match.index };
              sectionsById.set(section.id, section);
              sections.push(section);
            }
            section.count += 1;
          }
          position = normalized.indexOf(query, position + query.length);
        }
      });
    });
  });

  const countsByHeading = new Map();
  matches.forEach((match) => {
    if (match.headingId) countsByHeading.set(match.headingId, (countsByHeading.get(match.headingId) ?? 0) + 1);
  });

  return { query, matches, byLeaf, sections, countsByHeading };
}
