import { describe, expect, test, vi } from "vitest";
import {
  featuresWithTexts,
  missingFeatureTexts,
  readMessages,
} from "@geode/opengeodeweb-front/modules/features/feature_texts.ts";
import { FEATURES } from "#build/features";
import { LANGUAGE_CODES } from "@ogw_shared/languages";
import path from "node:path";

const PACKAGE = path.resolve(import.meta.dirname, "../../..");

vi.setConfig({ testTimeout: 10_000 });

describe("the texts of the features", () => {
  // Written in i18n.config.ts, for the bundle not to hold every language of Vuetify
  test.each(LANGUAGE_CODES)("the components of Vuetify have their texts in %s", (language) => {
    expect(useNuxtApp().$i18n.getLocaleMessage(language)).toHaveProperty("$vuetify");
  });

  test.each(LANGUAGE_CODES)("every feature has its texts in %s", (language) => {
    expect(missingFeatureTexts(FEATURES, readMessages(PACKAGE, language))).toStrictEqual([]);
  });

  // Otherwise the build does not see its button
  test("every text is the one of a feature", () => {
    const ids = FEATURES.map(({ id }) => id);

    expect(featuresWithTexts(readMessages(PACKAGE, "en")).toSorted()).toStrictEqual(ids.toSorted());
  });

  test("names the texts to write", () => {
    const messages = {
      features: { project: { export: { name: "Export", summary: "", description: "Saves it." } } },
    };

    expect(missingFeatureTexts([{ id: "project.export" }], messages)).toStrictEqual([
      "features.project.export.summary",
      "features.project.export.keywords",
    ]);
  });
});
