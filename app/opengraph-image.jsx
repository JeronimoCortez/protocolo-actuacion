import { ImageResponse } from "next/og";

// Vista previa al compartir el link (WhatsApp, X, etc.): franja de 11 colores del sitio, título y descripción.
export const alt = "Protocolo de Actuación Escolar - DAE · DGE Mendoza";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Mismos colores que la franja del encabezado y del PDF (lib/protocolPdf.js)
const STRIPE_COLORS = ["#BC4849", "#A6C95A", "#6A984D", "#396741", "#2E55A3", "#3868AB", "#68A3D9", "#A1D9F4", "#524495", "#6767AD", "#B4ADD6"];
const NAVY = "#272B5A";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#FFFFFF" }}>
        <div style={{ display: "flex", width: "100%", height: 24 }}>
          {STRIPE_COLORS.map((color) => (
            <div key={color} style={{ flex: 1, height: "100%", background: color }} />
          ))}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 90px" }}>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 2, color: "#4A5168", textTransform: "uppercase" }}>
            DGE Mendoza · DAE
          </div>
          <div style={{ marginTop: 20, fontSize: 76, fontWeight: 700, lineHeight: 1.1, color: NAVY }}>
            Protocolo de Actuación Escolar
          </div>
          <div style={{ marginTop: 28, fontSize: 34, lineHeight: 1.35, color: "#4A5168", maxWidth: 960 }}>
            Sistema integral de actuación ante situaciones emergentes en el ámbito escolar.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
