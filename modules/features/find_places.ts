// Finds where the button of each feature is, from the pages and the layouts of the app down to its components
import type { ComponentSource, ComponentUse } from "./read_component";
import type { FeatureId, FeaturePlace, FeatureTarget } from "@ogw_front/types/features";
import type { FilePath } from "@ogw_front/types/files";
import { enclosingTargets } from "@geode/opengeodeweb-front/app/utils/feature_ids.ts";

interface Root {
  path: FilePath;
  // The route of a page, none for a layout: it is around every page
  page?: string;
}

interface Position extends FeaturePlace {
  // What the buttons of the menus around it open
  menus: FeatureTarget[];
}

type PositionsById = Map<FeatureId, Position[]>;

function positionOf({ around }: ComponentUse, outer: Position): Position {
  return {
    ...outer,
    panel: around.panel ?? outer.panel,
    // Once each, for a component that shows itself to end
    menus: [...new Set([...outer.menus, ...around.menus])],
  };
}

function findPositions(
  roots: Root[],
  sources: ReadonlyMap<FilePath, ComponentSource>,
): PositionsById {
  const positions: PositionsById = new Map();
  const visited = new Set<string>();

  function add(id: FeatureId, position: Position): void {
    positions.set(id, [...(positions.get(id) ?? []), position]);
  }

  function visit(path: FilePath, position: Position): void {
    const source = sources.get(path);
    const visitKey = JSON.stringify([path, position]);
    if (source === undefined || visited.has(visitKey)) {
      return;
    }
    visited.add(visitKey);
    for (const { id } of source.declared) {
      add(id, position);
    }
    for (const use of source.uses) {
      const inner = positionOf(use, position);
      if (use.feature !== undefined) {
        add(use.feature, inner);
      }
      if (use.component !== undefined) {
        visit(use.component, inner);
      }
    }
    const shown = new Set(source.uses.map(({ component }) => component));
    for (const imported of source.imported.filter((file) => !shown.has(file))) {
      visit(imported, position);
    }
  }

  for (const { path, page } of roots) {
    visit(path, { ...(page !== undefined && { page }), menus: [] });
  }
  return positions;
}

function placesOf(positions: Position[]): FeaturePlace[] {
  const places = positions.map(({ page, panel }) => ({
    ...(page !== undefined && { page }),
    ...(panel !== undefined && { panel }),
  }));
  return [...new Map(places.map((place) => [JSON.stringify(place), place])).values()];
}

// None when its id already says it: "project.export" is in the menu "project"
function menusOf(id: FeatureId, positions: Position[]): FeatureTarget[] {
  const menus = [...new Set(positions.map(({ menus: around }) => around.at(-1)))].filter(
    (menu) => menu !== undefined,
  );
  const named = enclosingTargets(id);
  return menus.every((menu) => named.includes(menu)) ? [] : menus;
}

export { findPositions, menusOf, placesOf };
export type { Root };
