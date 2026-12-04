document.querySelectorAll('[data-team-rail]').forEach((group) => {
  const rail = group.querySelector('.team-rail');
  const controls = group.querySelector('.team-rail-controls');
  const hangers = [...group.querySelectorAll('.team-hanger')];
  if (!hangers.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active;
  const toggle = (hanger, open, focus = true) => {
    const front = hanger.querySelector('.team-card');
    const back = hanger.querySelector('.team-profile');
    if (open && active && active !== hanger) toggle(active, false, false);
    hanger.classList.toggle('is-flipped', open);
    front.setAttribute('aria-expanded', String(open));
    front.inert = open;
    back.inert = !open;
    active = open ? hanger : undefined;
    if (focus) (open ? back.querySelector('.team-close') : front).focus({ preventScroll: true });
  };
  hangers.forEach((hanger) => {
    const front = hanger.querySelector('.team-card');
    let grab;
    let suppressClick = false;
    hanger.querySelector('.team-profile').inert = true;
    front.addEventListener('click', (event) => {
      if (suppressClick && event.detail !== 0) {
        suppressClick = false;
        return;
      }
      toggle(hanger, true);
    });
    front.addEventListener('dragstart', (event) => event.preventDefault());
    front.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      suppressClick = false;
      if (reduced.matches) return;
      grab = { id: event.pointerId, x: event.clientX, y: event.clientY, pulling: false };
      front.setPointerCapture(event.pointerId);
    });
    front.addEventListener('pointermove', (event) => {
      if (!grab || grab.id !== event.pointerId) return;
      const dy = event.clientY - grab.y;
      if (!grab.pulling) {
        if (dy < 7 || dy < Math.abs(event.clientX - grab.x)) return;
        grab.pulling = true;
        suppressClick = true;
        hanger.classList.add('is-pulling');
      }
      const limit = parseFloat(getComputedStyle(hanger).getPropertyValue('--team-pull-limit')) || 0;
      hanger.style.setProperty('--team-pull', `${limit * (1 - Math.exp(-Math.max(0, dy) / 58))}px`);
    });
    const release = (event) => {
      if (grab?.id !== event.pointerId) return;
      grab = undefined;
      hanger.classList.remove('is-pulling');
      hanger.style.removeProperty('--team-pull');
    };
    front.addEventListener('pointerup', release);
    front.addEventListener('pointercancel', release);
    front.addEventListener('lostpointercapture', release);
    hanger.querySelector('.team-close').addEventListener('click', () => toggle(hanger, false));
    const lanyard = hanger.querySelector('.team-lanyard');
    hanger.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches || hanger === active) return;
      const rect = hanger.getBoundingClientRect();
      lanyard.animate([
        { rotate: '0deg' }, { rotate: event.clientX < rect.left + rect.width / 2 ? '-5deg' : '5deg', offset: .25 },
        { rotate: event.clientX < rect.left + rect.width / 2 ? '2deg' : '-2deg', offset: .6 }, { rotate: '0deg' },
      ], { duration: 620, easing: 'ease-out' });
    });
  });
  group.dataset.enhanced = '';
  group.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && active) { event.preventDefault(); toggle(active, false); }
  });
  const [previous, next] = controls.querySelectorAll('button');
  const sync = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    controls.hidden = max <= 2;
    previous.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= max - 2;
  };
  controls.querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
    rail.scrollBy({ left: Number(button.dataset.scroll) * rail.clientWidth * .82,
      behavior: reduced.matches ? 'instant' : 'smooth' });
  }));
  rail.addEventListener('scroll', sync, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(sync).observe(rail);
  sync();
});
