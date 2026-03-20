import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "GeoTrack — Global Logistics Intelligence",
  description: "Real-time maritime vessel tracking and logistics analytics powered by AIS data",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#050A14] text-slate-200 antialiased overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
