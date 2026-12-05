import {
  forwardRef,
  type AriaAttributes,
  type ForwardedRef,
  type HTMLAttributes,
  type ReactElement,
  type RefAttributes,
} from "react";

/** Attributes applied to the figure that contains the drawing, caption and exact values. */
export interface FigureAttributes
  extends AriaAttributes,
    Pick<HTMLAttributes<HTMLElement>, "id" | "className" | "style" | "role" | "tabIndex" | "lang" | "dir"> {
  [attribute: `data-${string}`]: string | number | boolean | undefined;
}

// A plain call signature preserves inference of each chart's record type with React 18 forwardRef.
export const forwardFigureRef = forwardRef as <P>(
  render: (props: P, ref: ForwardedRef<HTMLElement>) => ReactElement,
) => (props: P & RefAttributes<HTMLElement>) => ReactElement;

export function figureAttributes(props: FigureAttributes, baseClass: string, width?: number) {
  const attributes = Object.fromEntries(
    Object.entries(props).filter(([name]) => name.startsWith("aria-") || name.startsWith("data-")),
  );
  return {
    ...attributes,
    id: props.id,
    role: props.role,
    tabIndex: props.tabIndex,
    lang: props.lang,
    dir: props.dir,
    className: [baseClass, props.className].filter(Boolean).join(" "),
    style: { margin: 0, minWidth: 0, ...(width && { width, maxWidth: "100%" }), ...props.style },
  };
}
