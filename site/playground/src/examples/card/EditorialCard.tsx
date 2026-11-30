import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardImage,
  CardTitle,
} from "@alien6-studio/elea-ui";

const css = `
.editorial-cards {
  container: card-layouts / inline-size;
  inline-size: 100%;
}
.editorial-cards__layouts {
  display: grid;
  align-items: start;
  gap: var(--elea-space-6);
}
.editorial-cards__example {
  container: card-example / inline-size;
  display: grid;
  gap: var(--elea-space-2);
  min-inline-size: 0;
  margin: 0;
}
.editorial-cards__example figcaption {
  color: var(--elea-color-text-muted);
  font-size: var(--elea-font-size-sm);
  font-weight: var(--elea-font-weight-semibold);
}
.editorial-card__badge { align-self: flex-start; }
.editorial-card__footer {
  border-block-start: 1px solid var(--elea-color-border-default);
  padding-block-start: var(--elea-space-3);
}
@container card-layouts (min-width: 52rem) {
  .editorial-cards__layouts {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }
}
@container card-example (min-width: 28rem) {
  .editorial-card--horizontal {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    grid-template-areas: "media header" "media footer";
    grid-template-rows: 1fr auto;
    align-items: start;
  }
  .editorial-card--horizontal .editorial-card__header { grid-area: header; }
  .editorial-card--horizontal .editorial-card__media { grid-area: media; }
  .editorial-card--horizontal .editorial-card__media img { aspect-ratio: 4/3; }
  .editorial-card--horizontal .editorial-card__footer { grid-area: footer; }
}
`;

interface EditorialCardProps {
  imageSrc?: string;
  notebookHref?: string;
}

const layouts = ["Vertical", "Horizontal"] as const;

export function EditorialCard({
  imageSrc = "/images/glacier.webp",
  notebookHref = "/notebooks/glacier",
}: Readonly<EditorialCardProps>) {
  return (
    <div className="editorial-cards">
      <style>{css}</style>
      <div className="editorial-cards__layouts">
        {layouts.map((layout) => (
          <figure key={layout} className="editorial-cards__example">
            <figcaption>{layout}</figcaption>
            <Card className={`editorial-card--${layout.toLowerCase()}`}>
              <CardHeader className="editorial-card__header">
                <Badge className="editorial-card__badge" tone="warning">
                  In review
                </Badge>
                <CardTitle>The glacier notebook</CardTitle>
                <CardDescription>
                  Field notes on the shapes that ice leaves behind.
                </CardDescription>
              </CardHeader>
              <CardContent className="editorial-card__media">
                <CardImage
                  src={imageSrc}
                  alt="Blue crevasses and white ridges on a glacier"
                  width={1050}
                  height={525}
                />
              </CardContent>
              <CardFooter className="editorial-card__footer">
                <Button href={notebookHref} size="sm">Open notebook</Button>
              </CardFooter>
            </Card>
          </figure>
        ))}
      </div>
    </div>
  );
}
