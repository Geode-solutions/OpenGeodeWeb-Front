import type { Feature, FeatureGroup, FeatureId, FeatureTarget } from "@ogw_front/types/features";

const SEPARATOR = ".";

interface FeatureIdParts {
  group: FeatureGroup;
  // Its name in the group
  name: string;
}

function splitFeatureId(id: FeatureId): FeatureIdParts {
  const [group = "", ...name] = id.split(SEPARATOR);
  return { group, name: name.join(SEPARATOR) };
}

function featureGroup(id: FeatureId): FeatureGroup {
  return splitFeatureId(id).group;
}

// A feature, or one that its button leads to: "dataStyle.coloring.vertex" is within "dataStyle.coloring", then "dataStyle"
function isWithin(id: FeatureId, target: FeatureTarget): boolean {
  return id === target || id.startsWith(`${target}${SEPARATOR}`);
}

// What leads to a feature, from the closest: "dataStyle.coloring.vertex", then "dataStyle.coloring", then "dataStyle"
function enclosingTargets(id: FeatureId): FeatureTarget[] {
  const parts = id.split(SEPARATOR);
  return parts.map((_part, index) => parts.slice(0, parts.length - index).join(SEPARATOR));
}

// What opens the menu of a feature, from the closest: only its id says it, unless the build found it in another menu
function openersOf({ id, menus }: Feature): FeatureTarget[] {
  return menus ?? enclosingTargets(id).slice(1);
}

export { enclosingTargets, featureGroup, isWithin, openersOf, splitFeatureId };
