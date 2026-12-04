"use client";

import {
  Breadcrumb, LabelsProvider, en, type BreadcrumbItem,
} from "@alien6-studio/elea-ui";
import type { MouseEvent } from "react";
import { ArchiveIcon } from "../icons";

interface Props {
  sections: readonly BreadcrumbItem[];
  onFollow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

export function ArchiveBreadcrumb({ sections, onFollow }: Readonly<Props>) {
  return (
    <LabelsProvider labels={en}>
      <Breadcrumb
        label="Archive location"
        collapse="auto"
        currentLines={2}
        separator="›"
        items={[
          { id: "library", label: "Library", href: "/library",
            icon: <ArchiveIcon />, iconOnly: true },
          ...sections,
        ]}
        render={({ href, ...link }) => (
          <a {...link} href={href} onClick={(event) => onFollow(event, href)} />
        )}
      />
    </LabelsProvider>
  );
}
