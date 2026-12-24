import type { FeatureGroup, FeatureId, FeatureTarget } from "@ogw_front/types/features";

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

// The closest one that leads to a feature: the setting, then the menu it is in
function closestTo(id: FeatureId, targets: FeatureTarget[]): FeatureTarget | undefined {
  const [closest] = targets
    .filter((target) => isWithin(id, target))
    .toSorted((first, second) => second.length - first.length);
  return closest;
}

export { closestTo, featureGroup, isWithin, splitFeatureId };
