import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SIMPOTDES - Sistem Informasi Pemetaan Potensi Desa",
  description:
    "Aplikasi pemetaan potensi desa wilayah Pulau Lombok berbasis web dengan visualisasi peta interaktif (Choropleth Map)",
  keywords: [
    "pemetaan desa",
    "potensi desa",
    "lombok",
    "NTB",
    "IDM",
    "choropleth map",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
