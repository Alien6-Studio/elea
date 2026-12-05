/** A position belongs to the subject. It can represent degrees, sheets or another measured quantity. */
export interface ReaderAxis {
  min: number;
  max: number;
  step: number;
  initial: number;
}

export const studioOperations = {
  aperture: { label: "Turn the light", min: -24, max: 24, step: 12, initial: 0 },
  impressions: { label: "Lift the violet ink", initial: false },
  resonance: { label: "Advance the phase", min: 0, max: 360, step: 1, initial: 90 },
} as const;

function checkAxis(axis: ReaderAxis) {
  if (![axis.min, axis.max, axis.step, axis.initial].every(Number.isFinite) || axis.min > axis.max ||
      axis.step <= 0 || axis.initial < axis.min || axis.initial > axis.max) throw new RangeError("Invalid reader axis");
}

/** Mount on a native labelled range. The resting position is painted synchronously. */
export function bindReaderRange(input: HTMLInputElement, axis: ReaderAxis, paint: (value: number) => void) {
  checkAxis(axis);
  input.min = String(axis.min);
  input.max = String(axis.max);
  input.step = String(axis.step);
  input.value = String(axis.initial);
  const update = () => paint(input.valueAsNumber);
  update();
  input.addEventListener("input", update);
  return () => input.removeEventListener("input", update);
}

/** Lift and replace a layer with a native button. Preserve its accessible name. */
export function bindReaderToggle(button: HTMLButtonElement, initial: boolean, paint: (lifted: boolean) => void) {
  function show(lifted: boolean) {
    button.setAttribute("aria-pressed", String(lifted));
    paint(lifted);
  }
  const toggle = () => show(button.getAttribute("aria-pressed") !== "true");
  show(initial);
  button.addEventListener("click", toggle);
  return () => button.removeEventListener("click", toggle);
}

/** Read a bounded sequence in either direction. Paint one state per explicit activation. */
export function bindReaderSteps(previous: HTMLButtonElement, next: HTMLButtonElement, axis: ReaderAxis, paint: (value: number) => void) {
  checkAxis(axis);
  const steps = (value: number) => Number(((value - axis.min) / axis.step).toPrecision(14));
  const last = Math.ceil(steps(axis.max));
  let index = axis.initial === axis.max ? last : steps(axis.initial);
  if (!Number.isSafeInteger(index) || !Number.isSafeInteger(last)) throw new RangeError("Initial position must be a sequence stop");
  function show() {
    const value = index === last ? axis.max : axis.min + index * axis.step;
    previous.disabled = index === 0;
    next.disabled = index === last;
    paint(value);
  }
  const back = () => { index = Math.max(0, index - 1); show(); };
  const forward = () => { index = Math.min(last, index + 1); show(); };
  show();
  previous.addEventListener("click", back);
  next.addEventListener("click", forward);
  return () => {
    previous.removeEventListener("click", back);
    next.removeEventListener("click", forward);
  };
}
