import { Navbar } from "@alien6-studio/elea-ui";
import { siteNavigation, type SiteNavigation, type SiteSection } from "../links.js";

/** The sections of the site, which fold into a menu where the masthead is narrow. */
export function MainMenu({ section, navigation = siteNavigation }: Readonly<{ section: SiteSection | undefined; navigation?: SiteNavigation }>) {
  return (
    <Navbar className="site__masthead-links" label="Main" menuLabel="Menu"
      items={navigation} current={section}
      render={({ children, ...props }) => <a {...props} aria-current={props["aria-current"] ? "true" : undefined}>{children}</a>} />
  );
}
