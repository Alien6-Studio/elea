import {
  Badge, Button, Card, CardContent, CardDescription,
  CardFooter, CardHeader, CardImage, CardTitle,
} from "@alien6-studio/elea-ui";

interface EditorialCardProps {
  imageSrc: string;
  notebookHref: string;
  horizontal?: boolean;
}

export function EditorialCard({ imageSrc, notebookHref, horizontal = false }:
  Readonly<EditorialCardProps>) {
  const heading = (
    <CardHeader>
      <div><Badge tone="warning">In review</Badge></div>
      <CardTitle>The glacier notebook</CardTitle>
      <CardDescription>
        Field notes on the shapes that ice leaves behind.
      </CardDescription>
    </CardHeader>
  );
  const image = (
    <CardImage src={imageSrc} width={1050} height={525}
      alt="Blue crevasses and white ridges on a glacier" />
  );
  return (
    <Card data-elea-layout={horizontal ? "spatial" : undefined}>
      {horizontal
        ? <CardContent className="elea-grid">{heading}{image}</CardContent>
        : <>{heading}<CardContent>{image}</CardContent></>}
      <CardFooter>
        <Button href={notebookHref} size="sm">Open notebook</Button>
      </CardFooter>
    </Card>
  );
}
