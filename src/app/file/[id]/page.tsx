import type { Metadata } from "next"
import { Suspense } from "react"
import { getRequestDictionary } from "@/i18n/server"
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
      fallback={
        <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
          {dict.meta.editorLoading}
        </div>
      }
    >
      <FileEditor params={params} />
    </Suspense>
  )
}
