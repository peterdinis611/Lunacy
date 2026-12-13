import type { Metadata } from "next"
import { DocsPreview } from "./DocsPreview"

export const metadata: Metadata = {
  title: "Docs preview",
  robots: { index: false, follow: false },
}

/** Static UI surfaces for README screenshots (no Convex auth). */
export default async function DocsPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const { view } = await searchParams
  return <DocsPreview view={view === "workspace" ? "workspace" : "editor"} />
}
