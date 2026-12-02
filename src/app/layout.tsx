import type { Metadata, Viewport } from "next";
import "../../design/tokens.css";
import "./base.css";

export const metadata: Metadata = {
  title: "Mi día",
  description: "Tablero personal de pendientes de intra.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // El tablero escribe el cielo de la hora en <html> antes de hidratar (src/app/page.tsx).
    <html lang="es-MX" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
