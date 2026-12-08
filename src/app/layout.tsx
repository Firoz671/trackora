import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { AppProviders } from "@/providers/app-providers"
import { ThemeScript } from "@/providers/theme-script"
import { cn } from "@/lib/utils"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Trackora — Your career, in control.",
    template: "%s · Trackora",
  },
  description:
    "A calm, private workspace for managing job applications, interviews, and career momentum. Your data stays in your browser.",
  applicationName: "Trackora",
  keywords: [
    "job application tracker",
    "career workspace",
    "interview tracker",
    "local-first",
  ],
  authors: [{ name: "Trackora" }],
  openGraph: {
    title: "Trackora — Your career, in control.",
    description:
      "A calm, private workspace for managing job applications, interviews, and career momentum.",
    siteName: "Trackora",
    type: "website",
    locale: "en_US",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Trackora — a calm, private workspace for your job search.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trackora — Your career, in control.",
    description:
      "A calm, private workspace for managing job applications, interviews, and career momentum.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Trackora — a calm, private workspace for your job search.",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1020" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", inter.variable, geistMono.variable)}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
