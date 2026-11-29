import { useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Button, Sheet, ToastProvider, Tooltip, useToast } from "@alien6-studio/elea-ui";

function CopyCode({ block }: Readonly<{ block: HTMLElement }>) {
  const { toast } = useToast();
  const copy = () => navigator.clipboard.writeText(block.querySelector("code")?.textContent ?? "").then(
    () => toast({ title: "Code copied", tone: "success" }),
    () => toast({ title: "The browser refused the copy", description: "Select the code to copy it.", tone: "danger" }),
  );
  return (
    <Tooltip content="Copy to the clipboard">
      <Button variant="ghost" size="sm" aria-label="Copy code" onClick={copy}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
        </svg>
      </Button>
    </Tooltip>
  );
}

/** The table of contents of the rail, in a sheet where the rail has no room. */
function Contents({ links }: Readonly<{ links: HTMLAnchorElement[] }>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>On this page</Button>
      <Sheet open={open} onClose={() => setOpen(false)} side="bottom" size="sm" title="On this page" closeLabel="Close">
        <nav className="docs-toc" aria-label="On this page">
          {links.map(link => <a key={link.hash} href={link.hash} onClick={(event) => {
            event.preventDefault();
            setOpen(false);
            // The sheet returns focus to its button as it closes; the heading takes it afterwards
            setTimeout(() => {
              const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
              history.pushState(null, "", link.hash);
              heading?.setAttribute("tabindex", "-1");
              heading?.focus();
              heading?.scrollIntoView();
            }, 0);
          }}>{link.textContent}</a>)}
        </nav>
      </Sheet>
    </>
  );
}

/** Adds to a rendered article the tools that need a script: code copy, and its contents on a narrow screen. */
export function enhanceArticle() {
  const copies = [...document.querySelectorAll<HTMLElement>(".docs-article .elea-block--code")].map(block => {
    const mount = block.appendChild(document.createElement("span"));
    mount.className = "docs-code-copy";
    return createPortal(<CopyCode block={block} />, mount, mount.parentElement?.dataset.eleaBlockId);
  });
  const contents = document.getElementById("docs-contents");
  const links = [...document.querySelectorAll<HTMLAnchorElement>(".docs-rail .docs-toc a")];
  if (copies.length === 0 && !contents) return;
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      {copies}
      {contents && createPortal(<Contents links={links} />, contents)}
    </ToastProvider>,
  );
}
