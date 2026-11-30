"use client";

import { createContext, useContext, type ReactElement, type ReactNode } from "react";
import type { ButtonLinkRenderProps } from "./Button.js";

type LinkRender = (props: ButtonLinkRenderProps) => ReactElement;

const LinkContext = createContext<LinkRender | undefined>(undefined);

export interface LinkProviderProps {
  /** Renders every link of the components below, such as a router link. A `render` given to a component wins. */
  render: LinkRender;
  children: ReactNode;
}

/** Sets the default link renderer once for Button, MenuItem, Breadcrumb, Pagination and the navigation lists. */
export function LinkProvider({ render, children }: Readonly<LinkProviderProps>) {
  return <LinkContext.Provider value={render}>{children}</LinkContext.Provider>;
}

/** The renderer a component uses for its links: its own `render`, else the provider's, else none for a native anchor. */
export function useLinkRender(render?: LinkRender | undefined): LinkRender | undefined {
  const inherited = useContext(LinkContext);
  return render ?? inherited;
}
