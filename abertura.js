(function () {
    const opening = document.querySelector('.leiah-opening');
    if (!opening) return;

    const gallery = opening.querySelector('.gallery');
    const photos = Array.from(opening.querySelectorAll('.backdrop .photo'));
    const ambient = opening.querySelector('.ambient');
    const ambientPhotos = photos.map((photo) => {
        const copy = photo.cloneNode();
        copy.removeAttribute('fetchpriority');
        return copy;
    });
    ambient.replaceChildren(...ambientPhotos);
    const steps = Array.from(opening.querySelectorAll('.step'));
    const playback = opening.querySelector('.playback');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const interval = 3000;
    let current = 0;
    let playing = !reducedMotion.matches;
    let timer;

    function showPhoto(index) {
        current = index;
        photos.forEach((photo, i) => photo.classList.toggle('active', i === index));
        ambientPhotos.forEach((photo, i) => photo.classList.toggle('active', i === index));
        steps.forEach((step, i) => step.setAttribute('aria-pressed', String(i === index)));
    }

    function syncPlayback() {
        window.clearInterval(timer);
        playback.classList.toggle('is-paused', !playing);
        playback.setAttribute('aria-label', playing ? 'Pausar apresentação' : 'Reproduzir apresentação');
        if (playing && !document.hidden) {
            timer = window.setInterval(() => showPhoto((current + 1) % photos.length), interval);
        }
    }

    steps.forEach((step, index) => step.addEventListener('click', () => {
        showPhoto(index);
        syncPlayback();
    }));

    playback.addEventListener('click', () => {
        playing = !playing;
        syncPlayback();
    });

    reducedMotion.addEventListener('change', ({ matches }) => {
        playing = !matches;
        syncPlayback();
    });

    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();
    gallery.hidden = false;
})();
