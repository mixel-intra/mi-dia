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
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  );
}
