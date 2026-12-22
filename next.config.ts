import type { NextConfig } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// Deploy dual:
//  - Local / sandbox  → `standalone` (sin cambios, igual que siempre)
//  - GitHub Actions   → `output: "export"` (sitio estático para GitHub Pages)
//
// El build de CI define STATIC_EXPORT=1 y NEXT_PUBLIC_BASE_PATH=/Programming-Typing
// (Pages de proyecto se sirve bajo /<repo>/), así que en local no afecta nada.
// ─────────────────────────────────────────────────────────────────────────────

const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        basePath,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        output: "standalone",
      }),
  // El panel de preview sirve la app desde *.space-z.ai (iframe cross-origin).
  // Sin esto, Next.js avisa — y en futuras versiones bloquearía los assets
  // /_next/* → página visible pero SIN hidratar (no clickea ni teclea).
  // Nota: el wildcard *.space-z.ai solo cubre SUBDOMINIOS, no el apex, así
  // que se lista también el dominio raíz.
  allowedDevOrigins: ['*.space-z.ai', 'space-z.ai'],
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
