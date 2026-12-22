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

// The detail of the open events: the row of the objects tree, read without trusting its fields
interface OpenObjectDetail {
  id?: unknown;
  geode_object_type?: unknown;
}

function isOpenableObjectType(geodeObjectType: unknown): geodeObjectType is GeodeObjectType {
  return (
    typeof geodeObjectType === "string" && Object.hasOwn(OPENABLE_OBJECT_ICONS, geodeObjectType)
  );
}

function openableObjectIcon(geodeObjectType: unknown): string | undefined {
  return isOpenableObjectType(geodeObjectType) ? OPENABLE_OBJECT_ICONS[geodeObjectType] : undefined;
}

function openObject(rawItem: OpenObjectDetail): void {
  const eventName =
    rawItem.geode_object_type === "HorizonStack3D" ? HORIZON_STACK_EVENT : OPEN_OBJECT_EVENT;
  globalThis.dispatchEvent(new CustomEvent(eventName, { detail: rawItem }));
}

export type { OpenObjectDetail };
export { OPEN_OBJECT_EVENT, isOpenableObjectType, openObject, openableObjectIcon };
