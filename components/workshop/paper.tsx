import type { CSSProperties } from "react"

import {
  contactParts,
  dateRange,
  isSectionVisible,
  lines,
  safeHref,
  safePhoto,
} from "@/lib/resume"
import type { Resume, SectionKey } from "@/lib/types"

function BulletList({ text }: { text: string }) {
  const items = lines(text)
  if (!items.length) return null
  return (
    <ul className="resume-bullets">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function SectionHeading({ resume, section }: { resume: Resume; section: SectionKey }) {
  return <h2>{resume.sectionTitles[section]}</h2>
}

function SummaryBlock({ resume }: { resume: Resume }) {
  if (!isSectionVisible(resume, "summary")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="summary" />
      <p className="resume-summary">{resume.summary.trim()}</p>
    </section>
  )
}

function ExperienceBlock({ resume }: { resume: Resume }) {
  const items = resume.experience.filter((item) => item.company || item.role || item.bullets)
  if (!isSectionVisible(resume, "experience")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="experience" />
      {items.map((item) => (
        <article key={item.id} className="resume-entry">
          <header>
            <strong>{item.company || "公司"}</strong>
            <span>{item.role}</span>
            <time>{dateRange(item.start, item.end)}</time>
          </header>
          <BulletList text={item.bullets} />
        </article>
      ))}
    </section>
  )
}

function ProjectsBlock({ resume }: { resume: Resume }) {
  const items = resume.projects.filter((item) => item.name || item.bullets)
  if (!isSectionVisible(resume, "projects")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="projects" />
      {items.map((item) => {
        const href = safeHref(item.link)
        return (
          <article key={item.id} className="resume-entry">
            <header>
              <strong>
                {href ? (
                  <a href={href}>{item.name || "项目"}</a>
                ) : (
                  item.name || "项目"
                )}
              </strong>
              <span>{item.role}</span>
              <time>{dateRange(item.start, item.end)}</time>
            </header>
            {item.stack.trim() ? <p className="resume-stack">{item.stack.trim()}</p> : null}
            <BulletList text={item.bullets} />
          </article>
        )
      })}
    </section>
  )
}

function EducationBlock({ resume }: { resume: Resume }) {
  const items = resume.education.filter((item) => item.school || item.major || item.detail)
  if (!isSectionVisible(resume, "education")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="education" />
      {items.map((item) => (
        <article key={item.id} className="resume-entry">
          <header>
            <strong>{item.school || "学校"}</strong>
            <span>{[item.degree, item.major].filter(Boolean).join(" · ")}</span>
            <time>{dateRange(item.start, item.end)}</time>
          </header>
          {item.detail.trim() ? <p className="resume-detail">{item.detail.trim()}</p> : null}
        </article>
      ))}
    </section>
  )
}

function SkillsBlock({ resume, plain }: { resume: Resume; plain?: boolean }) {
  const items = resume.skills.filter((item) => item.name || item.items)
  if (!isSectionVisible(resume, "skills")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="skills" />
      <ul className={plain ? "resume-skills plain" : "resume-skills"}>
        {items.map((item) => (
          <li key={item.id}>
            {item.name.trim() ? <strong>{item.name.trim()}</strong> : null}
            <span>{item.items.trim()}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function HonorsBlock({ resume }: { resume: Resume }) {
  const items = resume.honors.filter((item) => item.text.trim())
  if (!isSectionVisible(resume, "honors")) return null
  return (
    <section className="resume-section">
      <SectionHeading resume={resume} section="honors" />
      <ul className="resume-honors">
        {items.map((item) => (
          <li key={item.id}>{item.text.trim()}</li>
        ))}
      </ul>
    </section>
  )
}

const BLOCKS = {
  summary: SummaryBlock,
  experience: ExperienceBlock,
  projects: ProjectsBlock,
  education: EducationBlock,
  skills: (props: { resume: Resume }) => <SkillsBlock {...props} />,
  honors: HonorsBlock,
}

function Photo({ resume }: { resume: Resume }) {
  const src = safePhoto(resume.basics.photo)
  if (!src) return null
  return (
    // User photos are local data URLs; the optimizer cannot fetch them.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={resume.basics.photoRound ? "resume-photo round" : "resume-photo"}
      src={src}
      alt=""
    />
  )
}

function Identity({ resume, rail }: { resume: Resume; rail?: boolean }) {
  const contacts = contactParts(resume.basics)
  const name = resume.basics.name.trim()
  return (
    <header className={rail ? "resume-identity rail" : "resume-identity"}>
      <Photo resume={resume} />
      <div>
        <h1>{name || <span className="screen-only resume-placeholder">你的名字</span>}</h1>
        {resume.basics.headline.trim() ? <p className="resume-headline">{resume.basics.headline.trim()}</p> : null}
        {contacts.length ? (
          <p className="resume-contact">
            {contacts.map((item, index) => {
              const href = safeHref(item)
              return (
                <span key={item}>
                  {index > 0 ? <i aria-hidden="true"> · </i> : null}
                  {href ? <a href={href}>{item}</a> : item}
                </span>
              )
            })}
          </p>
        ) : null}
      </div>
    </header>
  )
}

function OrderedSections({
  resume,
  skip = [],
}: {
  resume: Resume
  skip?: SectionKey[]
}) {
  return (
    <>
      {resume.sectionOrder
        .filter((key) => !skip.includes(key))
        .map((key) => {
          const Block = BLOCKS[key]
          return <Block key={key} resume={resume} />
        })}
    </>
  )
}

export function ResumePaper({
  resume,
  pageBreaks = 0,
}: {
  resume: Resume
  pageBreaks?: number
}) {
  const style = {
    "--accent": resume.accent,
    "--margin": `${resume.marginMm}mm`,
    "--body": `${resume.bodyPt}pt`,
  } as CSSProperties

  if (resume.template === "sidebar") {
    return (
      <article className="resume-paper" data-template="sidebar" style={style}>
        <aside className="resume-rail">
          <Identity resume={resume} rail />
          <SkillsBlock resume={resume} plain />
          <HonorsBlock resume={resume} />
        </aside>
        <div className="resume-main">
          <OrderedSections resume={resume} skip={["skills", "honors"]} />
        </div>
        <PageMarks count={pageBreaks} />
      </article>
    )
  }

  return (
    <article className="resume-paper" data-template={resume.template} style={style}>
      <Identity resume={resume} />
      <OrderedSections resume={resume} />
      {!resume.basics.name.trim() && countEmpty(resume) ? (
        <p className="screen-only resume-empty-note">左侧填写后，这里会排成一页 A4。</p>
      ) : null}
      <PageMarks count={pageBreaks} />
    </article>
  )
}

function countEmpty(resume: Resume) {
  return (
    !resume.summary.trim() &&
    resume.education.length === 0 &&
    resume.experience.length === 0 &&
    resume.projects.length === 0
  )
}

function PageMarks({ count }: { count: number }) {
  if (count < 1) return null
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="screen-only resume-page-mark"
          style={{ top: `${(index + 1) * 297}mm` }}
        >
          <span>第 {index + 2} 页</span>
        </div>
      ))}
    </>
  )
}
