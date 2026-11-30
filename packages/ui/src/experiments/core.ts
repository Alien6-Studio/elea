type VariantMap = Readonly<Record<string, unknown>>;
type Arm<Variants extends VariantMap> = Extract<keyof Variants, string>;

export interface ExperimentDefinition<Variants extends VariantMap> {
  readonly key: string;
  readonly revision: string;
  readonly variants: Variants;
  readonly fallback: Arm<Variants>;
}

export interface ExperimentRequest {
  readonly key: string;
  readonly revision: string;
  readonly subject: string;
}

/** Supplies an arm key selected by the host's provider. A null result uses the fallback. */
export type ExperimentResolver = (request: ExperimentRequest) => string | null | Promise<string | null>;

export interface ExperimentSnapshot<Key extends string = string> {
  readonly key: string;
  readonly revision: string;
  readonly arm: Key;
  readonly origin: "assigned" | "fallback";
}

export interface ExperimentSelection<Variants extends VariantMap> {
  readonly value: Variants[Arm<Variants>];
  readonly snapshot: ExperimentSnapshot<Arm<Variants>>;
  /** The Observe experiment context for a provider assignment. */
  readonly experiment: Pick<ExperimentSnapshot<Arm<Variants>>, "key" | "revision" | "arm"> | null;
}

/** Declares local, typed design values. Treat the definition as immutable and revise it when the values change. */
export function defineExperiment<const Variants extends VariantMap>(
  definition: ExperimentDefinition<Variants>,
): ExperimentDefinition<Variants> {
  if (!definition.key.trim() || !definition.revision.trim()) throw new TypeError("An experiment needs a key and a revision.");
  if (!Object.hasOwn(definition.variants, definition.fallback)) throw new TypeError("The experiment fallback must name a declared arm.");
  return definition;
}

function makeSnapshot<Variants extends VariantMap>(
  definition: ExperimentDefinition<Variants>, arm: unknown,
): ExperimentSnapshot<Arm<Variants>> {
  const { key, revision, variants, fallback } = definition;
  if (typeof arm === "string" && Object.hasOwn(variants, arm)) {
    return { key, revision, arm: arm as Arm<Variants>, origin: "assigned" };
  }
  return { key, revision, arm: fallback, origin: "fallback" };
}

/** Resolves before rendering. Missing subjects, absent assignments and provider failures use the local fallback. */
export async function resolveExperiment<Variants extends VariantMap>(
  definition: ExperimentDefinition<Variants>, subject?: string | null, resolve?: ExperimentResolver,
): Promise<ExperimentSnapshot<Arm<Variants>>> {
  let arm: string | null = null;
  if (resolve && subject?.trim()) {
    try {
      arm = await resolve({ key: definition.key, revision: definition.revision, subject });
    } catch {
      // An unavailable provider leaves the application on its declared fallback.
    }
  }
  return makeSnapshot(definition, arm);
}

/** Validates a transported snapshot and reads the selected value from the local definition. */
export function readExperiment<Variants extends VariantMap>(
  definition: ExperimentDefinition<Variants>, value?: unknown,
): ExperimentSelection<Variants> {
  const candidate = value && typeof value === "object" ? value as Partial<ExperimentSnapshot> : undefined;
  const arm = candidate?.origin === "assigned" && candidate.key === definition.key && candidate.revision === definition.revision
    ? candidate.arm : null;
  const snapshot = makeSnapshot(definition, arm);
  return {
    snapshot,
    value: definition.variants[snapshot.arm],
    experiment: snapshot.origin === "assigned" ? { key: snapshot.key, revision: snapshot.revision, arm: snapshot.arm } : null,
  };
}
