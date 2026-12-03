/* A tela seguinte sobe no fluxo normal, sobre a anterior presa no fim. */
(function () {
  const sections = Array.from(document.querySelectorAll("[data-flow-section]"));
  if (sections.length < 2) return;

  const outgoing = sections.slice(0, -1);
  const measure = () => outgoing.forEach((section) => {
    section.style.setProperty("--flow-height", `${section.offsetHeight}px`);
  });
  measure();
  outgoing.forEach((section) => section.classList.add("flow-hold"));
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(measure);
    outgoing.forEach((section) => observer.observe(section));
  }
  window.addEventListener("resize", measure, { passive: true });

  // O zoom da marca é um extra; a sobreposição não precisa do GSAP.
  if (!(window.gsap && window.ScrollTrigger)) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  // Segura a abertura enquanto o nome cresce. Depois libera a rolagem
  // normal até a linha do tempo; ao subir, o movimento se inverte.
  mm.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
    const opening = sections[0].querySelector(".leiah-opening");
    const panel = opening?.querySelector(".opening-panel");
    const word = panel?.querySelector(".title-brand");
    if (!word) return;

    const chrome = opening.querySelectorAll(".masthead, .gallery, .title-expansion");
    const photos = opening.querySelectorAll(".ambient, .backdrop");

    gsap.timeline({
      scrollTrigger: {
        id: "leiah-opening-zoom",
        trigger: sections[0],
        pin: opening,
        start: "top top",
        end: () => "+=" + Math.round(Math.max(270, Math.min(620, opening.offsetHeight * 0.66))),
        scrub: true,
        invalidateOnRefresh: true,
      },
    })
      .to(chrome, { autoAlpha: 0, y: -20, duration: 0.48, ease: "power1.out" }, 0)
      .to(photos, { opacity: 0.18, duration: 0.86, ease: "power1.out" }, 0)
      .to(word, {
        x: () => (panel.clientWidth - word.offsetWidth) / 2 - word.offsetLeft,
        y: () => (panel.clientHeight - word.offsetHeight) / 2 - word.offsetTop,
        scale: 2.05,
        duration: 1,
        ease: "power2.inOut",
      }, 0);

    gsap.to(word, {
      opacity: 0,
      ease: "none",
      scrollTrigger: { trigger: sections[1], start: "top 95%", end: "top 40%", scrub: true },
    });
  });

})();
