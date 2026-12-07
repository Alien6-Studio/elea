// Headless Chrome over the DevTools protocol, with nothing but Node: the browser is found on the machine, started on a
// free port with a throwaway profile, and driven through the global WebSocket.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The Chrome to run: the given path, CHROME_PATH, or the usual install of the platform. */
export function findChrome(given?: string, env = process.env, platform = process.platform): string | undefined {
  if (given) return given;
  if (env.CHROME_PATH) return env.CHROME_PATH;
  const candidates: Record<string, () => string[]> = {
    darwin: () => ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium"],
    win32: () => [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter(Boolean).map((dir) => join(dir!, "Google", "Chrome", "Application", "chrome.exe")),
  };
  const onPath = () => (env.PATH ?? "").split(delimiter).flatMap((dir) => ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"].map((name) => join(dir, name)));
  return (candidates[platform] ?? onPath)().find((path) => existsSync(path));
}

/** The DevTools socket of the first page of the Chrome writing its port into that profile. */
async function firstPage(profile: string) {
  const port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[];
  return targets.find((t) => t.type === "page");
}

interface Message {
  id?: number;
  method?: string;
  result?: Record<string, unknown>;
  error?: { message: string };
}

export class Browser {
  private next = 0;
  private readonly pending = new Map<number, (message: Message) => void>();
  private readonly listeners = new Set<(message: Message) => void>();

  private constructor(private readonly process: ChildProcess, private readonly exited: Promise<void>, private readonly socket: WebSocket, private readonly profile: string) {
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as Message;
      if (message.id === undefined) this.listeners.forEach((listener) => listener(message));
      else this.pending.get(message.id)?.(message);
    });
  }

  static async launch(path: string): Promise<Browser> {
    const profile = await mkdtemp(join(tmpdir(), "elea-check-"));
    const child = spawn(path, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
    // A path that does not run fails at once, not after the wait.
    let failed = false;
    child.once("error", () => (failed = true));
    const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
    // Chrome writes its port once it listens, then opens its first page; until then each step throws and is asked again.
    let target: { webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; i < 120 && !target && !failed; i++) {
      await wait(125);
      target = await firstPage(profile).catch(() => undefined);
    }
    if (!target) {
      child.kill();
      await rm(profile, { recursive: true, force: true });
      throw new Error(`Chrome did not start: ${path}`);
    }
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve);
      socket.addEventListener("error", reject);
    });
    const browser = new Browser(child, exited, socket, profile);
    await browser.send("Page.enable");
    await browser.send("Runtime.enable");
    return browser;
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = ++this.next;
    return new Promise((resolve, reject) => {
      this.pending.set(id, (message) => {
        this.pending.delete(id);
        if (message.error) reject(new Error(`${method}: ${message.error.message}`));
        else resolve(message.result!);
      });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Resolves on the next event of that name, or after the timeout. */
  once(method: string, timeout: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.listeners.delete(listener);
        resolve();
      };
      const listener = (message: Message) => message.method === method && done();
      const timer = setTimeout(done, timeout);
      this.listeners.add(listener);
    });
  }

  /** Evaluates an expression in the page and returns its value. */
  async evaluate<T>(expression: string): Promise<T> {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }) as { result: { value: T }; exceptionDetails?: { exception: { description?: string }; text: string } };
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception.description ?? result.exceptionDetails.text);
    return result.result.value;
  }

  /** Opens a URL at a width, with motion reduced, and waits for the page to load, its fonts to settle and its frames to paint. */
  async open(url: string, width: number, height: number, settle: number) {
    await this.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await this.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const loaded = this.once("Page.loadEventFired", 30_000);
    await this.send("Page.navigate", { url });
    await loaded;
    // Lazy images and scroll-driven reveals load when they are reached: go down the page once, then back to the top.
    await this.evaluate(`(async () => {
      await document.fonts.ready;
      document.documentElement.style.scrollBehavior = "auto";
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo(0, 0);
    })()`);
    await wait(settle);
  }

  async screenshot(): Promise<Uint8Array> {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" }) as { data: string };
    return Buffer.from(data, "base64");
  }

  async close() {
    this.socket.close();
    this.process.kill();
    await this.exited;
    await rm(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
