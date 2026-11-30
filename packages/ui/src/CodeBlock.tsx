"use client";

import { forwardRef, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { IconButton } from "./Button.js";
import { cx } from "./cx.js";

export interface CodeBlockCopyLabels {
  copy: string;
  copied: string;
  selected: string;
  failed: string;
}

export interface CodeBlockProps extends Omit<ComponentPropsWithoutRef<"pre">, "children" | "dangerouslySetInnerHTML"> {
  code: string;
  /** Adds a language class to the code element, such as `language-tsx`. */
  language?: string | undefined;
  /** Providing labels adds a copy button and its feedback. */
  copyLabels?: CodeBlockCopyLabels | undefined;
}

type Feedback = "copied" | "selected" | "failed";

/** Displays literal source. Native attributes and the ref target the scrolling pre element. */
export const CodeBlock = forwardRef<HTMLPreElement, CodeBlockProps>(function CodeBlock(
  { code, language, copyLabels, className, tabIndex = 0, ...rest }, ref,
) {
  const text = useRef<HTMLElement>(null);
  const attempt = useRef(0);
  const [feedback, setFeedback] = useState<{ code: string; result: Feedback }>();

  async function copy() {
    const current = ++attempt.current;
    try {
      await navigator.clipboard.writeText(code);
      if (current === attempt.current) setFeedback({ code, result: "copied" });
    } catch {
      if (current !== attempt.current) return;
      const element = text.current;
      const selection = element?.ownerDocument.getSelection();
      if (element && element.textContent === code && selection) {
        const range = element.ownerDocument.createRange();
        range.selectNodeContents(element);
        selection.removeAllRanges();
        selection.addRange(range);
        setFeedback({ code, result: "selected" });
      } else {
        setFeedback({ code, result: "failed" });
      }
    }
  }

  return (
    <div className="elea-code-block__panel">
      <div className="elea-code-block__toolbar">
        {copyLabels && <>
          <span role="status" dir="auto">{feedback?.code === code ? copyLabels[feedback.result] : null}</span>
          <IconButton className="elea-code-block__copy" label={copyLabels.copy} size="sm" onClick={copy}>
            <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
            </svg>
          </IconButton>
        </>}
      </div>
      <pre {...rest} ref={ref} tabIndex={tabIndex} className={cx("elea-code-block", className)}>
        <code ref={text} className={language ? `language-${language}` : undefined}>{code}</code>
      </pre>
    </div>
  );
});
