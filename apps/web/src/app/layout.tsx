import type { Metadata } from "next";

import {
  Geist,
  Geist_Mono,
} from "next/font/google";

import "./globals.css";

import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/context/ToastContext";

import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable:
    "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono =
  Geist_Mono({
    variable:
      "--font-geist-mono",
    subsets: ["latin"],
  });

export const metadata:
  Metadata = {
    title:
      "DigitalMarket - SaaS para Almacenes",
    description:
      "Plataforma inteligente de administración y ventas para almacenes de barrio",
  };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#030712]">
        <ToastProvider>
          <CartProvider>
            <Navbar />

            {children}

            {/* FOOTER */}
            <footer className="mt-auto border-t border-white/5 py-4 px-6">
              <p className="text-center text-[10px] text-gray-600 tracking-wide">
                © {new Date().getFullYear()} <span className="text-cyan-500/60 font-semibold">DigitalMarket</span>
                {" · "}
                Desarrollado por{" "}
                <a
                  href="https://makinova.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400/70 font-bold hover:text-cyan-400 transition"
                >
                  Makinova Devs
                </a>
              </p>
            </footer>
          </CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}