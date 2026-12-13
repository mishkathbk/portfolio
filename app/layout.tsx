import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "@fontsource/caveat/500.css";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "Mishkath — Full Stack Developer in Dubai",
  description:
    "Portfolio of Mishkath B K, a full stack developer in Dubai building ERP platforms, e-commerce and animated web apps with React, Next.js and NestJS.",
};

export const viewport: Viewport = {
  themeColor: "#08040f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* start downloading the 3D model right away instead of after the JS loads */}
        <link rel="preload" href="/models/mishkath.glb" as="fetch" type="model/gltf-binary" crossOrigin="anonymous" />
      </head>
      <body className="grain" suppressHydrationWarning>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
