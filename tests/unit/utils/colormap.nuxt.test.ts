// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import {
  DEFAULT_COLORMAP,
  IMPLICIT_COLORMAP,
  defaultAttributeColorMap,
  getPresetByName,
} from "@ogw_front/utils/colormap";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { IMPLICIT_ATTRIBUTE_NAME } from "@ogw_front/utils/implicit_model";

describe("default attribute colormap", () => {
  test("provides the implicit colormap preset", () => {
    const preset = getPresetByName(IMPLICIT_COLORMAP);

    expect(preset).toBeDefined();
    expect(preset?.RGBPoints.length).toBeGreaterThan(0);
  });

  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "returns the implicit colormap for geode_implicit_attribute on %s",
    (geodeObjectType) => {
      expect(defaultAttributeColorMap(geodeObjectType, IMPLICIT_ATTRIBUTE_NAME)).toBe(
        IMPLICIT_COLORMAP,
      );
    },
  );

  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "returns the default colormap for other attributes on %s",
    (geodeObjectType) => {
      expect(defaultAttributeColorMap(geodeObjectType, "depth")).toBe(DEFAULT_COLORMAP);
      expect(defaultAttributeColorMap(geodeObjectType, undefined)).toBe(DEFAULT_COLORMAP);
    },
  );

  test.each<GeodeObjectType | undefined>([
    "StructuralModel",
    "CrossSection",
    "BRep",
    "Section",
    "TriangulatedSurface3D",
    undefined,
  ])("returns the default colormap for geode_implicit_attribute on %s", (geodeObjectType) => {
    expect(defaultAttributeColorMap(geodeObjectType, IMPLICIT_ATTRIBUTE_NAME)).toBe(
      DEFAULT_COLORMAP,
    );
  });
});
