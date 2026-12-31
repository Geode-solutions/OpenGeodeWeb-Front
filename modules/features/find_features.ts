// Finds every feature of the interface where its button is: <FeatureTooltip feature="project.export" icon="ph-..." />
import {
  type ComponentSource,
  type ComponentUse,
  type SourceFile,
  type SourceImports,
  readSource,
} from "./read_component";
import type { Feature, FeatureId, FeaturePlace, FeatureTarget } from "@ogw_front/types/features";
import { type Root, findPositions, menusOf, placesOf } from "./find_places";
import type { DeclaredFeature } from "./feature_values";
import type { FilePath } from "@ogw_front/types/files";
import { isWithin } from "@geode/opengeodeweb-front/app/utils/feature_ids.ts";

// "group.name", see FeatureId
const FEATURE_ID = /^[a-z]\w*(?:\.[a-z]\w*)+$/iu;

interface PlacedFeature extends DeclaredFeature {
  opens?: FeatureTarget;
}

interface FoundFeatures {
  features: Feature[];
  // The features behind each button of the context menu, by the name of the button
  panels: Record<string, FeatureId[]>;
  places: Record<FeatureId, FeaturePlace[]>;
}

type Sources = ReadonlyMap<FilePath, ComponentSource>;

// What the button of a feature says, or else the component that shows this button
function detailOf(
  use: ComponentUse,
  detail: "icon" | "opens",
  sources: Sources,
): string | undefined {
  if (use[detail] !== undefined || use.component === undefined) {
    return use[detail];
  }
  const shown = sources.get(use.component)?.uses.filter(({ isForwarded }) => isForwarded) ?? [];
  return shown
    .map((inner) => detailOf(inner, detail, sources))
    .find((value) => value !== undefined);
}

function placedBy(use: ComponentUse, sources: Sources): PlacedFeature[] {
  if (use.feature === undefined) {
    return [];
  }
  return [
    {
      id: use.feature,
      icon: detailOf(use, "icon", sources),
      repeated: use.repeated,
      opens: detailOf(use, "opens", sources),
    },
  ];
}

// The features of components, and of all the components inside them
function placedInside(uses: ComponentUse[], sources: Sources): PlacedFeature[] {
  const files = new Set<FilePath>();
  function inside(use: ComponentUse): PlacedFeature[] {
    const placed = placedBy(use, sources);
    if (use.component === undefined || files.has(use.component)) {
      return placed;
    }
    files.add(use.component);
    const content = sources.get(use.component)?.uses ?? [];
    return [...placed, ...content.flatMap((inner) => inside(inner))];
  }
  return uses.flatMap((use) => inside(use));
}

// Without the ones behind another setting: the range of the colors, behind the coloring
function panelFeatures(uses: ComponentUse[], sources: Sources): FeatureId[] {
  const placed = placedInside(uses, sources);
  const openers = placed.map(({ opens }) => opens).filter((opens) => opens !== undefined);
  const direct = placed.filter(
    ({ id, opens }) => opens !== undefined || !openers.some((opener) => isWithin(id, opener)),
  );
  return [...new Set(direct.map(({ id }) => id))];
}

function mergedFeature(id: FeatureId, placed: PlacedFeature[], errors: string[]): Feature {
  const icons = [...new Set(placed.map(({ icon }) => icon).filter((icon) => icon !== undefined))];
  const [icon] = icons;
  if (!FEATURE_ID.test(id)) {
    errors.push(`"${id}": the id of a feature is "group.name"`);
  }
  if (icon === undefined) {
    errors.push(`"${id}" has no icon`);
  }
  if (icons.length > 1) {
    errors.push(`"${id}" has several icons: ${icons.join(", ")}`);
  }
  return { id, icon, ...(placed.some(({ repeated }) => repeated === true) && { repeated: true }) };
}

function findPanels(sources: Sources, errors: string[]): FoundFeatures["panels"] {
  const panels: FoundFeatures["panels"] = {};
  for (const [path, { uses, panels: names }] of sources) {
    for (const name of names) {
      if (name in panels) {
        errors.push(`${path}: another button already has the panel "${name}"`);
      }
      panels[name] = panelFeatures(
        uses.filter(({ around }) => around.settings === name),
        sources,
      );
    }
  }
  return panels;
}

function findFeatures(files: SourceFile[], imports: SourceImports, roots: Root[]): FoundFeatures {
  const errors: string[] = [];
  const sources = new Map(
    files.map((file) => [
      file.path,
      readSource(file, imports, (path, line, reason) => {
        errors.push(`${path}:${line} ${reason}`);
      }),
    ]),
  );
  const contents = [...sources.values()];
  const placed = Map.groupBy(
    [
      ...contents.flatMap(({ uses }) => uses.flatMap((use) => placedBy(use, sources))),
      ...contents.flatMap(({ declared }) => declared),
    ],
    ({ id }) => id,
  );
  const positions = findPositions(roots, sources);
  const features = [...placed].map(([id, buttons]) => {
    const feature = mergedFeature(id, buttons, errors);
    const menus = menusOf(id, positions.get(id) ?? []);
    if (menus.length > 0) {
      feature.menus = menus;
    }
    return feature;
  });
  const panels = findPanels(sources, errors);
  if (errors.length > 0) {
    throw new Error(`Some features cannot be found:\n${errors.join("\n")}`);
  }
  const places = Object.fromEntries([...positions].map(([id, found]) => [id, placesOf(found)]));
  return { features, panels, places };
}

export { findFeatures };
export type { FoundFeatures };
