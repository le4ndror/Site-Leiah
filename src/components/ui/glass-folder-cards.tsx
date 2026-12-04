"use client"

import * as React from "react"
import { ArrowUpRight, Eye, MoreHorizontal, Plus } from "lucide-react"
import "./glass-folder-cards.css"

export type ArtPreset = "aurora" | "ember" | "dusk" | "glacier" | "verdant"
export type ArtRecipe = {
  style: "marble" | "streak"
  colors: string[]
  scale?: number
  warp?: number
  angle?: number
  gloss?: number
  veins?: number
}
export type FolderArt = ArtPreset | ArtRecipe | "none"
export type FolderFile = { name: string; meta?: string; summary?: string; art?: ArtPreset | ArtRecipe; image?: string; href?: string; external?: boolean }
export type FolderMenuItem = { label: string; onSelect?: () => void; danger?: boolean }
export type GlassFolderProps = {
  label?: string
  meta?: string
  tone?: "light" | "dark"
  art?: FolderArt
  seed?: number
  image?: string
  frontImage?: string
  files?: FolderFile[]
  action?: "add" | "more" | "none"
  onAdd?: (files: FolderFile[]) => FolderFile | void
  onFilesChange?: (files: FolderFile[]) => void
  menu?: FolderMenuItem[]
  labelPlacement?: "bottom-left" | "top-left" | "top-right"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onFileSelect?: (file: FolderFile, index: number) => void
  width?: number
  appear?: boolean
  appearDelay?: number
  className?: string
  style?: React.CSSProperties
  locale?: "en" | "pt-BR"
}

export const ART_PRESETS: Record<ArtPreset, ArtRecipe> = {
  aurora: { style: "streak", colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"], scale: .7, warp: 1.4, angle: -.62, gloss: .18 },
  ember: { style: "marble", colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"], scale: .62, warp: 3.2, angle: -.5, gloss: .55, veins: .6 },
  dusk: { style: "marble", colors: ["#120c18", "#3e2850", "#8f6c9c", "#2b1a24", "#b3502f", "#eab08a", "#fbe7d2"], scale: .75, warp: 3.6, angle: .8, gloss: .5, veins: .5 },
  glacier: { style: "streak", colors: ["#f7f8fa", "#d9e2ea", "#9fb4c7", "#e8edf2", "#bccbd8", "#ffffff"], scale: .7, warp: 1.6, angle: .35, gloss: .25 },
  verdant: { style: "marble", colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"], scale: .7, warp: 3.4, angle: 2.1, gloss: .5, veins: .5 },
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "")
  if (h.length === 3) h = h.replace(/./g, (digit) => digit + digit)
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x808080
  return [n >> 16, (n >> 8) & 255, n & 255]
}
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function hashString(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
export function fanSlot(index: number, count: number) {
  return count <= 1 ? 0 : index / (count - 1) * 2 - 1
}

type ArtJob = { width: number; height: number; pixels: Uint8ClampedArray<ArrayBuffer>; step: (rows: number) => boolean }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (n: number) => n * n * (3 - 2 * n)

/** Seeded, domain-warped noise, then shaded as a liquid surface. */
export function createArtJob(width: number, height: number, recipe: ArtRecipe, seed: number): ArtJob {
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height))
  const stops = (recipe.colors.length >= 2 ? recipe.colors : ["#332b69", "#e8ddff"]).map(hexToRgb)
  const random = rng(seed)
  const table = Float32Array.from({ length: 4096 }, () => random() * 2 - 1)
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y)
    const i = (a: number, b: number) => (a & 63) + ((b & 63) << 6)
    return lerp(lerp(table[i(ix, iy)], table[i(ix + 1, iy)], smooth(x - ix)),
      lerp(table[i(ix, iy + 1)], table[i(ix + 1, iy + 1)], smooth(x - ix)), smooth(y - iy))
  }
  const fbm = (x: number, y: number) => noise(x, y) * .56 + noise(1.6 * x + 1.1 * y + 8, 1.6 * y - 1.1 * x) * .29 + noise(x * 4 - 5, y * 4 + 12) * .15
  const scale = (recipe.scale ?? .7) * 4 / Math.min(w, h)
  const warp = recipe.warp ?? 3
  const a = (recipe.angle ?? 0) + random() * .3
  const cos = Math.cos(a), sin = Math.sin(a)
  const ox = random() * 30, oy = random() * 30
  const field = new Float32Array(w * h)
  const pixels = new Uint8ClampedArray(w * h * 4)
  let row = 0, min = Infinity, max = -Infinity
  const step = (rows: number) => {
    const end = Math.min(h * 2, row + Math.max(1, rows))
    for (; row < end; row++) {
      const y = row % h
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (row < h) {
          const u = (x * cos - y * sin) * scale * (recipe.style === "streak" ? .12 : 1) + ox
          const v = (x * sin + y * cos) * scale + oy
          const p = fbm(u, v), q = fbm(u + 16, v + 9)
          const f = fbm(u + warp * fbm(u + p, v + q), v + warp * fbm(u + q + 4, v + p))
          field[i] = f
          min = Math.min(min, f); max = Math.max(max, f)
        } else {
          const t = (field[i] - min) / (max - min || 1)
          const band = Math.max(0, Math.min(stops.length - 1, t * (stops.length - 1)))
          const j = Math.min(stops.length - 2, Math.floor(band))
          const dx = field[y * w + Math.min(w - 1, x + 1)] - field[i]
          const dy = field[Math.min(h - 1, y + 1) * w + x] - field[i]
          const light = .98 + Math.tanh((dx - dy) * 12) * (recipe.gloss ?? .4) * .35 - (recipe.veins ?? 0) * Math.pow(Math.abs(Math.sin(t * 50)), 15) * .13
          for (let k = 0; k < 3; k++) pixels[i * 4 + k] = lerp(stops[j][k], stops[j + 1][k], smooth(band - j)) * light
          pixels[i * 4 + 3] = 255
        }
      }
    }
    return row === h * 2
  }
  return { width: w, height: h, pixels, step }
}

const artCache = new Map<string, Promise<HTMLCanvasElement>>()
const queue: { job: ArtJob; done: (canvas: HTMLCanvasElement) => void }[] = []
function paintTick() {
  const until = performance.now() + 6
  while (queue.length && performance.now() < until) {
    const { job, done } = queue[0]
    if (job.step(4)) {
      queue.shift()
      const canvas = document.createElement("canvas")
      canvas.width = job.width
      canvas.height = job.height
      canvas.getContext("2d")?.putImageData(new ImageData(job.pixels, job.width, job.height), 0, 0)
      done(canvas)
    }
  }
  if (queue.length) requestAnimationFrame(paintTick)
}
function paint(key: string, seed: number, sheet: boolean) {
  const id = JSON.stringify([key, seed, sheet])
  let entry = artCache.get(id)
  if (!entry) {
    entry = new Promise((done) => {
      if (!queue.length) requestAnimationFrame(paintTick)
      queue.push({ job: createArtJob(sheet ? 204 : 255, sheet ? 138 : 204, JSON.parse(key), seed), done })
    })
    artCache.set(id, entry)
    if (artCache.size > 32) {
      const oldest = artCache.keys().next().value
      if (oldest !== undefined) artCache.delete(oldest)
    }
  }
  return entry
}
function ArtCanvas({ art, seed, sheet = false }: { art: ArtPreset | ArtRecipe; seed: number; sheet?: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const recipe = JSON.stringify(typeof art === "string" ? ART_PRESETS[art] : art)
  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let active = true
    canvas.removeAttribute("data-ready")
    void paint(recipe, seed, sheet).then((src) => {
      if (!active) return
      canvas.width = src.width
      canvas.height = src.height
      canvas.getContext("2d")?.drawImage(src, 0, 0)
      canvas.setAttribute("data-ready", "")
    })
    return () => { active = false }
  }, [recipe, seed, sheet])
  return <canvas ref={ref} className="gf-art" aria-hidden="true" />
}

const BACK_PATH = "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0H318A22 22 0 0 1 340 22V250A22 22 0 0 1 318 272H22A22 22 0 0 1 0 250Z"
const FRONT_PATH = "M0 22A22 22 0 0 1 22 0H118C144 0 146 32 172 32H318A22 22 0 0 1 340 54V176A22 22 0 0 1 318 198H22A22 22 0 0 1 0 176Z"
const HEADROOM = 112
const SAMPLE_FILES: FolderFile[] = [{ name: "Cover — final", meta: "PNG · 4.8 MB", art: "ember" }, { name: "Moodboard", meta: "24 images", art: "dusk" }, { name: "Brief.pdf", meta: "PDF · 1.2 MB" }]

export default function GlassFolder({ label = "My Files", meta, tone = "light", art = "aurora", seed = 3, image, frontImage,
  files: initialFiles = SAMPLE_FILES, action = "add", onAdd, onFilesChange, menu = [], labelPlacement = "bottom-left",
  open: controlled, defaultOpen = false, onOpenChange, onFileSelect, width = 340, appear = true, appearDelay = 0,
  className, style, locale = "en" }: GlassFolderProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const hit = React.useRef<HTMLButtonElement>(null)
  const key = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const [files, setFiles] = React.useState(initialFiles)
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const open = controlled ?? internalOpen
  const [entered, setEntered] = React.useState(!appear)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [dropped, setDropped] = React.useState(-1)
  const pt = locale === "pt-BR"
  const openLabel = open ? (pt ? "Fechar pasta" : "Close folder") : (pt ? "Abrir pasta" : "Open folder")
  const toggle = React.useCallback((next: boolean) => {
    if (controlled === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }, [controlled, onOpenChange])

  React.useEffect(() => {
    const el = root.current
    if (!appear || !el || typeof IntersectionObserver === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setEntered(true)
      return
    }
    let timer = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        timer = window.setTimeout(() => setEntered(true), appearDelay)
      }
    }, { threshold: .15 })
    observer.observe(el)
    return () => { observer.disconnect(); window.clearTimeout(timer) }
  }, [appear, appearDelay])

  React.useEffect(() => {
    if (!open && !menuOpen) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setMenuOpen(false); if (open) toggle(false) }
      else if (menuOpen && !menuRef.current?.contains(event.target as Node) && !key.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open, menuOpen, toggle])

  React.useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector("button")?.focus()
  }, [menuOpen])

  function addFile() {
    const file = onAdd?.(files) || { name: (pt ? "Sem título " : "Untitled ") + (files.length + 1) }
    const next = [...files, file]
    setDropped(files.length)
    setFiles(next)
    onFilesChange?.(next)
  }

  const start = Math.max(0, files.length - 4)
  const visible = files.slice(start)
  const metaLine = meta ?? `${files.length} ${files.length === 1 ? "item" : pt ? "itens" : "items"}`
  const k = width / 340
  return (
    <div ref={root} className={["gf-root", className].filter(Boolean).join(" ")}
      data-tone={tone} data-open={open || undefined} data-entered={entered || undefined} data-place={labelPlacement}
      style={{ width, height: (272 + HEADROOM) * k, ...style }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || (!menuOpen && !open)) return
        event.stopPropagation()
        if (menuOpen) { setMenuOpen(false); key.current?.focus() }
        else { toggle(false); hit.current?.focus() }
      }}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return
        const { currentTarget: el, clientX, clientY } = event
        const r = el.getBoundingClientRect()
        el.style.setProperty("--gf-x", `${((clientX - r.left) / r.width - .5) * 2}`)
        el.style.setProperty("--gf-y", `${((clientY - r.top) / r.height - .5) * 2}`)
      }}
      onPointerLeave={(event) => { event.currentTarget.style.removeProperty("--gf-x"); event.currentTarget.style.removeProperty("--gf-y") }}>
      <div className="gf-stage" style={{ transform: `translateY(${HEADROOM * k}px) scale(${k})` }}>
        <div className="gf-tilt">
          <div className="gf-shadow" aria-hidden="true" />
          <div className="gf-back" style={{ clipPath: `path('${BACK_PATH}')` }} aria-hidden="true">
            {image ? <img className="gf-art" src={image} alt="" draggable={false} /> : entered && art !== "none" ? <ArtCanvas art={art} seed={seed} /> : null}
          </div>
          <svg className="gf-rim gf-back-rim" viewBox="0 0 340 272" aria-hidden="true"><path d={BACK_PATH} /></svg>
          <div className="gf-front" style={{ clipPath: `path('${FRONT_PATH}')` }}>
            <div className="gf-tint" aria-hidden="true" />
            <svg className="gf-rim gf-front-rim" viewBox="0 0 340 198" aria-hidden="true"><path d={FRONT_PATH} /></svg>
            <button ref={hit} type="button" className="gf-hit" aria-expanded={open} aria-controls={`${id}-files`}
              aria-label={`${openLabel}: ${label}`} onClick={() => { setMenuOpen(false); toggle(!open) }} />
            <span className="gf-label">
              {frontImage && <img className="gf-logo" src={frontImage} alt="" loading="lazy" draggable={false} />}
              <span className="gf-label-copy"><span className="gf-title">{label}</span><span className="gf-meta" key={metaLine}>{metaLine}</span></span>
            </span>
          </div>
          <div id={`${id}-files`} className="gf-files" role="list" aria-label={pt ? `Conteúdo de ${label}` : `${label} contents`} inert={!open}>
            {visible.map((file, i) => {
              const index = start + i
              const picture = Boolean(file.image || file.art)
              const contents = <>
                {file.image ? <img className="gf-art" src={file.image} alt="" loading="lazy" draggable={false} /> : entered && file.art ? <ArtCanvas art={file.art} seed={hashString(file.name)} sheet /> : null}
                <span className="gf-sheet-copy">
                  <span className="gf-sheet-head">{file.href ? <ArrowUpRight size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}<strong>{file.name}</strong>{file.meta && <small>{file.meta}</small>}</span>
                  {file.summary && <span className="gf-summary">{file.summary}</span>}
                </span>
              </>
              const common = {
                className: `gf-sheet${picture ? " gf-sheet--art" : ""}${index === dropped ? " gf-sheet--drop" : ""}`,
                style: { "--gf-slot": fanSlot(i, visible.length), "--gf-depth": visible.length - 1 - i, zIndex: i + 1 } as React.CSSProperties,
                onClick: () => onFileSelect?.(file, index),
                onAnimationEnd: () => { if (index === dropped) setDropped(-1) },
              }
              return <div key={index} role="listitem" className="gf-slot">
                {file.href ? <a {...common} href={file.href} target={file.external ? "_blank" : undefined} rel={file.external ? "noopener noreferrer" : undefined}
                  aria-label={file.external ? `${file.name} (${pt ? "nova aba" : "new tab"})` : undefined}>{contents}</a>
                  : <button {...common} type="button">{contents}</button>}
              </div>
            })}
          </div>
          {action !== "none" && <button ref={key} type="button" className="gf-key"
            aria-label={action === "add" ? (pt ? "Adicionar folha" : "Add a file") : (pt ? "Mais opções" : "More options")}
            aria-haspopup={action === "more" ? "menu" : undefined} aria-expanded={action === "more" ? menuOpen : undefined}
            aria-controls={action === "more" ? `${id}-menu` : undefined}
            onClick={() => action === "add" ? addFile() : setMenuOpen(!menuOpen)}>
            {action === "add" ? <Plus size={25} /> : <MoreHorizontal size={25} />}
          </button>}
          {action === "more" && <div ref={menuRef} id={`${id}-menu`} className="gf-menu" role="menu" hidden={!menuOpen}
            aria-label={pt ? `Opções de ${label}` : `${label} options`}
            onKeyDown={(event) => {
              const buttons = Array.from(menuRef.current?.querySelectorAll("button") ?? [])
              const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
              const next = { ArrowDown: at + 1, ArrowUp: at + buttons.length - 1, Home: 0, End: buttons.length - 1 }[event.key]
              if (next !== undefined && buttons.length) { event.preventDefault(); buttons[next % buttons.length]?.focus() }
              if (event.key === "Tab") { key.current?.focus(); setMenuOpen(false) }
            }}>
            {[{ label: openLabel, onSelect: () => toggle(!open) }, ...menu].map((item, i) => <button key={i} type="button" role="menuitem" tabIndex={-1}
              data-danger={item.danger || undefined} onClick={() => { setMenuOpen(false); key.current?.focus(); item.onSelect?.() }}>{item.label}</button>)}
          </div>}
        </div>
      </div>
    </div>
  )
}
