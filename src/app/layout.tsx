import type { Metadata } from "next"
import { Suspense } from "react"
import { Outfit, IBM_Plex_Mono } from "next/font/google"
import { SITE_NAME, siteOrigin } from "@/lib/site"
import { getRequestDictionary } from "@/i18n/server"
import { ConvexAuthNextjsServerProvider } from "@/lib/convexAuth"
import { AppProviders } from "@/components/providers/AppProviders"
import { RegisterSW } from "@/components/pwa/RegisterSW"
import { PreloadScreen } from "@/components/preload"
import { ScrollToTop } from "@/components/ui/ScrollToTop"
import "./globals.css"

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin", "latin-ext"],
  weight: "variable",
})

const plex = IBM_Plex_Mono({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
})

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getRequestDictionary()
  return {
    metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    description: dict.meta.homeDescription,
    applicationName: SITE_NAME,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "black-translucent",
    },
    icons: {
      icon: [
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    },
    themeColor: "#ff3270",
  }
}

// Auth provider reads cookies + connection() and can't sit in the static shell.
export const instant = false

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getRequestDictionary()

  return (
    <html
      lang={locale}
      className={`${outfit.variable} ${plex.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Suspense fallback={<PreloadScreen label="Štartujem Lunacy…" />}>
          <ConvexAuthNextjsServerProvider>
            <AppProviders>{children}</AppProviders>
          </ConvexAuthNextjsServerProvider>
        </Suspense>
        <RegisterSW />
        <ScrollToTop />
      </body>
    </html>
  )
}
