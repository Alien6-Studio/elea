"use client";

import { useEffect, useRef, type HTMLAttributes, type VideoHTMLAttributes } from "react";
import { observeAmbientFilm } from "./editorial/ambient.js";

export type StudioEdition = "aperture" | "impressions" | "resonance";
const sectionElements = {
  opening: "header", chapter: "section", gallery: "section",
  "case-study": "section", quote: "section", credits: "footer",
} as const;
export type EditorialSectionKind = keyof typeof sectionElements;

export function EditorialPage({ edition = "impressions", ...props }: HTMLAttributes<HTMLElement> & { edition?: string }) {
  return <article {...props} data-elea-edition={edition} />;
}

export function EditorialSection({ kind, ...props }: HTMLAttributes<HTMLElement> & { kind: EditorialSectionKind }) {
  const Tag = sectionElements[kind];
  return <Tag {...props} data-elea-section={kind} />;
}

interface EditorialFilmProps extends Omit<VideoHTMLAttributes<HTMLVideoElement>, "autoPlay" | "controls" | "muted" | "aria-label"> {
  poster: string;
  label: string;
  ambient?: boolean;
}

/** A reader-operated film, with optional once-only ambient playback. */
export function EditorialFilm({ poster, label, ambient = false, loop, ...props }: Readonly<EditorialFilmProps>) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ambient && ref.current) return observeAmbientFilm(ref.current);
  }, [ambient, props.src]);
  return <video {...props} ref={ref} data-elea-ambient={ambient || undefined}
    aria-label={label} poster={poster} controls muted playsInline preload="none"
    autoPlay={false} loop={!ambient && loop} />;
}
