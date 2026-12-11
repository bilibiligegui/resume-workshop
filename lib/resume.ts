import {
  ACCENTS,
  DEFAULT_TITLES,
  SECTION_KEYS,
  TEMPLATES,
  type Basics,
  type Education,
  type Experience,
  type Honor,
  type Project,
  type Resume,
  type SectionKey,
  type SkillGroup,
  type Store,
  type TemplateId,
} from "@/lib/types"

export function uid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function lines(text: string) {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/^[-•·\s]+/, "").trim())
    .filter(Boolean)
}

export function safeHref(raw: string) {
  const value = raw.trim()
  if (!value) return ""
  if (/^https?:\/\//i.test(value)) return value
  if (/^mailto:/i.test(value)) return value
  if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value)) return `mailto:${value}`
  if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(value)) return `https://${value}`
  return ""
}

export function safePhoto(src: string) {
  if (!src) return ""
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(src) && src.length < 1_500_000) {
    return src
  }
  return ""
}

function str(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback
}

function num(value: unknown, fallback: number, min: number, max: number) {
  const n = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {}
}

function sectionOrder(value: unknown): SectionKey[] {
  const incoming = Array.isArray(value) ? value.filter((item): item is SectionKey =>
    SECTION_KEYS.includes(item as SectionKey)
  ) : []
  const seen = new Set(incoming)
  return [...incoming, ...SECTION_KEYS.filter((key) => !seen.has(key))]
}

function titles(value: unknown): Record<SectionKey, string> {
  const raw = asRecord(value)
  return {
    summary: str(raw.summary, DEFAULT_TITLES.summary) || DEFAULT_TITLES.summary,
    experience: str(raw.experience, DEFAULT_TITLES.experience) || DEFAULT_TITLES.experience,
    projects: str(raw.projects, DEFAULT_TITLES.projects) || DEFAULT_TITLES.projects,
    education: str(raw.education, DEFAULT_TITLES.education) || DEFAULT_TITLES.education,
    skills: str(raw.skills, DEFAULT_TITLES.skills) || DEFAULT_TITLES.skills,
    honors: str(raw.honors, DEFAULT_TITLES.honors) || DEFAULT_TITLES.honors,
  }
}

function hidden(value: unknown): SectionKey[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is SectionKey => SECTION_KEYS.includes(item as SectionKey))
}

function templateOf(value: unknown): TemplateId {
  return TEMPLATES.some((item) => item.id === value) ? (value as TemplateId) : "classic"
}

function basicsOf(value: unknown): Basics {
  const raw = asRecord(value)
  return {
    name: str(raw.name),
    headline: str(raw.headline),
    phone: str(raw.phone),
    email: str(raw.email),
    location: str(raw.location),
    website: str(raw.website),
    photo: safePhoto(str(raw.photo)),
    photoRound: Boolean(raw.photoRound),
  }
}

function list<T>(value: unknown, map: (raw: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => map(asRecord(item)))
}

export function normalizeResume(value: unknown, fallbackTitle = "未命名简历"): Resume | null {
  const raw = asRecord(value)
  const id = str(raw.id) || uid()
  const accent = ACCENTS.some((item) => item.hex === raw.accent)
    ? str(raw.accent)
    : /^#[0-9a-f]{6}$/i.test(str(raw.accent))
      ? str(raw.accent)
      : ACCENTS[0].hex

  return {
    id,
    title: str(raw.title, fallbackTitle).trim() || fallbackTitle,
    updatedAt: num(raw.updatedAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
    template: templateOf(raw.template),
    accent,
    bodyPt: num(raw.bodyPt, 10.5, 9, 13),
    marginMm: num(raw.marginMm, 12, 0, 22),
    sectionOrder: sectionOrder(raw.sectionOrder),
    sectionTitles: titles(raw.sectionTitles),
    hidden: hidden(raw.hidden),
    basics: basicsOf(raw.basics),
    summary: str(raw.summary),
    education: list(raw.education, (item) => ({
      id: str(item.id) || uid(),
      school: str(item.school),
      degree: str(item.degree),
      major: str(item.major),
      start: str(item.start),
      end: str(item.end),
      detail: str(item.detail),
    })),
    experience: list(raw.experience, (item) => ({
      id: str(item.id) || uid(),
      company: str(item.company),
      role: str(item.role),
      start: str(item.start),
      end: str(item.end),
      bullets: str(item.bullets),
    })),
    projects: list(raw.projects, (item) => ({
      id: str(item.id) || uid(),
      name: str(item.name),
      role: str(item.role),
      start: str(item.start),
      end: str(item.end),
      stack: str(item.stack),
      link: str(item.link),
      bullets: str(item.bullets),
    })),
    skills: list(raw.skills, (item) => ({
      id: str(item.id) || uid(),
      name: str(item.name),
      items: str(item.items),
    })),
    honors: list(raw.honors, (item) => ({
      id: str(item.id) || uid(),
      text: str(item.text),
    })),
    sample: Boolean(raw.sample),
  }
}

export function blankResume(title = "未命名简历"): Resume {
  const resume = normalizeResume({ title, sample: false })
  return resume!
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const next = index + direction
  if (next < 0 || next >= items.length) return items
  const copy = items.slice()
  const [item] = copy.splice(index, 1)
  copy.splice(next, 0, item)
  return copy
}

export function countChars(resume: Resume) {
  const chunks = [
    resume.basics.name,
    resume.basics.headline,
    resume.basics.phone,
    resume.basics.email,
    resume.basics.location,
    resume.summary,
    ...resume.education.flatMap((item) => [item.school, item.degree, item.major, item.detail]),
    ...resume.experience.flatMap((item) => [item.company, item.role, item.bullets]),
    ...resume.projects.flatMap((item) => [item.name, item.role, item.stack, item.bullets]),
    ...resume.skills.flatMap((item) => [item.name, item.items]),
    ...resume.honors.map((item) => item.text),
  ]
  return chunks.join("").replace(/\s/g, "").length
}

export function isSectionVisible(resume: Resume, key: SectionKey) {
  if (resume.hidden.includes(key)) return false
  if (key === "summary") return resume.summary.trim().length > 0
  if (key === "education") return resume.education.some((item) => item.school || item.major || item.detail)
  if (key === "experience") return resume.experience.some((item) => item.company || item.role || item.bullets)
  if (key === "projects") return resume.projects.some((item) => item.name || item.bullets)
  if (key === "skills") return resume.skills.some((item) => item.name || item.items)
  return resume.honors.some((item) => item.text.trim())
}

export function dateRange(start: string, end: string) {
  const left = start.trim()
  const right = end.trim()
  if (left && right) return `${left} – ${right}`
  return left || right
}

export function contactParts(basics: Basics) {
  return [basics.phone, basics.email, basics.location, basics.website]
    .map((item) => item.trim())
    .filter(Boolean)
}

export function emptyEducation(): Education {
  return { id: uid(), school: "", degree: "", major: "", start: "", end: "", detail: "" }
}

export function emptyExperience(): Experience {
  return { id: uid(), company: "", role: "", start: "", end: "", bullets: "" }
}

export function emptyProject(): Project {
  return { id: uid(), name: "", role: "", start: "", end: "", stack: "", link: "", bullets: "" }
}

export function emptySkill(): SkillGroup {
  return { id: uid(), name: "", items: "" }
}

export function emptyHonor(): Honor {
  return { id: uid(), text: "" }
}

export function activeResume(store: Store) {
  return store.resumes.find((resume) => resume.id === store.activeId) ?? store.resumes[0]
}
