import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Backup from "@/components/Backup";
import Nav from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OS",
  description: "A minimal personal OS",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <div className="mx-auto max-w-2xl px-6 pb-24">
          <Nav />
          <main>{children}</main>
          <Backup />
        </div>
      </body>
    </html>
  );
}
