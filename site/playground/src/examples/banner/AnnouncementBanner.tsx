import { Banner, Button } from "@alien6-studio/elea-ui";

export function AnnouncementBanner({ href }: Readonly<{ href: string }>) {
  return (
    <Banner tone="primary" title="A new edition of the library is available."
      actions={<Button href={href} size="sm" variant="outline">
        Read release notes
      </Button>} />
  );
}
