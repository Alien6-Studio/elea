import { Demo } from "../components/Demo.js";
import { AnnouncementBanner } from "../examples/banner/AnnouncementBanner.js";
import { EditorialBanner } from "../examples/banner/EditorialBanner.js";
import { MaintenanceBanner } from "../examples/banner/MaintenanceBanner.js";
import announcement from "../examples/banner/AnnouncementBanner.tsx?raw";
import editorial from "../examples/banner/EditorialBanner.tsx?raw";
import maintenance from "../examples/banner/MaintenanceBanner.tsx?raw";
import { sitePath } from "../links.js";
import { brandRoute, type BrandTheme } from "./brandTheme.js";

export function BannerPage({ brand }: Readonly<{ brand?: BrandTheme }>) {
  return (
    <>
      <h1>Banner</h1>
      <p className="lead">Place an announcement, service notice or editorial invitation above the content it belongs to.</p>
      <Demo title="Release announcement" code={announcement}>
        <AnnouncementBanner href={`${sitePath}versions/`} />
      </Demo>
      <Demo title="Maintenance window" code={maintenance}>
        <div className="catalog-fill"><MaintenanceBanner /></div>
      </Demo>
      <Demo title="Editorial invitation" code={editorial}>
        <div className="catalog-fill">
          <EditorialBanner image={`${sitePath}assets/glacier-560.webp`} href={brandRoute("playground", brand)} />
        </div>
      </Demo>
    </>
  );
}
