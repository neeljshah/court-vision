// Retired route: the site has one About page. Static redirect stub; the map is lib/redirects.ts.
import { RedirectStub, stubMetadata } from "@/components/shell/RedirectStub";

export const metadata = stubMetadata("/analytics/about/");

export default function Page() {
  return <RedirectStub from="/analytics/about/" />;
}
