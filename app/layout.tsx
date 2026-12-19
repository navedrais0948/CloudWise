import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { WorkloadProvider } from "@/components/WorkloadProvider";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CloudWise – Cloud Service Model and Cost Advisor",
  description:
    "Interactive cloud architecture advisor, cost comparator, and elasticity simulator for ABES Engineering College (Fundamental Cloud Computing 25VA302).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans">
        <WorkloadProvider>
          <AppShell>{children}</AppShell>
        </WorkloadProvider>
      </body>
    </html>
  );
}
