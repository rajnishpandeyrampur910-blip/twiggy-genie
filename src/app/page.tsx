import { Workspace } from "@/components/Workspace";
import { listCatalog } from "@/lib/catalog";
import { demoAccountEnabled } from "@/lib/deployment";

export const dynamic = "force-dynamic";

export default async function Home() {
  const restaurants = await listCatalog();
  return <Workspace restaurants={restaurants} demoEnabled={demoAccountEnabled()} />;
}
