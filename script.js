/* ================== Transições entre telas (scroll) ==================
   Efeito "full screen scroll FX": quando a próxima tela chega, a atual some
   (fade + leve deslocamento para cima) e a nova aparece (fade + escala 1.04 → 1).
   A animação é por tempo (não acompanha o scroll) e volta ao rolar para cima.
   A tela que sai continua visível por baixo (não escurece ao voltar).
   ===================================================================== */
(function () {
  if (!(window.gsap && window.ScrollTrigger)) return; // sem GSAP, as telas só rolam normalmente

  gsap.registerPlugin(ScrollTrigger);

  const sections = gsap.utils.toArray("[data-flow-section]");
  if (sections.length < 2) return;

  /* ---------- ajustes ---------- */
  const FX = {
    mode: "fade",     // "fade" ou "wipe" (a nova tela abre de baixo para cima)
    change: 0.7,      // duração da troca (segundos)
    parallax: 4,      // % da altura da tela que a tela que sai desloca
    trigger: "top 80%" // quando a próxima tela começa a trocar
  };

  const mm = gsap.matchMedia();

  // Segura a abertura enquanto o nome cresce. Depois libera a rolagem
  // normal até a linha do tempo; ao subir, o movimento se inverte.
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const opening = sections[0].querySelector(".leiah-opening");
    const panel = opening?.querySelector(".opening-panel");
    const word = panel?.querySelector(".title-brand");
    if (!word) return;

    const chrome = opening.querySelectorAll(".masthead, .gallery, .title-expansion");
    const photos = opening.querySelectorAll(".ambient, .backdrop");
    const narrow = () => window.innerWidth < 960;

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
        scale: () => narrow() ? Math.max(1, Math.min(1.65, panel.clientWidth * 0.93 / word.offsetWidth)) : 2.05,
        duration: 1,
        ease: "power2.inOut",
      }, 0);

    gsap.to(word, {
      opacity: 0,
      ease: "none",
      scrollTrigger: { trigger: sections[1], start: "top 95%", end: "top 40%", scrub: true },
    });
  });

  // No celular, a tela anterior some antes de a próxima aparecer.
  // Anime só os elementos visuais, mantendo intacta a geometria do palco sticky.
  mm.add("(width < 960px) and (prefers-reduced-motion: no-preference)", () => {
    const opening = sections[0].querySelector("[data-flow-inner]");
    const timelinePin = sections[1].querySelector(".tl-pin");
    const timelineCard = timelinePin?.querySelector(".tl-card");
    const portfolio = sections[2]?.querySelector(".hero");
    if (!opening || !timelineCard || !portfolio) return;

    [[opening, timelineCard, sections[1]], [timelinePin, portfolio, sections[2]]].forEach(([outgoing, incoming, section]) => {
      gsap.set(incoming, { autoAlpha: 0, scale: 1.04, y: 8 });
      gsap.timeline({
        scrollTrigger: { trigger: section, start: "top bottom", end: "top top", scrub: true }
      })
        .to(outgoing, { autoAlpha: 0, duration: 0.45, ease: "power1.in" }, 0)
        .to(incoming, { autoAlpha: 1, scale: 1, y: 0, duration: 0.55, ease: "power2.out" }, 0.45);
    });
  });

  mm.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
    const entering = [];

    sections.forEach((section, i) => {
      gsap.set(section, { zIndex: i + 1 });

      // a tela atual fica fixada enquanto a próxima passa por cima dela
      if (i > 0 && i < sections.length - 1) {
        ScrollTrigger.create({
          trigger: section,
          start: "bottom bottom",
          end: () => "+=" + window.innerHeight,
          pin: true,
          pinSpacing: false,
        });
      }

      if (i === 0) return;

      const prevInner = sections[i - 1].querySelector("[data-flow-inner]");
      const inner = section.querySelector("[data-flow-inner]");
      if (!prevInner || !inner) return;
      entering.push(inner);

      const vh = () => window.innerHeight;
      const tl = gsap.timeline({
        defaults: { duration: FX.change },
        scrollTrigger: {
          trigger: section,
          start: FX.trigger,
          toggleActions: "play none none reverse",
        },
      });

      if (FX.mode === "wipe") {
        tl.fromTo(inner, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", ease: "power3.out" }, 0)
          .to(prevInner, { opacity: 0, duration: FX.change * 0.8, ease: "power2.out" }, 0);
      } else {
        tl.fromTo(
          inner,
          { opacity: 0, scale: 1.04, y: () => vh() * 0.01 },
          { opacity: 1, scale: 1, y: 0, ease: "power2.out" },
          0
        );
        // a tela anterior NÃO apaga mais: a nova aparece por cima dela e, ao voltar,
        // a anterior já está visível (antes ela ficava escura até a animação terminar)
      }
    });

    // o eixo da escala fica no meio da primeira "altura de tela"
    // (telas altas, como a timeline, não escalam a partir do centro da seção inteira)
    const setOrigin = () => {
      entering.forEach((inner) => {
        const h = Math.min(inner.offsetHeight, window.innerHeight);
        gsap.set(inner, { transformOrigin: "50% " + h / 2 + "px" });
      });
    };
    setOrigin();
    ScrollTrigger.addEventListener("refreshInit", setOrigin);

    ScrollTrigger.refresh();

    return () => ScrollTrigger.removeEventListener("refreshInit", setOrigin);
  });
})();
