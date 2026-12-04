import type { ExperimentResolver } from "./core.js";

export interface CodeSignalResolverOptions {
  readonly origin: string;
  readonly apiKey: string;
  readonly request?: typeof fetch;
}

/** Connects ELEA to Code Signal's server-side assignment endpoint. Create this resolver on the server. */
export function createCodeSignalResolver({ origin, apiKey, request = fetch }: CodeSignalResolverOptions): ExperimentResolver {
  if (globalThis.window !== undefined) throw new Error("Create the Code Signal resolver on the server.");
  const base = new URL(origin);
  if (base.protocol !== "https:" || base.username || base.password || !apiKey.trim()) {
    throw new TypeError("Code Signal requires an HTTPS origin and a server API key.");
  }

  return async ({ key, subject }) => {
    if (!/^[a-z0-9_-]+$/.test(key) || !subject.trim()) return null;
    const url = new URL(`/sdk/v1.2/experiments/${key}/variant`, base.origin);
    url.searchParams.set("userId", subject);
    const response = await request(url, {
      headers: { "x-api-key": apiKey, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const result: unknown = await response.json();
    return result && typeof result === "object" && "variantKey" in result && typeof result.variantKey === "string"
      ? result.variantKey : null;
  };
}
