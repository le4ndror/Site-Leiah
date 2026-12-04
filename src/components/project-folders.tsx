import * as React from "react"
import { ArrowUpRight, X } from "lucide-react"
import GlassFolder, { type ArtRecipe } from "@/components/ui/glass-folder-cards"

export type ProjectLink = { name: string; description: string; logo: string; href: string }
const PROJECT_ART: ArtRecipe = {
  style: "marble",
  colors: ["#08041c", "#0b1638", "#10295b", "#1b438a", "#2c60b3", "#527ec9"],
  scale: .7,
  warp: 3.4,
  gloss: .25,
  veins: .4,
}

function ProjectFolder({ project, index }: { project: ProjectLink; index: number }) {
  const column = React.useRef<HTMLElement>(null)
  const dialog = React.useRef<HTMLDialogElement>(null)
  const previewLabel = React.useId()
  const [width, setWidth] = React.useState(276)
  const host = new URL(project.href).hostname
  React.useLayoutEffect(() => {
    const el = column.current
    if (!el) return
    const fit = () => setWidth(Math.min(320, Math.floor(el.getBoundingClientRect().width)))
    fit()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return <article ref={column} className="project-folder min-w-0 text-center">
    <GlassFolder label={project.name} frontImage={project.logo} art={PROJECT_ART} seed={index + 3}
      meta="Prévia e link" action="none" locale="pt-BR" width={width} appearDelay={Math.min(index * 80, 240)}
      files={[
        { name: "Prévia do projeto", summary: project.description },
        { name: "Acessar projeto", meta: host, href: project.href, external: true },
      ]}
      onFileSelect={(file) => { if (!file.href) dialog.current?.showModal() }} />
    <dialog className="project-preview" ref={dialog} aria-labelledby={previewLabel}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className="project-preview-inner">
        <form method="dialog"><button className="project-preview-close" aria-label="Fechar prévia" autoFocus><X size={21} /></button></form>
        <img className="project-preview-logo" src={project.logo} alt="" width="72" height="72" loading="lazy" />
        <p className="project-preview-kicker">Prévia do projeto</p>
        <h3 id={previewLabel}>{project.name}</h3>
        <p>{project.description}</p>
        <p className="project-preview-domain">{host}</p>
        <a className="project-preview-link" href={project.href} target="_blank" rel="noopener noreferrer" aria-label={`Acessar ${project.name} (nova aba)`}>
          Acessar projeto <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
    </dialog>
  </article>
}

export default function ProjectFolders({ projects, fallback }: { projects: ProjectLink[]; fallback: HTMLElement }) {
  React.useEffect(() => {
    fallback.hidden = true
    return () => { fallback.hidden = false }
  }, [fallback])
  return <div className="project-folder-grid mx-auto grid w-full max-w-[68rem]" aria-label="Pastas dos projetos">
    {projects.map((project, index) => <ProjectFolder key={index} project={project} index={index} />)}
  </div>
}
