"use client";

import { useId, useState, type ReactNode } from "react";
import { Button, Hero } from "@alien6-studio/elea-ui";

export function AtlasHero({ children }: Readonly<{ children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const paletteId = useId();
  return <Hero headingLevel="h3" heading="The colour atlas"
    description={<>
      Three palettes drawn from painting and photography.
      <div id={paletteId} hidden={!open}>{children}</div>
    </>}
    actions={<Button variant="outline" aria-expanded={open}
      aria-controls={paletteId} onClick={() => setOpen(!open)}>
      {open ? "Close the palettes" : "Explore the palettes"}
    </Button>} />;
}
