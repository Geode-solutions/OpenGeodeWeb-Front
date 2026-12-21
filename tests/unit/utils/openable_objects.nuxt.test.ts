import {
  OPEN_OBJECT_EVENT,
  isOpenableObjectType,
  openObject,
  openableObjectIcon,
} from "@ogw_front/utils/openable_objects";
import { describe, expect, test, vi } from "vitest";

vi.setConfig({ testTimeout: 10_000 });

const HORIZON_STACK_EVENT = "open-horizon-stack-modal";

function openedItems(eventName: string, item: { geode_object_type: string }): unknown[] {
  const details: unknown[] = [];
  function listener(event: Event): void {
    if (event instanceof CustomEvent) {
      details.push(event.detail);
    }
  }
  globalThis.addEventListener(eventName, listener);
  openObject(item);
  globalThis.removeEventListener(eventName, listener);
  return details;
}

describe("openable objects", () => {
  test("horizon stacks and physical problems are opened, not viewed", () => {
    expect(isOpenableObjectType("HorizonStack3D")).toBe(true);
    expect(isOpenableObjectType("PhysicalProblem")).toBe(true);
    expect(isOpenableObjectType("BRep")).toBe(false);
    expect(isOpenableObjectType(undefined)).toBe(false);
  });

  test("each openable object has its icon", () => {
    expect(openableObjectIcon("HorizonStack3D")).toBe("ph-stack");
    expect(openableObjectIcon("PhysicalProblem")).toBe("ph-tornado");
    expect(openableObjectIcon("BRep")).toBeUndefined();
    expect(openableObjectIcon("toString")).toBeUndefined();
  });

  test("a physical problem is opened by the tool that opens it", () => {
    const item = { geode_object_type: "PhysicalProblem" };

    expect(openedItems(OPEN_OBJECT_EVENT, item)).toStrictEqual([item]);
    expect(openedItems(HORIZON_STACK_EVENT, item)).toStrictEqual([]);
  });

  test("a horizon stack keeps its own dialog", () => {
    const item = { geode_object_type: "HorizonStack3D" };

    expect(openedItems(HORIZON_STACK_EVENT, item)).toStrictEqual([item]);
    expect(openedItems(OPEN_OBJECT_EVENT, item)).toStrictEqual([]);
  });
});
