import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthView } from "@/components/auth/AuthView"
import { AuthPreload } from "@/components/preload"
import { getRequestDictionary } from "@/i18n/server"
import "../auth.css"

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getRequestDictionary()
  return {
    title: dict.meta.registerTitle,
    robots: { index: false, follow: true },
  }
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthPreload label="Pripravujem registráciu…" />}>
      <AuthView mode="register" />
    </Suspense>
  )
}
