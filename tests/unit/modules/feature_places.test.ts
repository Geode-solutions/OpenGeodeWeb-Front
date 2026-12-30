// @vitest-environment node
import { component, find, imports } from "@ogw_tests/unit/helpers/feature_sources";
import { describe, expect, test, vi } from "vitest";

vi.setConfig({ testTimeout: 10_000 });

const EXPORT = "project.export";
const EXPORT_TOOLTIP = `<v-btn><FeatureTooltip feature="${EXPORT}" icon="ph-export" /></v-btn>`;
const HOME = { path: "/app/Home.vue", page: "/" };
const DATA = { path: "/app/Data.vue", page: "/data" };
const LAYOUT = { path: "/app/Layout.vue" };

function menuOf(opener: string, content: string): string {
  return `<v-menu><template #activator="{ props }"><v-btn v-bind="props">${opener}</v-btn></template>${content}</v-menu>`;
}

describe("the places of the features", () => {
  test("are the pages that show their component, or every page for the layout", () => {
    const files = {
      "/app/Export.vue": component(EXPORT_TOOLTIP, imports("FeatureTooltip")),
      [HOME.path]: component("<Export />", imports("Export")),
      [DATA.path]: component("<div><Export /></div>", imports("Export")),
      [LAYOUT.path]: component("<Export />", imports("Export")),
    };

    expect(find(files, [HOME, DATA]).places).toStrictEqual({
      [EXPORT]: [{ page: "/" }, { page: "/data" }],
    });
    expect(find(files, [LAYOUT]).places).toStrictEqual({ [EXPORT]: [{}] });
    expect(find(files).places).toStrictEqual({});
  });

  test("include the panel to open first", () => {
    const { places } = find(
      {
        "/app/Export.vue": component(EXPORT_TOOLTIP, imports("FeatureTooltip")),
        [HOME.path]: component(
          '<Row v-if="!userInterfaceStore.showActivity" feature="activity.hidden" icon="ph-x" />',
          imports("Row"),
        ),
        [LAYOUT.path]: component(
          '<div v-if="userInterfaceStore.showActivity"><Export /></div>',
          imports("Export"),
        ),
      },
      [HOME, LAYOUT],
    );

    expect(places).toStrictEqual({
      "activity.hidden": [{ page: "/" }],
      [EXPORT]: [{ panel: "showActivity" }],
    });
  });

  test("are found through the code, and the components Nuxt imports by itself", () => {
    const { places } = find(
      {
        "/app/tools.ts": 'export const RULER = { feature: "tools.ruler", icon: "ph-ruler" };',
        "/app/types.ts": 'export const OTHER = { feature: "tools.other", icon: "ph-dot" };',
        "/app/Late.vue": component('<Row feature="late.row" icon="ph-clock" />', imports("Row")),
        [HOME.path]: component(
          '<AutoRow feature="tree.row" icon="ph-tree" />',
          `import { RULER } from "./tools.ts";
           import type { OTHER } from "./types.ts";
           const Late = defineAsyncComponent(() => import("./Late.vue"));`,
        ),
      },
      [HOME],
    );

    expect(places).toStrictEqual({
      "tree.row": [{ page: "/" }],
      "tools.ruler": [{ page: "/" }],
      "late.row": [{ page: "/" }],
    });
  });

  test("a component that shows itself is read once", () => {
    const { places } = find(
      {
        "/app/Tree.vue": component(
          `<Row feature="tree.row" icon="ph-tree" />${menuOf('<InfoTooltip opens="tree" />', "<Tree />")}`,
          imports("Row", "Tree"),
        ),
        [HOME.path]: component("<Tree />", imports("Tree")),
      },
      [HOME],
    );

    expect(places).toStrictEqual({ "tree.row": [{ page: "/" }] });
  });

  test("a feature named after another menu than its own says which one opens it", () => {
    const [moved, inItsMenu] = ["create", "project"].map((menu) => {
      const content = menuOf(`<InfoTooltip opens="${menu}" />`, "<Export />");
      const files = {
        "/app/Export.vue": component(EXPORT_TOOLTIP, imports("FeatureTooltip")),
        [HOME.path]: component(content, imports("Export")),
      };
      return find(files, [HOME]).features;
    });

    expect(moved).toStrictEqual([{ id: EXPORT, icon: "ph-export", menus: ["create"] }]);
    expect(inItsMenu).toStrictEqual([{ id: EXPORT, icon: "ph-export" }]);
  });

  test("the button that opens a menu is not in it", () => {
    const { features } = find(
      {
        [HOME.path]: component(
          menuOf('<FeatureTooltip feature="tree.filter" icon="ph-funnel" />', "<div />"),
          imports("FeatureTooltip"),
        ),
      },
      [HOME],
    );

    expect(features).toStrictEqual([{ id: "tree.filter", icon: "ph-funnel" }]);
  });
});

describe("the buttons without a tooltip", () => {
  test.each([
    ["a menu", menuOf("", '<v-list-item title="Share" @click="share()" />')],
    ["the top bar", '<v-app-bar><div><v-btn icon="ph-x" @click="share" /></div></v-app-bar>'],
    [
      "the side bar",
      '<v-navigation-drawer><v-btn v-for="page in pages" @click="page.open" /></v-navigation-drawer>',
    ],
  ])("are refused in %s", (_place, template) => {
    expect(() => find({ "/app/Bar.vue": component(template) })).toThrow(/Bar\.vue:\d+.*tooltip/u);
  });

  test.each([
    [
      "with one",
      '<v-app-bar><v-btn @click="share"><InfoTooltip text="Share" /></v-btn></v-app-bar>',
    ],
    [
      "inside the one of Vuetify",
      `<v-app-bar><v-tooltip><template v-slot:activator="{ props }"><v-btn v-bind="props" @click="share" /></template>Share</v-tooltip></v-app-bar>`,
    ],
    ["in the rest of the page", '<v-btn @click="cancel">Cancel</v-btn>'],
    [
      "for the choices of a list",
      menuOf("", '<v-list-item v-for="crs in all" @click="use(crs)" />'),
    ],
    ["for the opener of a menu", menuOf("", "<div />")],
  ])("are accepted %s", (_case, template) => {
    expect(() => find({ "/app/Bar.vue": component(template) })).not.toThrow();
  });
});
