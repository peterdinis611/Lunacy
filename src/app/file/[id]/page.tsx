import type { Metadata } from "next"
import { Suspense } from "react"
import { getRequestDictionary } from "@/i18n/server"
import { EditorPreload } from "@/components/preload"
import { FileEditor } from "./file-editor"

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getRequestDictionary()
  return {
    title: dict.meta.editorTitle,
    robots: { index: false, follow: true },
  }
}

export default async function FilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { dict } = await getRequestDictionary()

  return (
    <Suspense
      fallback={<EditorPreload label={dict.meta.editorLoading} />}
    >
      <FileEditor params={params} />
    </Suspense>
  )
}
