/** Play a silent film once when it enters view. Native controls remain available throughout. */
export function observeAmbientFilm(video) {
    const view = video.ownerDocument.defaultView;
    if (!view?.IntersectionObserver || !view.matchMedia)
        return () => { };
    const preference = view.matchMedia("(prefers-reduced-motion: reduce)");
    let started = false;
    const observer = new view.IntersectionObserver(entries => {
        const visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5);
        if (!visible || preference.matches || video.ownerDocument.hidden) {
            if (started && !video.paused)
                video.pause();
            return;
        }
        if (started || !video.paused || video.currentTime > 0)
            return;
        started = true;
        video.muted = true;
        void video.play().catch(() => { });
    }, { threshold: [0, 0.5] });
    function pauseAutomaticPlayback() {
        if (started && (preference.matches || video.ownerDocument.hidden))
            video.pause();
    }
    observer.observe(video);
    preference.addEventListener("change", pauseAutomaticPlayback);
    video.ownerDocument.addEventListener("visibilitychange", pauseAutomaticPlayback);
    return () => {
        observer.disconnect();
        preference.removeEventListener("change", pauseAutomaticPlayback);
        video.ownerDocument.removeEventListener("visibilitychange", pauseAutomaticPlayback);
    };
}
//# sourceMappingURL=ambient.js.map