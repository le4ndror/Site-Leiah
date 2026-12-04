import { createRoot } from "react-dom/client"
import ProjectFolders, { type ProjectLink } from "@/components/project-folders"
import TeamMotion, { readTeam } from "@/components/team-motion"
import "./index.css"

const mount = document.getElementById("project-folders")
const fallback = document.getElementById("project-folders-fallback")
if (mount && fallback) {
  const cards = fallback.querySelectorAll<HTMLElement>(".project-link-card")
  const projects: ProjectLink[] = []
  for (const card of cards) {
    const name = card.querySelector("h3")?.textContent?.trim()
    const description = card.querySelector("p")?.textContent?.trim()
    const logo = card.querySelector("img")?.src
    const link = card.querySelector("a")
    if (name && description && logo && link && ["http:", "https:"].includes(link.protocol)) {
      projects.push({ name, description, logo, href: link.href })
    }
  }
  if (projects.length && projects.length === cards.length) createRoot(mount).render(<ProjectFolders projects={projects} fallback={fallback} />)
}

const teamMount = document.getElementById("team-motion")
const teamFallback = document.getElementById("team-motion-fallback")
if (teamMount && teamFallback) {
  const groups = readTeam(teamFallback)
  if (groups.length && groups.every(({ id, title, members }) => id && title && members.every((member) => member.id && member.name))) {
    createRoot(teamMount, { onUncaughtError: (error) => { teamFallback.hidden = false; console.error(error) } })
      .render(<TeamMotion groups={groups} fallback={teamFallback} />)
  }
}
