import * as React from "react"
import TeamLanyardRail, { type LanyardMember, type TeamLanyardRailLabels } from "@/components/ui/team-lanyard-rail"

type Group = { id: string; title: string; empty: string; members: LanyardMember[] }
const LABELS: TeamLanyardRailLabels = {
  flip: "Toque ou pressione Enter para virar o crachá.",
  back: "Toque de novo ou pressione Esc para voltar.",
  show: "Mostrar crachá de",
  pause: "Pausar apresentação",
  play: "Reproduzir apresentação",
  bio: "Ler perfil completo",
}

export function readTeam(fallback: HTMLElement): Group[] {
  return Array.from(fallback.querySelectorAll<HTMLElement>("[data-team-rail]"), (group) => {
    const heading = group.querySelector("h3")
    const members = Array.from(group.querySelectorAll<HTMLElement>(".team-hanger"), (hanger): LanyardMember => ({
      id: hanger.querySelector(".team-profile")?.id ?? "",
      name: hanger.querySelector(".team-card strong")?.textContent?.trim() ?? "",
      role: hanger.querySelector(".team-front-role")?.textContent?.trim() ?? "",
      team: "LEIAH · IFCE",
      image: hanger.querySelector<HTMLImageElement>("img.team-avatar")?.src,
      bio: hanger.querySelector("[data-team-description]")?.textContent?.trim(),
      links: Array.from(hanger.querySelectorAll<HTMLAnchorElement>(".team-profile-links a"))
        .filter((link) => link.protocol === "https:" || link.protocol === "http:")
        .map((link) => ({ label: link.textContent?.replace(/\s*↗\s*$/, "").trim() ?? "", href: link.href, external: true })),
    }))
    return { id: heading?.id ?? "", title: heading?.textContent?.trim() ?? "", empty: group.querySelector(".team-empty")?.textContent?.trim() ?? "", members }
  })
}

export default function TeamMotion({ groups, fallback }: { groups: Group[]; fallback: HTMLElement }) {
  React.useEffect(() => {
    fallback.hidden = true
    return () => { fallback.hidden = false }
  }, [fallback])
  return <div className="team-motion-groups">
    {groups.map(({ id, title, empty, members }) => <section key={id} aria-labelledby={`${id}-motion-title`}>
      <h3 className="team-motion-group-name" id={`${id}-motion-title`}>{title}</h3>
      {members.length ? <TeamLanyardRail items={members} aria-label={title} stageLabel={title} labels={LABELS} autoplay={members.length > 1}
        caption="Arraste para os lados ou puxe a presilha para baixo. Use as setas do teclado para navegar." />
        : <p className="team-motion-empty">{empty}</p>}
    </section>)}
  </div>
}
