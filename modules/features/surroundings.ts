// What is around each element of a template, for the place of the buttons
import type { FeatureTarget } from "@ogw_front/types/features";
import type { parse } from "vue/compiler-sfc";

type RootNode = NonNullable<NonNullable<ReturnType<typeof parse>["descriptor"]["template"]>["ast"]>;
type TemplateNode = RootNode["children"][number];
type ElementNode = Extract<TemplateNode, { tag: string }>;

interface Surroundings {
  // The button of the context menu it is behind
  settings?: string;
  // The state of the user interface store that shows it, such as "showStepper"
  panel?: string;
  // What the buttons of the menus around it open, from the outer one
  menus: FeatureTarget[];
  // Among the buttons of a bar or a menu
  bar?: "bar" | "menu";
}

interface PlacedElement {
  element: ElementNode;
  around: Surroundings;
}

const MENU = "v-menu";
const BARS = new Set(["v-app-bar", "v-navigation-drawer"]);
const BUTTONS = new Set(["v-btn", "v-list-item"]);
const TOOLTIP = "v-tooltip";
const TOOLTIPS = new Set(["FeatureTooltip", "InfoTooltip", TOOLTIP]);
const PANEL_STATE = /(?<!!)\buserInterfaceStore\.(?<state>show\w+)/u;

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

// Whether it has `v-name`, or `v-name:argument`
function hasDirective(element: ElementNode, name: string, argument?: string): boolean {
  return element.props.some(
    (prop) =>
      "arg" in prop &&
      prop.name === name &&
      (argument === undefined || prop.arg?.loc.source === argument),
  );
}

// Another component may have a `panel` of its own, without a value
function settingsOf(element: ElementNode): string | undefined {
  const name = attribute(element, "panel");
  return name === "" ? undefined : name;
}

function panelOf(element: ElementNode): string | undefined {
  return element.props
    .filter((prop) => "exp" in prop && ["if", "else-if", "show"].includes(prop.name))
    .map((prop) => PANEL_STATE.exec(prop.loc.source)?.groups?.state)
    .find((state) => state !== undefined);
}

function elementsIn(nodes: TemplateNode[]): ElementNode[] {
  const elements = nodes.filter((node) => "tag" in node);
  return [...elements, ...elements.flatMap(({ children }) => elementsIn(children))];
}

function isActivator(node: TemplateNode): boolean {
  return "tag" in node && hasDirective(node, "slot", "activator");
}

function openedBy(menu: ElementNode): FeatureTarget | undefined {
  return elementsIn(menu.children.filter((node) => isActivator(node)))
    .map((element) => attribute(element, "opens") ?? attribute(element, "feature"))
    .find((target) => target !== undefined);
}

function insideOf(element: ElementNode, around: Surroundings): Surroundings {
  const inside = { ...around, settings: settingsOf(element) ?? around.settings };
  if (element.tag === MENU) {
    const menus = [...around.menus, openedBy(element)].filter((target) => target !== undefined);
    return { ...inside, menus, bar: "menu" };
  }
  if (BARS.has(element.tag)) {
    return { ...inside, bar: "bar" };
  }
  return inside;
}

// The button that opens a menu is not in it, and the one of a tooltip has it around
function aroundActivator(element: ElementNode, around: Surroundings): Surroundings {
  return { ...around, bar: element.tag === TOOLTIP ? undefined : around.bar };
}

function placedElements(node: TemplateNode, around: Surroundings): PlacedElement[] {
  if (!("tag" in node)) {
    return [];
  }
  // The choices of a list in a menu are not buttons of the interface
  const isChoice = around.bar === "menu" && hasDirective(node, "for");
  const own = {
    ...around,
    panel: panelOf(node) ?? around.panel,
    bar: isChoice ? undefined : around.bar,
  };
  const inside = insideOf(node, own);
  const activator = aroundActivator(node, own);
  return [
    { element: node, around: own },
    ...node.children.flatMap((child) =>
      placedElements(child, isActivator(child) ? activator : inside),
    ),
  ];
}

function lacksTooltip({ element, around }: PlacedElement): boolean {
  return (
    around.bar !== undefined &&
    BUTTONS.has(element.tag) &&
    hasDirective(element, "on", "click") &&
    !elementsIn(element.children).some(({ tag }) => TOOLTIPS.has(tag))
  );
}

function elementsOf(nodes: TemplateNode[]): PlacedElement[] {
  return nodes.flatMap((node) => placedElements(node, { menus: [] }));
}

export { attribute, binding, elementsOf, lacksTooltip, settingsOf };
export type { ElementNode, PlacedElement, Surroundings };
