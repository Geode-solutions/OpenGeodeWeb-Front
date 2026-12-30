import { findFeatures } from "@geode/opengeodeweb-front/modules/features/find_features.ts";

const TOOLTIP = "/app/FeatureTooltip.vue";
const ROW = "/app/Row.vue";

function component(template: string, script = ""): string {
  return `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>`;
}

function imports(...names: string[]): string {
  return names.map((name) => `import ${name} from "./${name}.vue";`).join("\n");
}

const SHARED = {
  [TOOLTIP]: component("<i />"),
  // A row shows the feature it is given, with the icon it is given
  [ROW]: component(
    '<div><slot /><FeatureTooltip :feature="feature" /></div>',
    imports("FeatureTooltip"),
  ),
};

function resolveImport(specifier: string): string {
  return specifier.replace("./", "/app/");
}

function find(
  files: Record<string, string>,
  roots: Parameters<typeof findFeatures>[2] = [],
): ReturnType<typeof findFeatures> {
  const sources = Object.entries({ ...SHARED, ...files }).map(([path, code]) => ({ path, code }));
  const autoImported = new Map([["AutoRow", ROW]]);
  return findFeatures(sources, { resolveImport, autoImported }, roots);
}

export { component, find, imports };
