import { describe, expect, test, vi } from "vitest";
import { featuresWithTexts, readMessages } from "@ogw_tests/unit/helpers/feature_messages";
import { FEATURES } from "#build/features";
import { missingFeatureTexts } from "@geode/opengeodeweb-front/modules/features/missing_texts.ts";
import path from "node:path";

const PACKAGE = path.resolve(import.meta.dirname, "../../..");

vi.setConfig({ testTimeout: 10_000 });

describe("the texts of the features", () => {
  test.each(["en", "fr"])("every feature has its texts in %s", (language) => {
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
