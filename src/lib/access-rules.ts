export type AccessRole = "owner" | "editor" | "viewer" | null

export function canEdit(role: AccessRole) {
  return role === "owner" || role === "editor"
}

export function canView(role: AccessRole) {
  return role === "owner" || role === "editor" || role === "viewer"
}
