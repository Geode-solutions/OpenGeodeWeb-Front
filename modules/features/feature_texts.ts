// Reads the texts of the features in the locale files, where each one is written
import type { Feature, FeatureId, FeatureText } from "@ogw_front/types/features";
import type { FilePath } from "@ogw_front/types/files";
import fs from "node:fs";
import path from "node:path";

const FIELDS = [
  "name",
  "summary",
  "description",
  "keywords",
] as const satisfies (keyof FeatureText)[];

function textAt(messages: unknown, keys: string[]): unknown {
  let value = messages;
  for (const key of keys) {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }
    value = new Map(Object.entries(value)).get(key);
  }
  return value;
}

// The keys to add to the messages of a language: vue-i18n shows the English text instead, without a word
function missingFeatureTexts(features: Pick<Feature, "id">[], messages: unknown): FeatureId[] {
  return features.flatMap(({ id }) =>
    FIELDS.map((field) => `features.${id}.${field}`).filter((key) => {
      const text = textAt(messages, key.split("."));
      return typeof text !== "string" || text.trim() === "";
    }),
  );
}

function localeFile(packageDirectory: FilePath, language: string): FilePath {
  return path.join(packageDirectory, "i18n", "locales", `${language}.json`);
}

// As they are written: once imported, the texts are compiled
function readMessages(packageDirectory: FilePath, language: string): unknown {
  return JSON.parse(fs.readFileSync(localeFile(packageDirectory, language), "utf8"));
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

export { featuresWithTexts, localeFile, missingFeatureTexts, readMessages };
