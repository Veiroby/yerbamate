import { ContentEditor } from "./content-editor";
import { loadEditorPacks } from "@/lib/content-pack";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const { en, lv, images } = await loadEditorPacks();
  return <ContentEditor packs={{ en, lv }} images={images} />;
}
