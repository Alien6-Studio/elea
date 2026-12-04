"use client";

import { forwardRef, useImperativeHandle, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Alert, type AlertTone } from "./Alert.js";
import { Button } from "./Button.js";
import { cx } from "./cx.js";

export interface BannerProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  tone?: AlertTone | undefined;
  title?: ReactNode;
  media?: ReactNode;
  actions?: ReactNode;
  dismissLabel?: string | undefined;
  /** Keeps a labelled action to show the banner again after dismissal. */
  restoreLabel?: string | undefined;
  onDismiss?: (() => void) | undefined;
}

/** An announcement with optional media and actions. Its outer div remains the focus target when dismissed. */
export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  { tone, title, media, actions, dismissLabel, restoreLabel, onDismiss, children, className, tabIndex, ...rest }, ref,
) {
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);

  function show(next: boolean) {
    const region = root.current;
    if (region?.contains(region.ownerDocument.activeElement)) region.focus();
    setVisible(next);
    if (!next) onDismiss?.();
  }

  // A dismissible banner keeps its named group and focus target after its contents change.
  const focusGroup = dismissLabel ? { role: "group", tabIndex: tabIndex ?? -1 } : { tabIndex };
  const dismissAction = dismissLabel ? { dismissLabel, onDismiss: () => show(false) } : {};
  return (
    <div {...focusGroup} {...rest} ref={root} className={cx("elea-banner", className)}>
      {visible ? (
        <Alert role="note" tone={tone} {...dismissAction}>
          <div className="elea-banner__layout">
            {media != null && <div className="elea-banner__media">{media}</div>}
            <div className="elea-banner__copy">
              {title != null && <p className="elea-banner__title">{title}</p>}
              {children}
            </div>
            {actions != null && <div className="elea-banner__actions">{actions}</div>}
          </div>
        </Alert>
      ) : restoreLabel && (
        <Button size="sm" variant="outline" onClick={() => show(true)}>{restoreLabel}</Button>
      )}
    </div>
  );
});
