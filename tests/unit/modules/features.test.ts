// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { findFeatures } from "@geode/opengeodeweb-front/modules/features/find_features.ts";

vi.setConfig({ testTimeout: 10_000 });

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

function find(files: Record<string, string>): ReturnType<typeof findFeatures> {
  const sources = Object.entries({ ...SHARED, ...files }).map(([path, code]) => ({ path, code }));
  return findFeatures(sources, resolveImport);
}

describe("the features found in the components", () => {
  test("a tooltip declares its feature", () => {
    const { features } = find({
      "/app/Export.vue": component(
        '<v-btn><FeatureTooltip feature="project.export" icon="ph-export" /></v-btn>',
        imports("FeatureTooltip"),
      ),
      "/app/Tree.vue": component(
        '<v-btn><FeatureTooltip feature="tree.focus" icon="ph-target" repeated /></v-btn>',
        imports("FeatureTooltip"),
      ),
    });

    expect(features).toStrictEqual([
      { id: "project.export", icon: "ph-export" },
      { id: "tree.focus", icon: "ph-target", repeated: true },
    ]);
  });

  test("a list of buttons declares its features, in a component or in a file of its own", () => {
    const { features } = find({
      "/app/Bar.vue": component(
        '<v-btn v-for="item in items"><FeatureTooltip :feature="item.feature" /></v-btn>',
        `${imports("FeatureTooltip")}\nconst items = [{ feature: "bar.chat", icon: "ph-chat" }];`,
      ),
      "/app/toolbar.ts":
        'export const RULER = { feature: "tools.ruler", icon: "ph-ruler", action: (): void => {} };',
    });

    expect(features).toStrictEqual([
      { id: "bar.chat", icon: "ph-chat" },
      { id: "tools.ruler", icon: "ph-ruler" },
    ]);
  });

  test("a feature placed several times takes the icon of the component that shows it", () => {
    const { features } = find({
      "/app/Visibility.vue": component(
        '<Row :feature="feature" icon="ph-eye"><input /></Row>',
        imports("Row"),
      ),
      "/app/Mesh.vue": component(
        '<Visibility feature="style.visibility" />',
        imports("Visibility"),
      ),
      "/app/Model.vue": component(
        '<Visibility feature="style.visibility" />',
        imports("Visibility"),
      ),
    });

    expect(features).toStrictEqual([{ id: "style.visibility", icon: "ph-eye" }]);
  });

  test.each([
    [`<FeatureTooltip :feature="\`style.\${name}\`" />`, ""],
    ['<FeatureTooltip :feature="idOf(name)" />', ""],
    ['<FeatureTooltip :feature="EXPORT" />', ""],
    ["<i />", `const item = { feature: \`style.\${name}\`, icon: "ph-eye" };`],
    ["<i />", 'const item = { feature: idOf(name), icon: "ph-eye" };'],
  ])("refuses a computed id: %s %s", (template, script) => {
    const files = {
      "/app/Computed.vue": component(template, `${imports("FeatureTooltip")}\n${script}`),
    };

    expect(() => find(files)).toThrow(/Computed\.vue:\d+.*written in full/u);
  });

  test("leaves the objects that are not a button", () => {
    const { features } = find({ "/app/map.ts": "export const city = { feature: featureAt(0) };" });

    expect(features).toStrictEqual([]);
  });

  test("refuses two icons for a feature, or none", () => {
    const [first, second] = ["ph-eye", "ph-circle"].map((icon) => ({
      [`/app/${icon}.vue`]: component(
        `<FeatureTooltip feature="style.visibility" icon="${icon}" />`,
        imports("FeatureTooltip"),
      ),
    }));
    const none = component('<FeatureTooltip feature="style.opacity" />', imports("FeatureTooltip"));

    expect(() => find({ ...first, ...second })).toThrow(/style\.visibility.*ph-eye.*ph-circle/u);
    expect(() => find({ "/app/None.vue": none })).toThrow(/style\.opacity.*no icon/u);
  });
});

const PANEL = component('<div><slot name="options" /></div>');
const COLORING = component(
  `<Row :feature="feature" icon="ph-paint" opens="style.coloring" />
   <FeatureTooltip feature="style.coloring.range" icon="ph-range" />`,
  imports("Row", "FeatureTooltip"),
);

describe("the features behind a button of the context menu", () => {
  test("are the ones of its content, without the ones behind another setting", () => {
    const { panels } = find({
      "/app/Panel.vue": PANEL,
      "/app/Coloring.vue": COLORING,
      "/app/Points.vue": component(
        `<Panel panel="points">
           <template #options><Row feature="style.size" icon="ph-ruler" /><Coloring feature="style.coloring.type" /></template>
         </Panel>
         <Row feature="style.other" icon="ph-dot" />`,
        imports("Panel", "Row", "Coloring"),
      ),
    });

    expect(panels).toStrictEqual({ points: ["style.size", "style.coloring.type"] });
  });

  test("refuses two buttons of the same name", () => {
    const button = component('<Panel panel="points" />', imports("Panel"));

    expect(() =>
      find({ "/app/Panel.vue": PANEL, "/app/First.vue": button, "/app/Second.vue": button }),
    ).toThrow(/panel "points"/u);
  });
});
