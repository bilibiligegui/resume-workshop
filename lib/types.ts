export const SECTION_KEYS = [
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
  "honors",
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export const TEMPLATES = [
  { id: "classic", name: "经典单栏", hint: "通栏标题，适合大多数岗位" },
  { id: "sidebar", name: "侧栏两栏", hint: "左侧色条放联系方式与技能" },
  { id: "modern", name: "现代简约", hint: "细色条，技能用标签排开" },
  { id: "compact", name: "紧凑一页", hint: "间距更紧，尽量收进一页" },
] as const

export type TemplateId = (typeof TEMPLATES)[number]["id"]

export const ACCENTS = [
  { id: "pine", hex: "#1f4d3a", name: "松绿" },
  { id: "indigo", hex: "#1e3a5f", name: "靛蓝" },
  { id: "cinnabar", hex: "#8c3a3a", name: "绛红" },
  { id: "clay", hex: "#8a5a2b", name: "赭石" },
  { id: "sumi", hex: "#1c1917", name: "玄黑" },
] as const

export const DEFAULT_TITLES: Record<SectionKey, string> = {
  summary: "个人简介",
  experience: "工作经历",
  projects: "项目经验",
  education: "教育经历",
  skills: "专业技能",
  honors: "荣誉证书",
}

export type Basics = {
  name: string
  headline: string
  phone: string
  email: string
  location: string
  website: string
  photo: string
  photoRound: boolean
}

export type Education = {
  id: string
  school: string
  degree: string
  major: string
  start: string
  end: string
  detail: string
}

export type Experience = {
  id: string
  company: string
  role: string
  start: string
  end: string
  bullets: string
}

export type Project = {
  id: string
  name: string
  role: string
  start: string
  end: string
  stack: string
  link: string
  bullets: string
}

export type SkillGroup = {
  id: string
  name: string
  items: string
}

export type Honor = {
  id: string
  text: string
}

export type Resume = {
  id: string
  title: string
  updatedAt: number
  template: TemplateId
  accent: string
  bodyPt: number
  marginMm: number
  sectionOrder: SectionKey[]
  sectionTitles: Record<SectionKey, string>
  hidden: SectionKey[]
  basics: Basics
  summary: string
  education: Education[]
  experience: Experience[]
  projects: Project[]
  skills: SkillGroup[]
  honors: Honor[]
  sample: boolean
}

export type Store = {
  resumes: Resume[]
  activeId: string
}
