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
import type { FilePath } from "@ogw_front/types/files";
import type { IconName } from "@ogw_front/types/ui";
import { parse } from "vue/compiler-sfc";

type RootNode = NonNullable<NonNullable<ReturnType<typeof parse>["descriptor"]["template"]>["ast"]>;
type TemplateNode = RootNode["children"][number];
type ElementNode = Extract<TemplateNode, { tag: string }>;

interface SourceFile {
  path: FilePath;
  code: string;
}

// The file of an import, undefined when it is not one of the sources
type ImportResolver = (specifier: string, importer: FilePath) => FilePath | undefined;

interface ComponentUse {
  component?: FilePath;
  feature?: FeatureId;
  // Whether it shows the feature its own component is given
  isForwarded: boolean;
  icon?: IconName;
  repeated: boolean;
  // What its button leads to besides
  opens?: FeatureTarget;
  // The button of the context menu it is behind
  panel?: string;
}

interface ComponentSource {
  uses: ComponentUse[];
  // The names it gives to the buttons of the context menu
  panels: string[];
  // In its script, or in a file that is only code
  declared: DeclaredFeature[];
}

type Fail = (path: FilePath, line: number, reason: string) => void;

function attribute(element: ElementNode, name: string): string | undefined {
  for (const prop of element.props) {
    if (prop.name === name && "value" in prop) {
      return prop.value?.content ?? "";
    }
  }
  return undefined;
}

// The expression of `:name="expression"`
function binding(element: ElementNode, name: string): string | undefined {
  for (const prop of element.props) {
    if (
      "arg" in prop &&
      prop.name === "bind" &&
      prop.arg?.loc.source === name &&
      prop.exp !== undefined
    ) {
      return prop.exp.loc.source;
    }
  }
  return undefined;
}

// Another component may have a `panel` of its own, without a value
function panelOf(element: ElementNode): string | undefined {
  const name = attribute(element, "panel");
  return name === "" ? undefined : name;
}

function elementsOf(
  node: TemplateNode,
  panel?: string,
): { element: ElementNode; panel?: string }[] {
  if (!("tag" in node)) {
    return [];
  }
  const inner = panelOf(node) ?? panel;
  return [{ element: node, panel }, ...node.children.flatMap((child) => elementsOf(child, inner))];
}

function importedComponents(
  script: string,
  path: FilePath,
  resolveImport: ImportResolver,
): Map<string, FilePath> {
  const components = new Map<string, FilePath>();
  for (const node of nodesOf(parseCode(script))) {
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

function readVueFile(
  { path, code }: SourceFile,
  resolveImport: ImportResolver,
  fail: Fail,
): ComponentSource {
  const { descriptor } = parse(code, { filename: path, sourceMap: false });
  const script = descriptor.scriptSetup ?? descriptor.script;
  const components = importedComponents(script?.content ?? "", path, resolveImport);
  const elements = (descriptor.template?.ast?.children ?? []).flatMap((node) => elementsOf(node));

  const uses = elements.map(({ element, panel }): ComponentUse => {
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
      panel,
    };
  });
  const scriptLine = (script?.loc.start.line ?? 1) - 1;
  return {
    uses,
    panels: elements.map(({ element }) => panelOf(element)).filter((panel) => panel !== undefined),
    declared: declaredInCode(parseCode(script?.content ?? ""), (line, reason) => {
      fail(path, scriptLine + line, reason);
    }),
  };
}

function readSource(file: SourceFile, resolveImport: ImportResolver, fail: Fail): ComponentSource {
  if (file.path.endsWith(".vue")) {
    return readVueFile(file, resolveImport, fail);
  }
  const declared = declaredInCode(parseCode(file.code), (line, reason) => {
    fail(file.path, line, reason);
  });
  return { uses: [], panels: [], declared };
}

export { readSource };
export type { ComponentSource, ComponentUse, ImportResolver, SourceFile };
