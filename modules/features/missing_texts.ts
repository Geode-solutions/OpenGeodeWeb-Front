import type { Feature, FeatureId, FeatureText } from "@ogw_front/types/features";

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

export { missingFeatureTexts };
