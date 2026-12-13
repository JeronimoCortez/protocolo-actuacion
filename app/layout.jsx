import "./globals.css";
import Footer from "./components/Footer";

const TITLE = "Protocolo de Actuación Escolar - DAE";
const DESCRIPTION = "Sistema integral de actuación ante situaciones emergentes en el ámbito escolar.";

// URL pública para las imágenes de vista previa (og:image). En Vercel se toma del dominio de producción.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  // La imagen sale de app/opengraph-image.jsx y Next la agrega sola
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "es_AR",
    siteName: "Protocolo DAE",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Protocolo DAE",
    statusBarStyle: "default",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        {children}
        <Footer />
      </body>
    </html>
  );
}
