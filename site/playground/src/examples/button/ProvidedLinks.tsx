import {
  Breadcrumb,
  Button,
  LinkProvider,
  Pagination,
  type ButtonLinkRenderProps,
} from "@alien6-studio/elea-ui";

type LinkProps = Omit<ButtonLinkRenderProps, "href"> & { to: string };

function Link({ to, children, ...props }: LinkProps) {
  return <a href={to} {...props}>{children}</a>;
}

const renderLink = ({ href, ...props }: ButtonLinkRenderProps) => (
  <Link {...props} to={href} />
);

const labels = {
  navigation: "Guides",
  previous: "Previous",
  next: "Next",
  page: "Page {page}",
};

const trail = [
  { id: "guides", label: "Guides", href: "/guides" },
  { id: "card", label: "Card", href: "/guides/card" },
  { id: "here", label: "Router links" },
];

export function ProvidedLinks() {
  return (
    <LinkProvider render={renderLink}>
      <Breadcrumb
        label="Trail"
        overflowLabel="More"
        items={trail}
      />
      <Button href="/guides/card">Open Card guide</Button>
      <Pagination
        page={2}
        pageCount={4}
        href={(page) => "/guides?page=" + page}
        labels={labels}
      />
    </LinkProvider>
  );
}
