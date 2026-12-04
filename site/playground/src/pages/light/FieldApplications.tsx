import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Hero,
  ResponsiveImage,
} from "@alien6-studio/elea-ui";
import type { Composition } from "@alien6-studio/elea-tokens/fields/collection";

interface ProofProps {
  image: string;
  plate: Composition;
}
export function PageProof({ image, plate }: Readonly<ProofProps>) {
  return (
    <Hero
      heading={plate.title}
      headingLevel="h2"
      eyebrow={plate.family + " / Light Atlas"}
      description={plate.note}
      layout="cover"
      image={{ src: image, alt: "", width: 576, height: 320 }}
      actions={
        <Button href="#light-controls" variant="outline">
          Edit the lighting
        </Button>
      }
    />
  );
}
export function SurfaceProof({ image, plate, ink }: Readonly<ProofProps & { ink: string }>) {
  return (
    <Card
      variant="subtle"
      padding="lg"
      className="lf-surface-proof"
      style={{ backgroundImage: `url(${image})`, color: ink }}
    >
      <CardHeader>
        <span data-elea-type="label">{plate.family} / Reading surface</span>
        <CardTitle as="h2">{plate.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p>{plate.note}</p>
      </CardContent>
      <CardFooter>
        <Button
          href={"../atlas/#plate-" + plate.id}
          variant="outline"
        >
          Open full plate
        </Button>
      </CardFooter>
    </Card>
  );
}
export function MaterialProof({ image, plate }: Readonly<ProofProps>) {
  return (
    <figure className="lf-material-proof">
      <div className="elea-grid">
        <div className="elea-col-md-5 elea-col-lg-8">
          <ResponsiveImage src={image} alt={plate.note} width={576} height={320} />
        </div>
        <div className="lf-magnification elea-col-md-3 elea-col-lg-4" style={{ backgroundImage: `url(${image})` }} />
      </div>
      <figcaption data-elea-type="annotation">
        {plate.title} · Full field and an enlargement of its centre. Change the ink screen to compare how these colours meet at an edge.
      </figcaption>
    </figure>
  );
}
