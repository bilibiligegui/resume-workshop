"use client"

import { useState, type ReactNode } from "react"
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  emptyEducation,
  emptyExperience,
  emptyHonor,
  emptyProject,
  emptySkill,
  moveItem,
} from "@/lib/resume"
import { ACCENTS, SECTION_KEYS, TEMPLATES, type Resume } from "@/lib/types"

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="grid gap-1 text-xs text-stone-500">
      {label}
      {children}
    </label>
  )
}

function Card({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_1px_0_rgba(28,25,23,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-stone-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function RowActions({
  onUp,
  onDown,
  onRemove,
  disableUp,
  disableDown,
}: {
  onUp: () => void
  onDown: () => void
  onRemove: () => void
  disableUp?: boolean
  disableDown?: boolean
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button type="button" variant="ghost" size="icon-sm" onClick={onUp} disabled={disableUp} aria-label="上移">
        <ChevronUp />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onDown} disabled={disableDown} aria-label="下移">
        <ChevronDown />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label="删除">
        <Trash2 />
      </Button>
    </div>
  )
}

async function compressPhoto(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error("请上传 JPG、PNG 或 WebP 照片。")
  }
  if (file.size > 8_000_000) throw new Error("照片超过 8MB，请换一张小一些的。")
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const max = 480
    const scale = Math.min(1, max / Math.max(image.width, image.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("这张照片无法处理。")
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("这张照片无法读取。"))
    image.src = url
  })
}

export function Editor({
  resume,
  onChange,
  notice,
}: {
  resume: Resume
  onChange: (resume: Resume) => void
  notice: (message: string) => void
}) {
  const [star, setStar] = useState({ situation: "", task: "", action: "", result: "", target: "" })

  function patch(partial: Partial<Resume>) {
    onChange({ ...resume, ...partial, sample: false, updatedAt: Date.now() })
  }

  function patchBasics(partial: Partial<Resume["basics"]>) {
    patch({ basics: { ...resume.basics, ...partial } })
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return
    try {
      patchBasics({ photo: await compressPhoto(file) })
    } catch (error) {
      notice(error instanceof Error ? error.message : "照片上传失败。")
    }
  }

  function appendStar() {
    const sentence = [
      star.situation.trim() && `在${star.situation.trim()}中`,
      star.task.trim() && `负责${star.task.trim()}`,
      star.action.trim() && `通过${star.action.trim()}`,
      star.result.trim() && `结果${star.result.trim()}`,
    ]
      .filter(Boolean)
      .join("，")
    if (!sentence) {
      notice("先写一点行动或结果，再生成这一条。")
      return
    }
    const target =
      resume.experience.find((item) => item.id === star.target) ?? resume.experience[0]
    if (!target) {
      const created = emptyExperience()
      created.bullets = `${sentence}。`
      patch({ experience: [created] })
      setStar({ situation: "", task: "", action: "", result: "", target: created.id })
      return
    }
    const bullets = [target.bullets.trim(), `${sentence}。`].filter(Boolean).join("\n")
    patch({
      experience: resume.experience.map((item) =>
        item.id === target.id ? { ...item, bullets } : item
      ),
    })
    setStar({ situation: "", task: "", action: "", result: "", target: target.id })
  }

  return (
    <div className="flex flex-col gap-3">
      <Card title="基础信息">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="姓名">
            <Input value={resume.basics.name} onChange={(event) => patchBasics({ name: event.target.value })} placeholder="林知夏" />
          </Field>
          <Field label="一句话定位">
            <Input value={resume.basics.headline} onChange={(event) => patchBasics({ headline: event.target.value })} placeholder="产品经理 · 求职意向" />
          </Field>
          <Field label="电话">
            <Input value={resume.basics.phone} onChange={(event) => patchBasics({ phone: event.target.value })} placeholder="138-0000-0000" />
          </Field>
          <Field label="邮箱">
            <Input value={resume.basics.email} onChange={(event) => patchBasics({ email: event.target.value })} placeholder="name@example.com" />
          </Field>
          <Field label="所在地">
            <Input value={resume.basics.location} onChange={(event) => patchBasics({ location: event.target.value })} placeholder="杭州" />
          </Field>
          <Field label="网站或作品集">
            <Input value={resume.basics.website} onChange={(event) => patchBasics({ website: event.target.value })} placeholder="example.com" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm text-stone-700 hover:bg-stone-50">
            <ImagePlus className="size-4" />
            {resume.basics.photo ? "更换照片" : "上传证件照"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => {
                void onPhoto(event.target.files?.[0])
                event.target.value = ""
              }}
            />
          </label>
          {resume.basics.photo ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => patchBasics({ photo: "" })}>
              移除照片
            </Button>
          ) : null}
          <label className="inline-flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={resume.basics.photoRound}
              onChange={(event) => patchBasics({ photoRound: event.target.checked })}
            />
            圆形照片
          </label>
        </div>
      </Card>

      <Card title={resume.sectionTitles.summary}>
        <Textarea
          value={resume.summary}
          onChange={(event) => patch({ summary: event.target.value })}
          rows={4}
          placeholder="用三四句话说明你做什么、做成过什么。避免空泛形容词。"
        />
      </Card>

      <Card
        title={resume.sectionTitles.experience}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ experience: [...resume.experience, emptyExperience()] })}>
            <Plus />
            添加一段
          </Button>
        }
      >
        {resume.experience.length === 0 ? (
          <p className="text-sm text-stone-500">还没有工作或实习经历。</p>
        ) : (
          <div className="flex flex-col gap-4">
            {resume.experience.map((item, index) => (
              <div key={item.id} className="rounded-xl bg-stone-50 p-3">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-stone-500">第 {index + 1} 段</p>
                  <RowActions
                    disableUp={index === 0}
                    disableDown={index === resume.experience.length - 1}
                    onUp={() => patch({ experience: moveItem(resume.experience, index, -1) })}
                    onDown={() => patch({ experience: moveItem(resume.experience, index, 1) })}
                    onRemove={() => patch({ experience: resume.experience.filter((entry) => entry.id !== item.id) })}
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="公司">
                    <Input value={item.company} onChange={(event) => patch({ experience: resume.experience.map((entry) => entry.id === item.id ? { ...entry, company: event.target.value } : entry) })} />
                  </Field>
                  <Field label="职位">
                    <Input value={item.role} onChange={(event) => patch({ experience: resume.experience.map((entry) => entry.id === item.id ? { ...entry, role: event.target.value } : entry) })} />
                  </Field>
                  <Field label="开始">
                    <Input value={item.start} onChange={(event) => patch({ experience: resume.experience.map((entry) => entry.id === item.id ? { ...entry, start: event.target.value } : entry) })} placeholder="2022.07" />
                  </Field>
                  <Field label="结束">
                    <Input value={item.end} onChange={(event) => patch({ experience: resume.experience.map((entry) => entry.id === item.id ? { ...entry, end: event.target.value } : entry) })} placeholder="至今" />
                  </Field>
                </div>
                <label className="mt-2 grid gap-1 text-xs text-stone-500">
                  工作内容，一行一条
                  <Textarea
                    value={item.bullets}
                    rows={4}
                    onChange={(event) => patch({ experience: resume.experience.map((entry) => entry.id === item.id ? { ...entry, bullets: event.target.value } : entry) })}
                    placeholder={"负责什么\n做成了什么，最好带上数字"}
                  />
                </label>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 rounded-xl border border-dashed border-stone-300 p-3">
          <p className="text-sm font-medium text-stone-800">STAR 写法</p>
          <p className="mt-1 text-xs leading-5 text-stone-500">情境、任务、行动、结果。生成后会追加到选中的那段经历里。</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Field label="情境">
              <Input value={star.situation} onChange={(event) => setStar({ ...star, situation: event.target.value })} placeholder="售后渠道分散" />
            </Field>
            <Field label="任务">
              <Input value={star.task} onChange={(event) => setStar({ ...star, task: event.target.value })} placeholder="把入口收成一条队列" />
            </Field>
            <Field label="行动">
              <Input value={star.action} onChange={(event) => setStar({ ...star, action: event.target.value })} placeholder="对齐字段并重做分派" />
            </Field>
            <Field label="结果">
              <Input value={star.result} onChange={(event) => setStar({ ...star, result: event.target.value })} placeholder="首次响应从 46 分钟降到 18 分钟" />
            </Field>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="text-xs text-stone-500">
              追加到
              <select
                className="ml-2 h-8 rounded-lg border border-stone-200 bg-white px-2 text-sm text-stone-800"
                value={star.target || resume.experience[0]?.id || ""}
                onChange={(event) => setStar({ ...star, target: event.target.value })}
              >
                {resume.experience.length === 0 ? <option value="">新建一段</option> : null}
                {resume.experience.map((item, index) => (
                  <option key={item.id} value={item.id}>
                    {item.company || `第 ${index + 1} 段`}
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" size="sm" onClick={appendStar}>
              写成一条
            </Button>
          </div>
        </div>
      </Card>

      <Card
        title={resume.sectionTitles.projects}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ projects: [...resume.projects, emptyProject()] })}>
            <Plus />
            添加项目
          </Button>
        }
      >
        {resume.projects.length === 0 ? <p className="text-sm text-stone-500">还没有项目。课程、开源、业务项目都可以。</p> : null}
        <div className="flex flex-col gap-4">
          {resume.projects.map((item, index) => (
            <div key={item.id} className="rounded-xl bg-stone-50 p-3">
              <div className="mb-2 flex justify-end">
                <RowActions
                  disableUp={index === 0}
                  disableDown={index === resume.projects.length - 1}
                  onUp={() => patch({ projects: moveItem(resume.projects, index, -1) })}
                  onDown={() => patch({ projects: moveItem(resume.projects, index, 1) })}
                  onRemove={() => patch({ projects: resume.projects.filter((entry) => entry.id !== item.id) })}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="项目名">
                  <Input value={item.name} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, name: event.target.value } : entry) })} />
                </Field>
                <Field label="角色">
                  <Input value={item.role} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, role: event.target.value } : entry) })} />
                </Field>
                <Field label="开始">
                  <Input value={item.start} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, start: event.target.value } : entry) })} />
                </Field>
                <Field label="结束">
                  <Input value={item.end} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, end: event.target.value } : entry) })} />
                </Field>
                <Field label="技术或方法">
                  <Input value={item.stack} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, stack: event.target.value } : entry) })} />
                </Field>
                <Field label="链接">
                  <Input value={item.link} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, link: event.target.value } : entry) })} placeholder="https://" />
                </Field>
              </div>
              <label className="mt-2 grid gap-1 text-xs text-stone-500">
                做了什么，一行一条
                <Textarea rows={3} value={item.bullets} onChange={(event) => patch({ projects: resume.projects.map((entry) => entry.id === item.id ? { ...entry, bullets: event.target.value } : entry) })} />
              </label>
            </div>
          ))}
        </div>
      </Card>

      <Card
        title={resume.sectionTitles.education}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ education: [...resume.education, emptyEducation()] })}>
            <Plus />
            添加教育
          </Button>
        }
      >
        {resume.education.length === 0 ? <p className="text-sm text-stone-500">还没有教育经历。</p> : null}
        <div className="flex flex-col gap-4">
          {resume.education.map((item, index) => (
            <div key={item.id} className="rounded-xl bg-stone-50 p-3">
              <div className="mb-2 flex justify-end">
                <RowActions
                  disableUp={index === 0}
                  disableDown={index === resume.education.length - 1}
                  onUp={() => patch({ education: moveItem(resume.education, index, -1) })}
                  onDown={() => patch({ education: moveItem(resume.education, index, 1) })}
                  onRemove={() => patch({ education: resume.education.filter((entry) => entry.id !== item.id) })}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="学校">
                  <Input value={item.school} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, school: event.target.value } : entry) })} />
                </Field>
                <Field label="学历">
                  <Input value={item.degree} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, degree: event.target.value } : entry) })} placeholder="本科" />
                </Field>
                <Field label="专业">
                  <Input value={item.major} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, major: event.target.value } : entry) })} />
                </Field>
                <Field label="时间">
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={item.start} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, start: event.target.value } : entry) })} placeholder="2018.09" />
                    <Input value={item.end} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, end: event.target.value } : entry) })} placeholder="2022.06" />
                  </div>
                </Field>
              </div>
              <label className="mt-2 grid gap-1 text-xs text-stone-500">
                补充
                <Textarea rows={2} value={item.detail} onChange={(event) => patch({ education: resume.education.map((entry) => entry.id === item.id ? { ...entry, detail: event.target.value } : entry) })} />
              </label>
            </div>
          ))}
        </div>
      </Card>

      <Card
        title={resume.sectionTitles.skills}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ skills: [...resume.skills, emptySkill()] })}>
            <Plus />
            添加分类
          </Button>
        }
      >
        {resume.skills.length === 0 ? <p className="text-sm text-stone-500">按类别写，比一整串关键词更容易读。</p> : null}
        <div className="flex flex-col gap-3">
          {resume.skills.map((item, index) => (
            <div key={item.id} className="flex items-start gap-2">
              <div className="grid flex-1 gap-2 sm:grid-cols-[8rem_1fr]">
                <Input value={item.name} placeholder="分类" onChange={(event) => patch({ skills: resume.skills.map((entry) => entry.id === item.id ? { ...entry, name: event.target.value } : entry) })} />
                <Input value={item.items} placeholder="用顿号或逗号隔开" onChange={(event) => patch({ skills: resume.skills.map((entry) => entry.id === item.id ? { ...entry, items: event.target.value } : entry) })} />
              </div>
              <RowActions
                disableUp={index === 0}
                disableDown={index === resume.skills.length - 1}
                onUp={() => patch({ skills: moveItem(resume.skills, index, -1) })}
                onDown={() => patch({ skills: moveItem(resume.skills, index, 1) })}
                onRemove={() => patch({ skills: resume.skills.filter((entry) => entry.id !== item.id) })}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card
        title={resume.sectionTitles.honors}
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ honors: [...resume.honors, emptyHonor()] })}>
            <Plus />
            添加一条
          </Button>
        }
      >
        {resume.honors.length === 0 ? <p className="text-sm text-stone-500">证书、奖学金、公开作品，一条一行。</p> : null}
        <div className="flex flex-col gap-2">
          {resume.honors.map((item, index) => (
            <div key={item.id} className="flex items-center gap-2">
              <Input className="flex-1" value={item.text} onChange={(event) => patch({ honors: resume.honors.map((entry) => entry.id === item.id ? { ...entry, text: event.target.value } : entry) })} />
              <RowActions
                disableUp={index === 0}
                disableDown={index === resume.honors.length - 1}
                onUp={() => patch({ honors: moveItem(resume.honors, index, -1) })}
                onDown={() => patch({ honors: moveItem(resume.honors, index, 1) })}
                onRemove={() => patch({ honors: resume.honors.filter((entry) => entry.id !== item.id) })}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card title="版式">
        <div className="grid gap-2 sm:grid-cols-2">
          {TEMPLATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => patch({ template: item.id })}
              className={`rounded-xl border px-3 py-2 text-left ${resume.template === item.id ? "border-stone-900 bg-stone-900 text-stone-50" : "border-stone-200 bg-white text-stone-800 hover:bg-stone-50"}`}
            >
              <span className="block text-sm font-medium">{item.name}</span>
              <span className={`mt-0.5 block text-xs ${resume.template === item.id ? "text-stone-300" : "text-stone-500"}`}>{item.hint}</span>
            </button>
          ))}
        </div>
        <div className="mt-4">
          <p className="text-xs text-stone-500">强调色</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.name}
                title={item.name}
                onClick={() => patch({ accent: item.hex })}
                className="size-7 rounded-full ring-offset-2"
                style={{
                  background: item.hex,
                  boxShadow: resume.accent === item.hex ? `0 0 0 2px white, 0 0 0 4px ${item.hex}` : undefined,
                }}
              />
            ))}
            <label className="inline-flex items-center gap-2 text-xs text-stone-500">
              自定义
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(resume.accent) ? resume.accent : "#1f4d3a"}
                onChange={(event) => patch({ accent: event.target.value })}
                className="h-7 w-10 cursor-pointer bg-transparent"
              />
            </label>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="正文字号（pt）">
            <Input
              type="number"
              min={9}
              max={13}
              step={0.5}
              value={resume.bodyPt}
              onChange={(event) => patch({ bodyPt: Number(event.target.value) })}
            />
          </Field>
          <Field label="页边距（mm）">
            <Input
              type="number"
              min={0}
              max={22}
              step={1}
              value={resume.marginMm}
              onChange={(event) => patch({ marginMm: Number(event.target.value) })}
            />
          </Field>
        </div>
        <div className="mt-2 flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ marginMm: 8 })}>窄边距</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ marginMm: 12 })}>默认</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => patch({ marginMm: 0 })}>无空白</Button>
        </div>
        <div className="mt-4">
          <p className="text-xs text-stone-500">模块顺序、标题和显示</p>
          <div className="mt-2 flex flex-col gap-2">
            {resume.sectionOrder.map((key, index) => (
              <div key={key} className="flex items-center gap-2">
                <Input
                  value={resume.sectionTitles[key]}
                  onChange={(event) =>
                    patch({ sectionTitles: { ...resume.sectionTitles, [key]: event.target.value } })
                  }
                />
                <label className="flex shrink-0 items-center gap-1 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={!resume.hidden.includes(key)}
                    onChange={(event) => {
                      const hidden = event.target.checked
                        ? resume.hidden.filter((item) => item !== key)
                        : [...resume.hidden, key]
                      patch({ hidden })
                    }}
                  />
                  显示
                </label>
                <RowActions
                  disableUp={index === 0}
                  disableDown={index === resume.sectionOrder.length - 1}
                  onUp={() => patch({ sectionOrder: moveItem(resume.sectionOrder, index, -1) })}
                  onDown={() => patch({ sectionOrder: moveItem(resume.sectionOrder, index, 1) })}
                  onRemove={() => patch({ hidden: resume.hidden.includes(key) ? resume.hidden : [...resume.hidden, key] })}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-400">侧栏模板会把技能和荣誉放在左栏，其余模块按这里的顺序排在右栏。删除按钮会隐藏该模块。</p>
          {SECTION_KEYS.some((key) => resume.hidden.includes(key)) ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1"
              onClick={() => patch({ hidden: [] })}
            >
              全部显示
            </Button>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
