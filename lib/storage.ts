import { normalizeResume } from "@/lib/resume"
import { sampleResume } from "@/lib/sample"
import type { Resume, Store } from "@/lib/types"

export const STORAGE_KEY = "resume-workshop.v1"

export function freshStore(): Store {
  const sample = sampleResume()
  return { resumes: [sample], activeId: sample.id }
}

export function loadStore(): Store {
  if (typeof window === "undefined") return freshStore()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshStore()
    const parsed = JSON.parse(raw) as { resumes?: unknown; activeId?: unknown }
    const resumes = Array.isArray(parsed.resumes)
      ? parsed.resumes
          .map((item) => normalizeResume(item))
          .filter((item): item is Resume => item !== null)
      : []
    if (!resumes.length) return freshStore()
    const activeId =
      typeof parsed.activeId === "string" && resumes.some((item) => item.id === parsed.activeId)
        ? parsed.activeId
        : resumes[0].id
    return { resumes, activeId }
  } catch {
    return freshStore()
  }
}

const serverStore: Store = { resumes: [], activeId: "" }
let memory: Store | null = null
const listeners = new Set<() => void>()

export function subscribeStore(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function readStore() {
  if (typeof window === "undefined") return serverStore
  if (!memory) {
    const existing = window.localStorage.getItem(STORAGE_KEY)
    memory = loadStore()
    if (!existing) saveStore(memory)
  }
  return memory
}

export function serverStoreSnapshot() {
  return serverStore
}

export function writeStore(next: Store) {
  memory = next
  const ok = typeof window === "undefined" ? true : saveStore(next)
  listeners.forEach((listener) => listener())
  return ok
}

export function saveStore(store: Store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}

export function parseImport(text: string): Resume[] | null {
  if (text.length > 2_000_000) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  const bag = parsed && typeof parsed === "object" ? (parsed as { resumes?: unknown }) : null
  const list = Array.isArray(parsed)
    ? parsed
    : bag && Array.isArray(bag.resumes)
      ? bag.resumes
      : [parsed]
  const resumes = list
    .map((item) => normalizeResume(item))
    .filter((item): item is Resume => item !== null)
    .map((resume) => ({ ...resume, sample: false, id: resume.id || crypto.randomUUID() }))
  return resumes.length ? resumes : null
}
