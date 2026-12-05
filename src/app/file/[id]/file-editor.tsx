import { EditorShell } from "@/components/editor/EditorShell"

export async function FileEditor({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <EditorShell fileId={id} />
}
