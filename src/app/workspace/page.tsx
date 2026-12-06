import type { Metadata } from "next"
import { Suspense } from "react"
import { Dashboard } from "@/components/dashboard/Dashboard"
import { WorkspacePreload } from "@/components/preload"
import { getRequestDictionary } from "@/i18n/server"

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getRequestDictionary()
  return {
    title: dict.meta.workspaceTitle,
    robots: { index: false, follow: true },
  }
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={<WorkspacePreload />}>
      <Dashboard />
    </Suspense>
  )
}
