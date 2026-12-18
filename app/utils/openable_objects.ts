import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";

// The objects the viewer does not show: their row in the objects tree opens them instead of
// Toggling a visibility, with the button of this icon
const OPENABLE_OBJECT_ICONS: Partial<Record<GeodeObjectType, string>> = {
  HorizonStack3D: "ph-stack",
  PhysicalProblem: "ph-tornado",
};

// The horizon stacks keep the event their dialog listens to; the other objects are opened by
// The tool of the app that declares their type
const HORIZON_STACK_EVENT = "open-horizon-stack-modal";
const OPEN_OBJECT_EVENT = "open-geode-object";

function openableObjectIcon(geodeObjectType: unknown): string | undefined {
  const entry = Object.entries(OPENABLE_OBJECT_ICONS).find(([type]) => type === geodeObjectType);
  return entry?.[1];
}

function isOpenableObjectType(geodeObjectType: unknown): boolean {
  return openableObjectIcon(geodeObjectType) !== undefined;
}

function openObject(rawItem: { geode_object_type?: unknown }): void {
  const eventName =
    rawItem.geode_object_type === "HorizonStack3D" ? HORIZON_STACK_EVENT : OPEN_OBJECT_EVENT;
  globalThis.dispatchEvent(new CustomEvent(eventName, { detail: rawItem }));
}

export { OPEN_OBJECT_EVENT, isOpenableObjectType, openObject, openableObjectIcon };
