import { exposePlates } from "./exposure.mjs";
import { filmLoop, trace } from "./orbits.mjs";
import { bindReaderRange, studioOperations } from "./reader.js";
const canvas = document.querySelector(".phase-plane canvas");
const plate = canvas.parentElement;
const controls = document.querySelector(".phase-control");
const slider = controls.querySelector("input");
const output = controls.querySelector("output");
const toggle = controls.querySelector("button");
const track = document.querySelector(".phase-track");
const ctx = canvas.getContext("2d");
if (ctx) {
  let filaments = 83, degreesPerSecond = 22, winding = 0;
  let phase = Number(slider.value),
    request = 0,
    last = 0;
  function paint() {
    const rect = plate.getBoundingClientRect();
    const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * scale));
    const height = Math.max(1, Math.round(rect.height * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = width / 950;
    trace(
      winding,
      filaments,
      0,
      (points, color) => {
        ctx.beginPath();
        for (const [i, [x, y]] of points.entries()) {
          if (i === 0) ctx.moveTo(x * width, y * height);
          else ctx.lineTo(x * width, y * height);
        }
        ctx.closePath();
        ctx.strokeStyle = color;
        ctx.stroke();
      },
      420,
      (1 - Math.cos((phase * Math.PI) / 180)) / 2,
    );
    track.style.setProperty("--read-head", (100 * phase) / 360 + "%");
    slider.value = String(Math.round(phase));
    output.value = slider.value + "°";
    slider.setAttribute("aria-valuetext", slider.value + " degrees");
  }
  function stop() {
    cancelAnimationFrame(request);
    request = 0;
    last = 0;
    toggle.textContent = "Play cycle";
    toggle.setAttribute("aria-pressed", "false");
  }
  function frame(time) {
    if (!last || time - last >= 55) {
      phase = (phase + Math.min(last ? time - last : 0, 120) * degreesPerSecond / 1000) % 360;
      last = time;
      paint();
    }
    request = requestAnimationFrame(frame);
  }
  function showCanvas() {
    canvas.hidden = false;
    plate.querySelector("img").style.opacity = "0";
    paint();
  }
  canvas.addEventListener("edition:weave", ({ detail }) => {
    stop();
    winding = ["2 : 3", "3 : 5", "1 : 4"].indexOf(detail.winding);
    filaments = detail.count;
    degreesPerSecond = detail.speed;
    phase = detail.phase;
    if (filaments === 83 && phase === 90 && winding === 0) {
      paint();
      canvas.hidden = true;
      plate.querySelector("img").style.removeProperty("opacity");
    } else {
      showCanvas();
    }
  });
  bindReaderRange(slider, studioOperations.resonance, value => {
    stop();
    if (canvas.hidden && value === phase) return;
    phase = value;
    showCanvas();
  });
  toggle.addEventListener("click", () => {
    if (request) {
      stop();
      return;
    }
    showCanvas();
    toggle.textContent = "Pause cycle";
    toggle.setAttribute("aria-pressed", "true");
    request = requestAnimationFrame(frame);
  });
  new ResizeObserver(() => {
    if (!canvas.hidden) paint();
  }).observe(plate);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  globalThis
    .matchMedia("(prefers-reduced-motion: reduce)")
    .addEventListener("change", stop);
  controls.hidden = false;
}

exposePlates((plate, preference) => {
  const film = plate.querySelector(".live-threads");
  const dot = plate.querySelector(".return-dot circle");
  const paths = film?.querySelectorAll("path");
  const upright = globalThis.matchMedia("(max-width: 650px)");
  const duration = film ? 3400 : 2100;
  let start;
  function expose(time) {
    const bounds = plate.getBoundingClientRect();
    if (document.hidden || preference.matches || bounds.bottom <= 0 || bounds.top >= innerHeight) {
      plate.classList.remove("is-exposed");
      if (film) film.style.opacity = "0";
      return;
    }
    start ??= time;
    const t = Math.min(1, (time - start) / duration);
    if (film) {
      film.setAttribute("viewBox", upright.matches ? "0 0 640 760" : "0 0 1680 660");
      paths.forEach((path, i) => {
        const points = filmLoop(t, i * 2 - 1, upright.matches, 160);
        path.setAttribute("d", "M" + points.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join("L") + "Z");
      });
      film.style.opacity = String(Math.min(1, t * 10, (1 - t) * 10));
    } else if (dot) {
      const angle = t * 2 * Math.PI;
      dot.setAttribute("cx", String(205 + 181 * Math.sin(2 * angle)));
      dot.setAttribute("cy", String(102 + 88 * Math.sin(3 * angle)));
    }
    if (t < 1) requestAnimationFrame(expose);
  }
  requestAnimationFrame(expose);
});
