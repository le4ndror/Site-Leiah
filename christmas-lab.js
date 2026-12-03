const labFrame = document.querySelector(".holiday-lab-frame");
const labReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (labFrame && !labReducedMotion.matches) {
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            labFrame.classList.add("snow-settling");
            observer.disconnect();
        }, { rootMargin: "0px 0px -12% 0px" });
        observer.observe(labFrame.querySelector(".holiday-lab-pine--top"));
    } else {
        labFrame.classList.add("snow-settling");
    }
}

if (labFrame) {
    const section = labFrame.closest("#sobre");
    const sides = ["left", "right"].map((edge) => ({
        element: labFrame.querySelector(`.holiday-lab-pine--${edge}`),
        edge,
        moving: false,
    }));

    const release = (side) => {
        if (!side.moving) return;
        side.moving = false;
        side.element.classList.remove("holiday-pine-following");
        side.element.style.removeProperty("--pine-push-x");
        side.element.style.removeProperty("--pine-push-y");
    };
    const releaseAll = () => sides.forEach(release);

    // Observe the cursor from the section so the decoration never intercepts clicks.
    section.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || labReducedMotion.matches) return;
        const frame = labFrame.getBoundingClientRect();
        for (const side of sides) {
            const width = side.element.offsetWidth;
            const distance = side.edge === "left"
                ? event.clientX - frame.left
                : frame.right - event.clientX;
            if (width === 0 || distance < -4 || distance > width + 4
                || event.clientY < frame.top + width * .36 || event.clientY > frame.bottom) {
                release(side);
                continue;
            }
            const push = Math.max(-1, Math.min(1, (distance / width - .5) * 2));
            const direction = side.edge === "left" ? 1 : -1;
            side.moving = true;
            side.element.classList.add("holiday-pine-following");
            side.element.style.setProperty("--pine-push-x", `${push * direction * 11}px`);
            side.element.style.setProperty("--pine-push-y", `${Math.max(-5, Math.min(5, event.movementY * .38))}px`);
        }
    }, { passive: true });
    section.addEventListener("pointerleave", releaseAll);
    section.addEventListener("pointercancel", releaseAll);
    labReducedMotion.addEventListener("change", releaseAll);
}
