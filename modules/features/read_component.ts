// Reads what a component shows: the components it is made of, and the features it gives them
import {
  type DeclaredFeature,
  WRITTEN_IN_FULL,
  declaredInCode,
  isForwardedExpression,
  nodesOf,
  parseCode,
} from "./feature_values";
import type { FeatureId, FeatureTarget } from "@ogw_front/types/features";
import {
  type Surroundings,
  attribute,
  binding,
  elementsOf,
  lacksTooltip,
  settingsOf,
} from "./surroundings";
import type { FilePath } from "@ogw_front/types/files";
import type { IconName } from "@ogw_front/types/ui";
import type { Node } from "@babel/types";
import { parse } from "vue/compiler-sfc";

interface SourceFile {
  path: FilePath;
  code: string;
}

interface SourceImports {
  // The file of an import, undefined when it is not one of the sources
  resolveImport: (specifier: string, importer: FilePath) => FilePath | undefined;
  // The components that need no import, by the names a template gives them
  autoImported: ReadonlyMap<string, FilePath>;
}

interface ComponentUse {
  component?: FilePath;
  feature?: FeatureId;
  // Whether it shows the feature its own component is given
  isForwarded: boolean;
  icon?: IconName;
  repeated: boolean;
  // What its button leads to besides
  opens?: FeatureTarget;
  around: Surroundings;
}

interface ComponentSource {
  uses: ComponentUse[];
  // The names it gives to the buttons of the context menu
  panels: string[];
  // In its script, or in a file that is only code
  declared: DeclaredFeature[];
  // Even the ones its template does not show itself, such as the content of a menu listed in a file of code
  imported: FilePath[];
}

type Fail = (path: FilePath, line: number, reason: string) => void;

const WITHOUT_TOOLTIP =
  "a button of a bar or a menu needs a tooltip: a FeatureTooltip, or an InfoTooltip when it is not a feature";

function importedComponents(
  code: Node,
  path: FilePath,
  { resolveImport, autoImported }: SourceImports,
): Map<string, FilePath> {
  const components = new Map(autoImported);
  for (const node of nodesOf(code)) {
    if (node.type === "ImportDeclaration") {
      const file = resolveImport(node.source.value, path);
      const [specifier] = node.specifiers;
      if (file !== undefined && specifier?.type === "ImportDefaultSpecifier") {
        components.set(specifier.local.name, file);
      }
    }
  }
  return components;
}

// Of `import value from "file"`, and of `import("file")`. A type shows nothing
function importedFrom(node: Node): string | undefined {
  if (node.type === "ImportDeclaration") {
    return node.importKind === "type" ? undefined : node.source.value;
  }
  if (node.type === "CallExpression" && node.callee.type === "Import") {
    const [source] = node.arguments;
    return source?.type === "StringLiteral" ? source.value : undefined;
  }
  return undefined;
}

function importedFiles(code: Node, path: FilePath, { resolveImport }: SourceImports): FilePath[] {
  return nodesOf(code)
    .map((node) => importedFrom(node))
    .filter((specifier) => specifier !== undefined)
    .map((specifier) => resolveImport(specifier, path))
    .filter((file) => file !== undefined);
}

function readVueFile(
  { path, code }: SourceFile,
  imports: SourceImports,
  fail: Fail,
): ComponentSource {
  const { descriptor } = parse(code, { filename: path, sourceMap: false });
  const script = descriptor.scriptSetup ?? descriptor.script;
  const scriptCode = parseCode(script?.content ?? "");
  const components = importedComponents(scriptCode, path, imports);
  const elements = elementsOf(descriptor.template?.ast?.children ?? []);
  for (const placed of elements.filter((item) => lacksTooltip(item))) {
    fail(path, placed.element.loc.start.line, WITHOUT_TOOLTIP);
  }

  const uses = elements.map(({ element, around }): ComponentUse => {
    const bound = binding(element, "feature");
    if (bound !== undefined && !isForwardedExpression(bound)) {
      fail(path, element.loc.start.line, WRITTEN_IN_FULL);
    }
    return {
      component: components.get(element.tag),
      feature: attribute(element, "feature"),
      isForwarded: bound === "feature",
      icon: attribute(element, "icon"),
      repeated: attribute(element, "repeated") !== undefined,
      opens: attribute(element, "opens"),
      around,
    };
  });
  const scriptLine = (script?.loc.start.line ?? 1) - 1;
  return {
    uses,
    panels: elements.map(({ element }) => settingsOf(element)).filter((name) => name !== undefined),
    declared: declaredInCode(scriptCode, (line, reason) => {
      fail(path, scriptLine + line, reason);
    }),
    imported: importedFiles(scriptCode, path, imports),
  };
}

function readSource(file: SourceFile, imports: SourceImports, fail: Fail): ComponentSource {
  if (file.path.endsWith(".vue")) {
    return readVueFile(file, imports, fail);
  }
  const code = parseCode(file.code);
  const declared = declaredInCode(code, (line, reason) => {
    fail(file.path, line, reason);
  });
  return { uses: [], panels: [], declared, imported: importedFiles(code, file.path, imports) };
}

export { readSource };
export type { ComponentSource, ComponentUse, SourceFile, SourceImports };
