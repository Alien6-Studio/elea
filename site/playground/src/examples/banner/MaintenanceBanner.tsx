import { Banner } from "@alien6-studio/elea-ui";

export function MaintenanceBanner() {
  return (
    <Banner tone="warning" title="Publishing pauses on Sunday"
      aria-label="Maintenance notice" dismissLabel="Hide maintenance notice"
      restoreLabel="Show maintenance notice">
      From 06:00 to 06:30 UTC, you can read articles and edit drafts.
      Publishing resumes at 06:30.
    </Banner>
  );
}
