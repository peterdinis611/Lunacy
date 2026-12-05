import type { Metadata } from "next"
import { Landing } from "@/components/landing/Landing"
import { SITE_NAME, siteOrigin } from "@/lib/site"
import { getRequestDictionary, OG_LOCALE } from "@/i18n/server"
import "./landing.css"

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary()
  const { homeTitle, homeDescription, socialAlt } = dict.meta

  const socialImage = siteOrigin
    ? {
        url: "/social-card",
        width: 1200,
        height: 630,
        alt: socialAlt,
      }
    : undefined

  return {
    title: { absolute: homeTitle },
    description: homeDescription,
    alternates: siteOrigin ? { canonical: "/" } : undefined,
    openGraph: {
      type: "website",
      locale: OG_LOCALE[locale],
      siteName: SITE_NAME,
      title: homeTitle,
      description: homeDescription,
      url: siteOrigin ? "/" : undefined,
      images: socialImage ? [socialImage] : undefined,
    },
    twitter: {
      card: socialImage ? "summary_large_image" : "summary",
      title: homeTitle,
      description: homeDescription,
      images: socialImage ? [socialImage] : undefined,
    },
  }
}

export default async function HomePage() {
  const { locale, dict } = await getRequestDictionary()

  const appSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    description: dict.meta.homeDescription,
    url: siteOrigin,
    inLanguage: locale,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web browser",
    featureList: dict.meta.featureList,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(appSchema).replace(/</g, "\\u003c"),
        }}
      />
      <Landing />
    </>
  )
}
