// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { migrations } from "@ogw_internal/stores/treeview/migrations";

vi.setConfig({ testTimeout: 10_000 });

const { 1: mergeModelViews } = migrations;

const MAIN_VIEW = { type: "object", id: "main", opened: ["BRep"] };
const MODEL_VIEW = {
  type: "component",
  id: "a",
  title: "corbi",
  color: "red",
  opened: ["Surface"],
};
const PROPERTIES_VIEW = {
  type: "physical_properties",
  id: "a:physical_properties",
  model_id: "a",
  title: "corbi",
  color: "red",
  opened: ["physical_properties:porosity"],
};

describe("saved tree of the projects with a view of the physical properties", () => {
  test("the two views of a model become one, with the rows opened in both", () => {
    const state = { opened_views: [MAIN_VIEW, MODEL_VIEW, PROPERTIES_VIEW], panelWidth: 300 };

    expect(mergeModelViews?.(state)).toStrictEqual({
      panelWidth: 300,
      opened_views: [
        MAIN_VIEW,
        { ...MODEL_VIEW, opened: ["Surface", "physical_properties:porosity"] },
      ],
    });
  });

  test("the physical properties opened alone become the view of their model", () => {
    const { model_id: modelId, ...view } = PROPERTIES_VIEW;

    expect(mergeModelViews?.({ opened_views: [MAIN_VIEW, PROPERTIES_VIEW] })).toStrictEqual({
      opened_views: [MAIN_VIEW, { ...view, id: modelId, type: "component" }],
    });
  });

  test("a project without any opened view is kept as is", () => {
    expect(mergeModelViews?.({ selectionIds: ["a"] })).toStrictEqual({ selectionIds: ["a"] });
  });

  test("a tree that is not one is refused", () => {
    expect(() => mergeModelViews?.({ opened_views: "main" })).toThrow(
      "The saved tree of this project is not valid.",
    );
  });
});
