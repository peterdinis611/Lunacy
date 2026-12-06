import type { Metadata } from "next"
import { Suspense } from "react"
import { PreloadScreen } from "@/components/preload"
import { ShareViewer } from "./share-viewer"

export const metadata: Metadata = {
  title: "Shared design",
  robots: { index: false, follow: false },
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return (
    <Suspense
      fallback={
        <PreloadScreen label="Načítavam zdieľaný návrh…" variant="shell" />
      }
    >
      <ShareViewer token={token} embed={false} />
    </Suspense>
  )
}
