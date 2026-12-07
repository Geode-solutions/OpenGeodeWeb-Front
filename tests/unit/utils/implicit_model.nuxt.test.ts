// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { isImplicitModelType } from "@ogw_front/utils/implicit_model";

describe("implicit model types", () => {
  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "identifies %s as an implicit model",
    (geodeObjectType) => {
      expect(isImplicitModelType(geodeObjectType)).toBe(true);
    },
  );

  test.each<GeodeObjectType | undefined>(["StructuralModel", "CrossSection", "BRep", undefined])(
    "does not identify %s as an implicit model",
    (geodeObjectType) => {
      expect(isImplicitModelType(geodeObjectType)).toBe(false);
    },
  );
});
