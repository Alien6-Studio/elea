import { Banner, Button, CardImage } from "@alien6-studio/elea-ui";

export function EditorialBanner(
  { image, href }: Readonly<{ image: string; href: string }>,
) {
  return (
    <Banner title="The glacier notebook"
      media={<CardImage src={image} alt="" width={560} height={280} />}
      actions={<Button href={href} size="sm">Open the notebook</Button>}>
      Field notes on the shapes that ice leaves behind.
    </Banner>
  );
}
