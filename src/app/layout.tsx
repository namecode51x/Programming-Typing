import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "codetype_ · mecanografía para programadores",
  description:
    "Practica mecanografía escribiendo código real y aprende a programar por niveles (básico → senior): Python, Luau (Roblox), JavaScript y más. Auto-cierre de comillas y llaves como en un editor, fondo papel cuadriculado y estilo minimalista premium.",
  keywords: [
    "mecanografía",
    "código",
    "typing test",
    "python",
    "luau",
    "roblox",
    "wpm",
    "programación",
  ],
  authors: [{ name: "codetype_" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>{children}</ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
