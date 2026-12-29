// Lists the features of the app at build, from the components of its layers, in `#build/features`. The search and the
// Chat need all of them, even when their button is not on the page
import type { Component, Nuxt } from "nuxt/schema";
import { type FoundFeatures, findFeatures } from "./find_features";
import type { SourceFile, SourceImports } from "./read_component";
import { addTemplate, defineNuxtModule, getLayerDirectories } from "nuxt/kit";
import { localeFile, missingFeatureTexts, readMessages } from "./feature_texts";
import type { Feature } from "@ogw_front/types/features";
import type { FilePath } from "@ogw_front/types/files";
import { LANGUAGE_CODES } from "@geode/opengeodeweb-front/shared/languages.ts";
import type { Root } from "./find_places";
import { consola } from "consola";
import fs from "node:fs";
import path from "node:path";

declare module "@nuxt/schema" {
  interface NuxtHooks {
    // The features placed in the components
    "features:found": (found: FoundFeatures) => void;
  }
}

// The layers are links in the workspace, and Windows has its own separators
function realPath(directory: FilePath): FilePath {
  return fs.realpathSync(directory).split(path.sep).join("/");
}

function sourceFiles(directory: FilePath): SourceFile[] {
  return fs
    .globSync("**/*.{vue,ts}", { cwd: directory })
    .toSorted()
    .map((file) => {
      const source = path.posix.join(directory, file.split(path.sep).join("/"));
      return { path: source, code: fs.readFileSync(source, "utf8") };
    });
}

// The directories that an import may start with, such as "@ogw_front/"
function aliasDirectories(nuxt: Nuxt): [string, FilePath][] {
  return Object.entries(nuxt.options.alias)
    .filter(([, directory]) => fs.existsSync(directory) && fs.statSync(directory).isDirectory())
    .map(([alias, directory]) => [`${alias}/`, realPath(directory)]);
}

function importResolver(nuxt: Nuxt, files: SourceFile[]): SourceImports["resolveImport"] {
  const aliases = aliasDirectories(nuxt);
  const paths = new Set(files.map((file) => file.path));

  function pathOf(specifier: string, importer: FilePath): FilePath | undefined {
    if (specifier.startsWith(".")) {
      return path.posix.join(path.posix.dirname(importer), specifier);
    }
    const [alias, directory] = aliases.find(([name]) => specifier.startsWith(name)) ?? [];
    if (alias === undefined || directory === undefined) {
      return undefined;
    }
    return path.posix.join(directory, specifier.slice(alias.length));
  }

  return (specifier, importer) => {
    const file = pathOf(specifier, importer);
    if (file === undefined) {
      return undefined;
    }
    return [
      file,
      `${file}.ts`,
      `${file}.vue`,
      file.replace(/\.js$/u, ".ts"),
      `${file}/index.ts`,
    ].find((candidate) => paths.has(candidate));
  };
}

function autoImportedComponents(components: Component[]): SourceImports["autoImported"] {
  return new Map(
    components
      .filter(({ filePath }) => fs.existsSync(filePath))
      .flatMap(({ pascalName, kebabName, filePath }) => {
        const file = realPath(filePath);
        return [
          [pascalName, file],
          [kebabName, file],
        ];
      }),
  );
}

function vueFiles(directory: FilePath): FilePath[] {
  return fs.globSync("**/*.vue", { cwd: directory }).map((file) => file.split(path.sep).join("/"));
}

function pagesIn(directory: FilePath): Root[] {
  return vueFiles(directory).map((file) => ({
    path: path.posix.join(realPath(directory), file),
    page: `/${file.replace(/(?:(?:^|\/)index)?\.vue$/u, "")}`,
  }));
}

function layoutsIn(directory: FilePath): Root[] {
  return vueFiles(directory).map((file) => ({ path: path.posix.join(realPath(directory), file) }));
}

function foundIn(nuxt: Nuxt, components: Component[]): FoundFeatures {
  const layers = getLayerDirectories(nuxt);
  const files = layers.flatMap(({ app }) => sourceFiles(realPath(app)));
  const imports = {
    resolveImport: importResolver(nuxt, files),
    autoImported: autoImportedComponents(components),
  };
  const roots = [
    ...layers.flatMap(({ appPages }) => pagesIn(appPages)),
    ...layers.flatMap(({ appLayouts }) => layoutsIn(appLayouts)),
  ];
  return findFeatures(files, imports, roots);
}

function templateOf({ features, panels, places }: FoundFeatures): string {
  const states = Object.values(places)
    .flat()
    .map(({ panel }) => panel)
    .filter((panel) => panel !== undefined);
  const statesType = [...new Set(states)].map((state) => JSON.stringify(state)).join(" | ");
  return `// Written by the module "features" of OpenGeodeWeb-Front, from the FeatureTooltip of the components
import type { Feature, FeatureId } from "@ogw_front/types/features";

export const FEATURES: Feature[] = ${JSON.stringify(features, undefined, 2)};

// Behind each button of the context menu
export const PANEL_FEATURES = ${JSON.stringify(panels, undefined, 2)} satisfies Record<string, FeatureId[]>;

export type PanelName = keyof typeof PANEL_FEATURES;

// The states of the user interface store that show a panel with features
export type PanelState = ${statesType || "never"};

// Where the button of each feature is, from the pages and the layouts
export const FEATURE_PLACES: Partial<Record<FeatureId, { page?: string; panel?: PanelState }[]>> = ${JSON.stringify(places, undefined, 2)};
`;
}

function warnAboutTexts(nuxt: Nuxt, features: Feature[]): void {
  for (const language of LANGUAGE_CODES) {
    const missing = getLayerDirectories(nuxt)
      .filter(({ root }) => fs.existsSync(localeFile(root, language)))
      .map(({ root }) => new Set(missingFeatureTexts(features, readMessages(root, language))));
    // A text is in the files of a single layer
    const inNoLayer = [...(missing[0] ?? [])].filter((key) =>
      missing.every((keys) => keys.has(key)),
    );
    if (inNoLayer.length > 0) {
      consola.warn(`Missing texts in "${language}.json":\n${inNoLayer.join("\n")}`);
    }
  }
}

// Nuxt requires the default export of a module
// oxlint-disable-next-line import/no-default-export
export default defineNuxtModule({
  meta: { name: "features" },
  setup(_options, nuxt) {
    let found: FoundFeatures = { features: [], panels: {}, places: {} };
    // Before the templates: Nuxt only reports what they throw, and goes on with the build
    nuxt.hook("components:extend", async (components) => {
      found = foundIn(nuxt, components);
      if (nuxt.options.dev) {
        warnAboutTexts(nuxt, found.features);
      }
      await nuxt.callHook("features:found", found);
    });
    addTemplate({
      filename: "features.ts",
      write: true,
      getContents: () => templateOf(found),
    });
  },
});

export type { FoundFeatures } from "./find_features";
