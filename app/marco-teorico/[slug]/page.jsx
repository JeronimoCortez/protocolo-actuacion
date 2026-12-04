import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Header from "../../components/Header";
import DownloadMarcoTeoricoPdfButton from "../../components/DownloadMarcoTeoricoPdfButton";
import PrintSectionButton from "../../components/PrintSectionButton";
import { navItems } from "../../data/home";
import { EjeIcon } from "../../components/brandIcons";
import { getEjeTheme } from "../../components/protocolos/ejeTheme";
import DocumentBand, { MarcoTeoricoMark } from "../../components/marco-teorico/DocumentBand";
import DocumentLayout from "../../components/marco-teorico/DocumentLayout";
import MarkdownContent from "../../components/marco-teorico/MarkdownContent";
import DocumentIndex, { BACK_TO_GENERAL_LINK } from "../../components/marco-teorico/DocumentIndex";
import CompactBar, { MarcoTeoricoFab } from "../../components/marco-teorico/CompactBar";
import { ReadingProvider } from "../../components/marco-teorico/ReadingContext";
import { SearchProvider } from "../../components/marco-teorico/SearchContext";
import { buildIndexTree, findEjeLinks, parseMarcoTeorico } from "../../lib/marcoTeorico";

const ARTICLE_ID = "marco-teorico-eje-content";
const BAND_ID = "marco-teorico-banda";

const MARCO_TEORICO_DIR = path.join(process.cwd(), "app/data/marco-teorico");

async function getMarcoSlugList() {
  const files = await readdir(MARCO_TEORICO_DIR);
  return files
    .filter((fileName) => fileName.endsWith(".md") && fileName !== "index.md")
    .map((fileName) => fileName.replace(/\.md$/i, ""));
}

function sanitizeSlug(rawSlug) {
  return String(rawSlug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
}

function buildDisplayTitle(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

// Sin frontmatter, el título sale del enlace al eje en el índice general ("Eje 11: Comunicación…")
async function getEjeLinkLabel(slug) {
  const indexRaw = await readFile(path.join(MARCO_TEORICO_DIR, "index.md"), "utf8");
  const { blocks } = parseMarcoTeorico(indexRaw);
  return findEjeLinks(blocks).find((eje) => eje.href === `/marco-teorico/${slug}`)?.label ?? null;
}

export async function generateStaticParams() {
  const slugs = await getMarcoSlugList();
  return slugs.map((slug) => ({ slug }));
}

export default async function MarcoTeoricoEjePage({ params }) {
  const resolvedParams = await params;
  const slug = sanitizeSlug(resolvedParams?.slug);
  if (!slug) notFound();

  const availableSlugs = await getMarcoSlugList();
  if (!availableSlugs.includes(slug)) notFound();

  const markdownPath = path.join(MARCO_TEORICO_DIR, `${slug}.md`);
  const markdownRaw = await readFile(markdownPath, "utf8");
  const { metadata, blocks } = parseMarcoTeorico(markdownRaw);
  const pageTitle = metadata.title ?? (await getEjeLinkLabel(slug)) ?? buildDisplayTitle(slug);
  const ejeNumero = slug.match(/^eje-(\d+)-/)?.[1] ?? null;
  const indexTree = buildIndexTree(blocks);
  const headingIds = blocks.filter((block) => block.type === "heading").map((block) => block.id);
  const pdfFilename = `marco-teorico-${slug}.pdf`;

  return (
    <>
      <Header navItems={navItems} />
      <main data-print-document="" className="w-full bg-ds-navy-50">
        <ReadingProvider headingIds={headingIds} articleId={ARTICLE_ID} bandId={BAND_ID}>
          <SearchProvider blocks={blocks}>
            <DocumentBand
              id={BAND_ID}
              breadcrumbs={[
                { label: "Marco Teórico", href: "/marco-teorico" },
                { label: ejeNumero ? `Eje ${ejeNumero}` : pageTitle },
              ]}
              mark={
                ejeNumero ? (
                  <EjeIcon numero={ejeNumero} className="h-12 w-12 md:h-16 md:w-16" />
                ) : (
                  <MarcoTeoricoMark className="h-10 w-10 md:h-12 md:w-12" />
                )
              }
              kicker="Marco Teórico por eje"
              title={pageTitle}
              description={metadata.description ?? "Desarrollo conceptual del eje seleccionado."}
              accentColor={ejeNumero ? getEjeTheme(ejeNumero).color : null}
            />

            <CompactBar
              title={ejeNumero ? `Eje ${ejeNumero}` : pageTitle}
              mark={ejeNumero ? <EjeIcon numero={ejeNumero} className="h-8 w-8" /> : <MarcoTeoricoMark small />}
              tree={indexTree}
              blocks={blocks}
              pdfTitle={pageTitle}
              pdfFilename={pdfFilename}
              printSectionId={ARTICLE_ID}
              printLabel="Imprimir Marco Teórico"
              footerLink={BACK_TO_GENERAL_LINK}
            />

            <DocumentLayout
              articleId={ARTICLE_ID}
              index={<DocumentIndex tree={indexTree} footerLink={BACK_TO_GENERAL_LINK} />}
              printTitle={pageTitle}
              backLink={
                <Link
                  href="/marco-teorico"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-[15px] font-bold text-ds-navy-900 underline-offset-4 hover:underline focus-visible:shadow-ds-focus focus-visible:outline-none"
                >
                  <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
                  Volver a Marco Teórico General
                </Link>
              }
              actions={
                <>
                  <DownloadMarcoTeoricoPdfButton blocks={blocks} title={pageTitle} filename={pdfFilename} />
                  <PrintSectionButton sectionId={ARTICLE_ID} title={pageTitle} label="Imprimir Marco Teórico" />
                </>
              }
            >
              <MarkdownContent blocks={blocks} />
            </DocumentLayout>
            <MarcoTeoricoFab />
          </SearchProvider>
        </ReadingProvider>
      </main>
    </>
  );
}
