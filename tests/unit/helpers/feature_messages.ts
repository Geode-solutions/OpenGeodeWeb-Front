import type { FeatureId } from "@ogw_front/types/features";
import type { FilePath } from "@ogw_front/types/files";
import fs from "node:fs";
import path from "node:path";

// The locale file of a package as it is written: once imported, its texts are compiled
function readMessages(packageDirectory: FilePath, language: string): unknown {
  const file = path.join(packageDirectory, "i18n", "locales", `${language}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// The features that have texts: a feature may be inside another one, such as "dataStyle.coloring.range"
function idsInside(texts: unknown, id: FeatureId): FeatureId[] {
  if (typeof texts !== "object" || texts === null) {
    return [];
  }
  const inside = Object.entries(texts).flatMap(([key, value]) => idsInside(value, `${id}.${key}`));
  if ("name" in texts && typeof texts.name === "string") {
    return [id, ...inside];
  }
  return inside;
}

function featuresWithTexts(messages: unknown): FeatureId[] {
  if (typeof messages !== "object" || messages === null || !("features" in messages)) {
    return [];
  }
  return Object.entries(messages.features ?? {}).flatMap(([group, texts]) =>
    idsInside(texts, group),
  );
}

export { featuresWithTexts, readMessages };
