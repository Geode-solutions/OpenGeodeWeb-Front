// Lists the features of the app at build, from the components of its layers, in `#build/features`. The search and the
// Chat need all of them, even when their button is not on the page
import { type FoundFeatures, findFeatures } from "./find_features";
import type { ImportResolver, SourceFile } from "./read_component";
import { addTemplate, defineNuxtModule, getLayerDirectories } from "nuxt/kit";
import type { Feature } from "@ogw_front/types/features";
import type { FilePath } from "@ogw_front/types/files";
import type { Nuxt } from "nuxt/schema";
import { consola } from "consola";
import fs from "node:fs";
import { missingFeatureTexts } from "./missing_texts";
import path from "node:path";

declare module "@nuxt/schema" {
  interface NuxtHooks {
    // The features placed in the components
    "features:found": (found: FoundFeatures) => void;
  }
}

const LANGUAGES = ["en", "fr"];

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

function importResolver(nuxt: Nuxt): ImportResolver {
  const aliases = Object.entries(nuxt.options.alias);
  return (specifier, importer) => {
    if (!specifier.endsWith(".vue")) {
      return undefined;
    }
    if (specifier.startsWith(".")) {
      return path.posix.join(path.posix.dirname(importer), specifier);
    }
    const [name, directory] = aliases.find(([alias]) => specifier.startsWith(`${alias}/`)) ?? [];
    if (name === undefined || directory === undefined) {
      return undefined;
    }
    return path.posix.join(realPath(directory), specifier.slice(name.length));
  };
}

function templateOf({ features, panels }: FoundFeatures): string {
  return `// Written by the module "features" of OpenGeodeWeb-Front, from the FeatureTooltip of the components
import type { Feature, FeatureId } from "@ogw_front/types/features";

export const FEATURES: Feature[] = ${JSON.stringify(features, undefined, 2)};

// Behind each button of the context menu
export const PANEL_FEATURES = ${JSON.stringify(panels, undefined, 2)} satisfies Record<string, FeatureId[]>;

export type PanelName = keyof typeof PANEL_FEATURES;
`;
}

function warnAboutTexts(nuxt: Nuxt, features: Feature[]): void {
  for (const language of LANGUAGES) {
    const missing = getLayerDirectories(nuxt)
      .map(({ root }) => path.join(root, "i18n", "locales", `${language}.json`))
      .filter((file) => fs.existsSync(file))
      .map((file): unknown => JSON.parse(fs.readFileSync(file, "utf8")))
      .map((messages) => new Set(missingFeatureTexts(features, messages)));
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
    const files = getLayerDirectories(nuxt).flatMap(({ app }) => sourceFiles(realPath(app)));
    const found = findFeatures(files, importResolver(nuxt));
    addTemplate({
      filename: "features.ts",
      write: true,
      getContents: () => templateOf(found),
    });
    if (nuxt.options.dev) {
      warnAboutTexts(nuxt, found.features);
    }
    nuxt.hook("modules:done", async () => {
      await nuxt.callHook("features:found", found);
    });
  },
});

export type { FoundFeatures } from "./find_features";
