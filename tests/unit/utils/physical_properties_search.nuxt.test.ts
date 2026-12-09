import { describe, expect, test } from "vitest";
import { physicalProperty, shownTitles } from "@ogw_tests/unit/helpers/physical_properties_search";
import {
  physicalPropertyNodes,
  searchPhysicalProperties,
  sortPhysicalPropertyLeaves,
} from "@ogw_front/utils/physical_properties_tree";
import { formattedComponent } from "@ogw_tests/unit/helpers/physical_properties_tree";

const BLOCK_ID = "block-1";
const SURFACE_ID = "surface-1";
const SECOND_SURFACE_ID = "surface-2";
const POROSITY = 0.05;
const BOUNDARY_PRESSURE = 2e7;

const NODES = physicalPropertyNodes(
  [
    physicalProperty("porosity", "Block", "polyhedron", [BLOCK_ID], POROSITY),
    physicalProperty(
      "boundary_pressure",
      "Surface",
      "polygon",
      [SECOND_SURFACE_ID, SURFACE_ID],
      BOUNDARY_PRESSURE,
    ),
  ],
  [
    formattedComponent(BLOCK_ID, "h2_1", "Block"),
    formattedComponent(SECOND_SURFACE_ID, "boundary 10", "Surface"),
    formattedComponent(SURFACE_ID, "boundary 2", "Surface"),
  ],
);

describe("physical properties search and sort", () => {
  test("a property found by its name is kept whole, with its count", () => {
    expect(shownTitles(NODES, "boundary p")).toStrictEqual([
      "Boundary pressure (2)",
      "boundary 2",
      "boundary 10",
    ]);
    expect(shownTitles(NODES, "poro")).toStrictEqual(["Porosity (1)", "h2_1"]);
  });

  test("a component found by its name or id shows the properties it carries", () => {
    expect(shownTitles(NODES, "boundary 10")).toStrictEqual([
      "Boundary pressure (1)",
      "boundary 10",
    ]);
    expect(shownTitles(NODES, BLOCK_ID)).toStrictEqual(["Porosity (1)", "h2_1"]);
  });

  test("no row when nothing matches", () => {
    expect(searchPhysicalProperties(NODES, "permeability")).toStrictEqual([]);
  });

  test("the components of a property are sorted by name or by id", () => {
    const leaves = [
      { ...formattedComponent("surface-b", "boundary 2", "Surface"), physical_value: "1" },
      { ...formattedComponent("surface-a", "boundary 10", "Surface"), physical_value: "1" },
    ];

    expect(sortPhysicalPropertyLeaves(leaves, "name").map((leaf) => leaf.title)).toStrictEqual([
      "boundary 2",
      "boundary 10",
    ]);
    expect(sortPhysicalPropertyLeaves(leaves, "id").map((leaf) => leaf.title)).toStrictEqual([
      "boundary 10",
      "boundary 2",
    ]);
  });
});
