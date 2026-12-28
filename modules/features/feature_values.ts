// Reads the ids of the features in the code, without running it
import type { Node, ObjectExpression, ObjectProperty } from "@babel/types";
import type { FeatureId } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";
import { babelParse } from "vue/compiler-sfc";

// A name in capitals: its value is in another place of the code
const CONSTANT = /^[A-Z]/u;
const WRITTEN_IN_FULL =
  'the id of a feature must be written in full, such as feature="project.export"';

interface DeclaredFeature {
  id: FeatureId;
  icon?: IconName;
  repeated?: boolean;
}

function parseCode(code: string): Node {
  return babelParse(code, { sourceType: "module", plugins: ["typescript"] });
}

function isNode(value: unknown): value is Node {
  return (
    typeof value === "object" && value !== null && "type" in value && typeof value.type === "string"
  );
}

function nodesOf(node: Node): Node[] {
  const children = Object.values(node)
    .flat()
    .filter((value) => isNode(value));
  return [node, ...children.flatMap((child) => nodesOf(child))];
}

// Whether a value only comes from where the feature is declared, such as `item.feature`
function isForwarded(node: Node): boolean {
  if (node.type === "Identifier") {
    return !CONSTANT.test(node.name);
  }
  return node.type === "MemberExpression" || node.type === "OptionalMemberExpression";
}

function isForwardedExpression(expression: string): boolean {
  const value = nodesOf(parseCode(`(${expression})`)).find(
    (node) => node.type === "ExpressionStatement",
  );
  return value !== undefined && isForwarded(value.expression);
}

function propertyOf(node: ObjectExpression, name: string): ObjectProperty | undefined {
  return node.properties
    .filter((property) => property.type === "ObjectProperty")
    .find(({ key }) => key.type === "Identifier" && key.name === name);
}

function textOf(node: ObjectExpression, name: string): string | undefined {
  const value = propertyOf(node, name)?.value;
  return value?.type === "StringLiteral" ? value.value : undefined;
}

function isTrue(node: ObjectExpression, name: string): boolean {
  const value = propertyOf(node, name)?.value;
  return value?.type === "BooleanLiteral" && value.value;
}

// The buttons listed in the code: { feature: "viewerTools.ruler", icon: "ph-ruler" }. Another object may have a `feature`
function declaredInCode(
  code: Node,
  fail: (line: number, reason: string) => void,
): DeclaredFeature[] {
  return nodesOf(code)
    .filter((node) => node.type === "ObjectExpression")
    .flatMap((node) => {
      const property = propertyOf(node, "feature");
      const id = textOf(node, "feature");
      if (id !== undefined) {
        return [{ id, icon: textOf(node, "icon"), repeated: isTrue(node, "repeated") }];
      }
      const isButton = propertyOf(node, "icon") !== undefined;
      if (property && isButton && !isForwarded(property.value)) {
        fail(property.loc?.start.line ?? 0, WRITTEN_IN_FULL);
      }
      return [];
    });
}

export { WRITTEN_IN_FULL, declaredInCode, isForwardedExpression, nodesOf, parseCode };
export type { DeclaredFeature };
