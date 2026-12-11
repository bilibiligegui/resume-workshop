"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  Copy,
  Download,
  FilePlus2,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react"

import { Editor } from "@/components/workshop/editor"
import { ResumePaper } from "@/components/workshop/paper"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { activeResume, blankResume, countChars, uid } from "@/lib/resume"
import { sampleResume } from "@/lib/sample"
import { parseImport, readStore, serverStoreSnapshot, subscribeStore, writeStore } from "@/lib/storage"
import type { Resume, Store } from "@/lib/types"

type DialogKind = "rename" | "create" | "delete" | null

export function Workshop() {
  const store = useSyncExternalStore(subscribeStore, readStore, serverStoreSnapshot)
  const [saveState, setSaveState] = useState<"saved" | "error">("saved")
  const [banner, setBanner] = useState("")
  const [dialog, setDialog] = useState<DialogKind>(null)
  const [draftName, setDraftName] = useState("")
  const [mobile, setMobile] = useState<"edit" | "preview">("edit")
  const paperRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const [metrics, setMetrics] = useState({ scale: 0.72, pages: 1, height: 1120 })
  const importRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const frame = frameRef.current
    const paper = paperRef.current
    if (!frame || !paper) return
    const measure = () => {
      const width = paper.offsetWidth || 1
      const available = Math.max(280, frame.clientWidth - 48)
      const pageHeight = width * (297 / 210)
      setMetrics({
        scale: Math.min(1, available / width),
        pages: Math.max(1, Math.ceil((paper.scrollHeight - 2) / pageHeight)),
        height: paper.offsetHeight,
      })
    }
    const frameId = window.requestAnimationFrame(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(paper)
    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
    }
  }, [store, mobile])

  const ready = store.resumes.length > 0
  const resume = ready ? activeResume(store) : null

  function commit(next: Store) {
    setSaveState(writeStore(next) ? "saved" : "error")
  }
  const chars = useMemo(() => (resume ? countChars(resume) : 0), [resume])
  const resumeItems = useMemo(
    () => store?.resumes.map((item) => ({ value: item.id, label: item.title })) ?? [],
    [store]
  )

  function updateResume(next: Resume) {
    commit({
      ...store,
      resumes: store.resumes.map((item) => (item.id === next.id ? next : item)),
    })
  }

  function notice(message: string) {
    setBanner(message)
  }

  function openCreate() {
    setDraftName("新简历")
    setDialog("create")
  }

  function openRename() {
    if (!resume) return
    setDraftName(resume.title)
    setDialog("rename")
  }

  function confirmDialog() {
    if (!store || !resume) return
    const name = draftName.trim() || "未命名简历"
    if (dialog === "rename") {
      updateResume({ ...resume, title: name, updatedAt: Date.now() })
    }
    if (dialog === "create") {
      const created = blankResume(name)
      commit({ resumes: [created, ...store.resumes], activeId: created.id })
      setMobile("edit")
    }
    if (dialog === "delete") {
      const rest = store.resumes.filter((item) => item.id !== resume.id)
      if (!rest.length) {
        const created = blankResume("未命名简历")
        commit({ resumes: [created], activeId: created.id })
      } else {
        commit({ resumes: rest, activeId: rest[0].id })
      }
    }
    setDialog(null)
  }

  function duplicate() {
    if (!store || !resume) return
    const copy: Resume = {
      ...structuredClone(resume),
      id: uid(),
      title: `${resume.title} 副本`,
      sample: false,
      updatedAt: Date.now(),
    }
    commit({ resumes: [copy, ...store.resumes], activeId: copy.id })
  }

  function restoreSample() {
    const sample = sampleResume()
    commit({ resumes: [sample, ...store.resumes], activeId: sample.id })
    setBanner("已放回一份虚构示例，方便对照版式。")
  }

  function exportJson() {
    if (!store) return
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const stamp = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `简历工坊备份-${stamp}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function onImport(file: File | undefined) {
    if (!file || !store) return
    const text = await file.text()
    const incoming = parseImport(text)
    if (!incoming) {
      setBanner("这个文件不是简历工坊的备份。请选择以前导出的 JSON。")
      return
    }
    const seen = new Set(store.resumes.map((item) => item.id))
    const merged = incoming.map((item) => (seen.has(item.id) ? { ...item, id: uid() } : item))
    commit({ resumes: [...merged, ...store.resumes], activeId: merged[0].id })
    setBanner(`已导入 ${merged.length} 份简历，并切到第一份。原来的简历还在。`)
  }

  function printResume() {
    document.body.classList.add("is-printing")
    const cleanup = () => document.body.classList.remove("is-printing")
    window.addEventListener("afterprint", cleanup, { once: true })
    window.print()
  }

  if (!store || !resume) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#ebe6dc] text-stone-700">
        <p>正在打开这台浏览器里的简历…</p>
      </div>
    )
  }

  const pages = metrics.pages
  const preview = (
    <div ref={frameRef} className="preview-frame">
      <div className="preview-sizer" style={{ height: metrics.height * metrics.scale }}>
        <div className="preview-scale" style={{ transform: `scale(${metrics.scale})` }}>
          <div ref={paperRef}>
            <ResumePaper resume={resume} pageBreaks={Math.max(0, pages - 1)} />
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#ebe6dc] text-stone-900">
      <header className="no-print sticky top-0 z-30 border-b border-stone-800 bg-[#1c1917] text-stone-100">
        <div className="flex flex-wrap items-center gap-3 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-sm bg-[#b23a2f] text-sm font-semibold text-[#f8efe6]">坊</span>
            <div>
              <p className="text-sm font-semibold tracking-wide">简历工坊</p>
              <p className="text-[11px] text-stone-400">只存在这台浏览器里</p>
            </div>
          </div>
          <div className="min-w-[12rem] flex-1 sm:max-w-xs">
            <Select
              items={resumeItems}
              value={store.activeId}
              onValueChange={(value) => {
                if (value) commit({ ...store, activeId: value })
              }}
            >
              <SelectTrigger className="w-full border-stone-600 bg-stone-900 text-stone-100">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {store.resumes.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2 py-0.5 text-xs ${pages > 1 ? "bg-amber-200 text-amber-950" : "bg-emerald-200 text-emerald-950"}`}>
              {pages > 1 ? `${pages} 页 · 建议精简` : "1 页"}
            </span>
            <span className="hidden text-xs text-stone-400 sm:inline">
              {saveState === "error" ? "存储空间不足" : saveState === "saved" ? "已保存" : "保存中"}
              {" · "}
              {chars} 字
            </span>
            <Button type="button" size="sm" variant="secondary" onClick={printResume}>
              <Printer />
              导出 PDF
            </Button>
            <Button type="button" size="sm" variant="outline" className="border-stone-600 bg-transparent text-stone-100 hover:bg-stone-800" onClick={exportJson}>
              <Download />
              备份
            </Button>
            <Button type="button" size="icon-sm" variant="ghost" className="text-stone-200 hover:bg-stone-800" aria-label="导入备份" onClick={() => importRef.current?.click()}>
              <Upload />
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                void onImport(event.target.files?.[0])
                event.target.value = ""
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1 border-t border-stone-800 px-3 py-1.5 sm:px-4">
          <Button type="button" size="xs" variant="ghost" className="text-stone-200 hover:bg-stone-800" onClick={openCreate}>
            <FilePlus2 />
            新建
          </Button>
          <Button type="button" size="xs" variant="ghost" className="text-stone-200 hover:bg-stone-800" onClick={duplicate}>
            <Copy />
            复制
          </Button>
          <Button type="button" size="xs" variant="ghost" className="text-stone-200 hover:bg-stone-800" onClick={openRename}>
            重命名
          </Button>
          <Button type="button" size="xs" variant="ghost" className="text-stone-200 hover:bg-stone-800" onClick={restoreSample}>
            <RotateCcw />
            示例
          </Button>
          <Button type="button" size="xs" variant="ghost" className="text-stone-300 hover:bg-stone-800" onClick={() => setDialog("delete")}>
            <Trash2 />
            删除
          </Button>
        </div>
      </header>

      {banner ? (
        <div className="no-print flex items-start justify-between gap-3 bg-[#f4efe4] px-4 py-2 text-sm text-stone-700">
          <p>{banner}</p>
          <button type="button" className="shrink-0 text-stone-500 underline" onClick={() => setBanner("")}>
            知道了
          </button>
        </div>
      ) : null}

      {resume.sample && !banner ? (
        <div className="no-print bg-[#f4efe4] px-4 py-2 text-sm text-stone-700">
          这是虚构人物林知夏的示例，用来看版式。改任何一个字就会变成你自己的简历。数据不会上传。
        </div>
      ) : null}

      {saveState === "error" ? (
        <div className="no-print bg-amber-100 px-4 py-2 text-sm text-amber-950">
          浏览器存不下了。先点「备份」把 JSON 下载下来，再删掉照片或旧简历。
        </div>
      ) : null}

      <div className="no-print flex gap-2 px-3 pt-3 lg:hidden">
        <Button type="button" size="sm" variant={mobile === "edit" ? "default" : "outline"} className="flex-1" onClick={() => setMobile("edit")}>
          编辑
        </Button>
        <Button type="button" size="sm" variant={mobile === "preview" ? "default" : "outline"} className="flex-1" onClick={() => setMobile("preview")}>
          预览
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(22rem,32rem)_1fr]">
        <div className={`${mobile === "preview" ? "hidden" : ""} no-print overflow-y-auto px-3 py-3 lg:block lg:max-h-[calc(100vh-6.5rem)] lg:px-4`}>
          <Editor resume={resume} onChange={updateResume} notice={notice} />
          <p className="px-1 py-4 text-xs leading-5 text-stone-500">
            一页简历大约 600 到 900 字。导出 PDF 时，在打印窗口选择「另存为 PDF」，边距选「无」，并打开背景图形。
          </p>
        </div>
        <div className={`${mobile === "edit" ? "hidden" : ""} min-w-0 lg:block`}>{preview}</div>
      </div>

      <Dialog open={dialog !== null} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "rename" ? "重命名简历" : dialog === "create" ? "新建一份空白简历" : "删除这份简历"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "delete"
                ? `「${resume.title}」会从这台浏览器里去掉。如果还没备份，删了就找不回来。`
                : "名字只用来区分你存着的几份简历，不会印在纸上。"}
            </DialogDescription>
          </DialogHeader>
          {dialog !== "delete" ? (
            <Input value={draftName} onChange={(event) => setDraftName(event.target.value)} autoFocus />
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>取消</Button>
            <Button type="button" variant={dialog === "delete" ? "destructive" : "default"} onClick={confirmDialog}>
              {dialog === "delete" ? "删除" : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
