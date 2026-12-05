import type { Metadata } from "next"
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
  return <ShareViewer token={token} embed={false} />
}
