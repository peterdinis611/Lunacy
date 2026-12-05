import type { Metadata } from "next"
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
  return <ShareViewer token={token} embed />
}
