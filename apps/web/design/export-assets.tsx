import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { glyphs, type IconName } from "@jdlens/ui/icons";
import { DeskIllustration, illustrationNames } from "../app/_ui/DeskIllustration";
import { BrandMark } from "../app/_components/BrandMark";
import { WorkIcon } from "../app/app/_components/WorkIcon";

// Keep the same geometry for React, diagrams and the downloadable SVG set.
const directory = resolve(process.argv[2] ?? "temp/jdlens-ui");
function save(folder: string, name: string, svg: React.ReactElement) {
  mkdirSync(resolve(directory, folder), { recursive: true });
  const source = renderToStaticMarkup(svg);
  writeFileSync(resolve(directory, folder, name + ".svg"), source);
}
save("brand", "jdlens", <BrandMark color="#bc3f24" />);
for (const name of Object.keys(glyphs) as IconName[]) {
  save("icons", name, <WorkIcon name={name} size={24} />);
}
for (const name of illustrationNames) {
  save("illustrations", name, <DeskIllustration name={name} />);
}
