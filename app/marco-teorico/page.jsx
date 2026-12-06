import { readFile } from "node:fs/promises";
import path from "node:path";
import Header from "../components/Header";
import DownloadMarcoTeoricoPdfButton from "../components/DownloadMarcoTeoricoPdfButton";
import PrintSectionButton from "../components/PrintSectionButton";
import { navItems } from "../data/home";
import PageHeroBand from "../components/PageHeroBand";
import { MarcoTeoricoMark } from "../components/marco-teorico/MarcoTeoricoMark";
import DocumentLayout from "../components/marco-teorico/DocumentLayout";
import MarkdownContent from "../components/marco-teorico/MarkdownContent";
import DocumentIndex from "../components/marco-teorico/DocumentIndex";
import CompactBar, { MarcoTeoricoFab } from "../components/marco-teorico/CompactBar";
import { ReadingProvider } from "../components/marco-teorico/ReadingContext";
import { SearchProvider } from "../components/marco-teorico/SearchContext";
import { buildIndexTree, parseMarcoTeorico } from "../lib/marcoTeorico";

const ARTICLE_ID = "marco-teorico-general-content";
const BAND_ID = "marco-teorico-banda";
const SEARCH_SUGGESTIONS = ["trayectorias", "corresponsabilidad", "discapacidad"];

export default async function MarcoTeoricoPage() {
  const markdownPath = path.join(process.cwd(), "app/data/marco-teorico/index.md");
  const markdownRaw = await readFile(markdownPath, "utf8");
  const { metadata, blocks } = parseMarcoTeorico(markdownRaw);
  const documentTitle = metadata.title ?? "Marco Teórico General";
  const indexTree = buildIndexTree(blocks);
  const headingIds = blocks.filter((block) => block.type === "heading").map((block) => block.id);

  return (
    <>
      <Header navItems={navItems} />
      <main id="marco-teorico-main" data-print-document="" className="w-full bg-ds-navy-50">
        <ReadingProvider headingIds={headingIds} articleId={ARTICLE_ID} bandId={BAND_ID}>
          <SearchProvider blocks={blocks}>
            <PageHeroBand
              className="print:hidden"
              id={BAND_ID}
              breadcrumbs={[{ label: "Marco Teórico" }]}
              title="Marco Teórico"
              description={
                metadata.description ??
                "Muestra cada uno de los marcos teóricos y conceptuales utilizados para el desarrollo del protocolo."
              }
            />

            <CompactBar
              title="Marco Teórico"
              mark={<MarcoTeoricoMark small />}
              tree={indexTree}
              blocks={blocks}
              pdfTitle={documentTitle}
              pdfFilename="marco-teorico-general.pdf"
              printSectionId={ARTICLE_ID}
              printLabel="Imprimir Marco Teórico General"
            />

            <DocumentLayout
              articleId={ARTICLE_ID}
              index={<DocumentIndex tree={indexTree} />}
              searchSuggestions={SEARCH_SUGGESTIONS}
              printTitle={documentTitle}
              actions={
                <>
                  <DownloadMarcoTeoricoPdfButton blocks={blocks} title={documentTitle} filename="marco-teorico-general.pdf" />
                  <PrintSectionButton
                    sectionId={ARTICLE_ID}
                    title={documentTitle}
                    label="Imprimir Marco Teórico General"
                  />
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
