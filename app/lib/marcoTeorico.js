// Parser del Marco Teórico (Markdown acotado: encabezados h1–h3, párrafos, listas "- " y tablas).
// Lo usan /marco-teorico y /marco-teorico/[slug]; el render vive en components/marco-teorico/MarkdownContent.

const WORDS_PER_MINUTE = 200;
const EJE_HREF_REGEX = /^\/marco-teorico\/eje-(\d+)-/;
const LINK_REGEX = /\[([^\]]+)\]\(([^)]+)\)/g;

export function parseFrontmatter(markdown) {
  const frontmatterMatch = markdown.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/);

  if (!frontmatterMatch) {
    return { metadata: {}, content: markdown.replace(/^﻿/, "") };
  }

  const metadata = {};
  const frontmatter = frontmatterMatch[1];

  frontmatter.split(/\r?\n/).forEach((line) => {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) return;

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^"(.*)"$/, "$1");

    metadata[key] = value;
  });

  return {
    metadata,
    content: markdown.slice(frontmatterMatch[0].length),
  };
}

export function splitTableRow(row) {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

// Texto plano de una línea con Markdown en línea (enlaces y negritas)
export function stripInlineMarkdown(text) {
  return String(text ?? "")
    .replace(LINK_REGEX, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

// Ancla legible: sin acentos, minúsculas y guiones ("3.1. Marco Normativo" → "3-1-marco-normativo")
export function slugifyHeading(text) {
  return stripInlineMarkdown(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Número inicial de una sección ("1. Propósito…" → { number: "1.", title: "Propósito…" })
export function splitHeadingNumber(text) {
  const match = String(text ?? "").match(/^(\d+(?:\.\d+)*\.?)\s+(.+)$/);
  return match ? { number: match[1], title: match[2] } : { number: null, title: text };
}

// Lista de ejes: todos los ítems son un único enlace a /marco-teorico/eje-N-…
function parseEjeLinkItem(item) {
  const match = item.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (!match) return null;
  const [, label, href] = match;
  const numero = href.match(EJE_HREF_REGEX)?.[1];
  if (!numero) return null;
  const separatorIndex = label.indexOf(":");
  return {
    numero,
    href,
    label,
    prefix: separatorIndex === -1 ? `Eje ${numero}:` : label.slice(0, separatorIndex + 1).trim(),
    name: separatorIndex === -1 ? label : label.slice(separatorIndex + 1).trim(),
  };
}

function classifyList(items) {
  const ejeLinks = items.map(parseEjeLinkItem);
  if (ejeLinks.every(Boolean)) return { kind: "ejes", ejes: ejeLinks };
  if (items.every((item) => item.startsWith("**"))) return { kind: "principles" };
  return { kind: "bullets" };
}

export function parseMarkdownBlocks(markdown) {
  const lines = markdown.split(/\r?\n/);
  const blocks = [];
  const usedIds = new Map();
  let index = 0;

  function uniqueId(text) {
    const base = slugifyHeading(text) || "seccion";
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  }

  while (index < lines.length) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
      const text = headingMatch[2].trim();
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        text,
        id: uniqueId(text),
      });
      index += 1;
      continue;
    }

    if (line.startsWith("|")) {
      const tableLines = [];

      while (index < lines.length && lines[index].trim().startsWith("|")) {
        tableLines.push(lines[index].trim());
        index += 1;
      }

      const [headerLine, separatorLine, ...bodyLines] = tableLines;
      const isSeparator = separatorLine ? /^[:\-\s|]+$/.test(separatorLine) : false;
      const rows = isSeparator ? bodyLines : tableLines.slice(1);

      blocks.push({
        type: "table",
        headers: splitTableRow(headerLine),
        rows: rows.map(splitTableRow),
      });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];

      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, "").trim());
        index += 1;
      }

      blocks.push({ type: "list", items, ...classifyList(items) });
      continue;
    }

    const paragraphLines = [];

    while (index < lines.length) {
      const current = lines[index].trim();
      if (!current) break;
      if (/^#{1,3}\s+/.test(current) || /^[-*]\s+/.test(current) || current.startsWith("|")) break;
      paragraphLines.push(current);
      index += 1;
    }

    blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
  }

  return blocks;
}

// Árbol de encabezados: [{ id, text, level, children }]
export function buildDocumentOutline(blocks) {
  const outline = [];
  const stack = [];

  blocks
    .filter((block) => block.type === "heading")
    .forEach((block) => {
      const node = { id: block.id, text: stripInlineMarkdown(block.text), level: block.level, children: [] };
      while (stack.length && stack[stack.length - 1].level >= node.level) stack.pop();
      (stack.length ? stack[stack.length - 1].children : outline).push(node);
      stack.push(node);
    });

  return outline;
}

function countWords(text) {
  return stripInlineMarkdown(text).split(/\s+/).filter(Boolean).length;
}

export function getDocumentStats(blocks) {
  let words = 0;
  let sections = 0;
  let normas = 0;

  blocks.forEach((block) => {
    if (block.type === "heading") {
      words += countWords(block.text);
      if (block.level === 2) sections += 1;
    } else if (block.type === "paragraph") {
      words += countWords(block.text);
    } else if (block.type === "list") {
      block.items.forEach((item) => {
        words += countWords(item);
      });
    } else if (block.type === "table") {
      normas += block.rows.length;
      [block.headers, ...block.rows].forEach((row) => {
        row.forEach((cell) => {
          words += countWords(cell);
        });
      });
    }
  });

  return {
    words,
    readingMinutes: Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
    sections,
    normas,
  };
}

export function parseMarcoTeorico(markdownRaw) {
  const { metadata, content } = parseFrontmatter(markdownRaw);
  const blocks = parseMarkdownBlocks(content);
  return {
    metadata,
    blocks,
    outline: buildDocumentOutline(blocks),
    stats: getDocumentStats(blocks),
  };
}

// Enlaces a ejes declarados en un documento (p. ej. la lista de la sección 5 del index)
export function findEjeLinks(blocks) {
  return blocks.filter((block) => block.type === "list" && block.kind === "ejes").flatMap((block) => block.ejes);
}

// Árbol del índice: el outline más, como hijos de la sección que los contiene, los enlaces a ejes
// ({ id: href, text, level, href, ejeNumero, children: [] }); esas filas navegan a otra página.
export function buildIndexTree(blocks) {
  const outline = buildDocumentOutline(blocks);
  const nodesById = new Map();
  const collect = (nodes) =>
    nodes.forEach((node) => {
      nodesById.set(node.id, node);
      collect(node.children);
    });
  collect(outline);

  let currentHeading = null;
  blocks.forEach((block) => {
    if (block.type === "heading") {
      currentHeading = nodesById.get(block.id) ?? null;
      return;
    }
    if (block.type !== "list" || block.kind !== "ejes" || !currentHeading) return;
    block.ejes.forEach((eje) => {
      currentHeading.children.push({
        id: eje.href,
        text: eje.label,
        level: currentHeading.level + 1,
        href: eje.href,
        ejeNumero: eje.numero,
        children: [],
      });
    });
  });

  return outline;
}
