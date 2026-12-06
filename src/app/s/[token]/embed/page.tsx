import type { Metadata } from "next"
import { Suspense } from "react"
import { PreloadScreen } from "@/components/preload"
import { ShareViewer } from "../share-viewer"

export const metadata: Metadata = {
  title: "Embedded design",
  robots: { index: false, follow: false },
}

export default async function ShareEmbedPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return (
    <Suspense
      fallback={<PreloadScreen label="Loading embed…" variant="shell" />}
    >
      <ShareViewer token={token} embed />
    </Suspense>
  )
}
