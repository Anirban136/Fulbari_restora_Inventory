import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/auth-provider";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { GlobalFeedback } from "@/components/GlobalFeedback";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Fulbari — Inventory & POS",
  description: "Inventory and Point-of-Sale management for Fulbari outlets",
  viewport: "width=device-width, initial-scale=1",
  themeColor: "#6d28d9",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fulbari POS",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased selection:bg-primary/20`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <SmoothScroll>
            <AuthProvider>{children}</AuthProvider>
          </SmoothScroll>
          <Suspense fallback={null}>
            <GlobalFeedback />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
