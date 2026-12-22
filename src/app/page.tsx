import { Workspace } from "@/components/Workspace";
import { demoAccountEnabled } from "@/lib/deployment";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Workspace demoEnabled={demoAccountEnabled()} />;
}
