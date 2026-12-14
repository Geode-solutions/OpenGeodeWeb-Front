// Third party imports
import { describe, expect, test, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import CameraOrientation from "@ogw_front/components/CameraOrientation.vue";
import { viewerProvide, vuetify } from "@ogw_tests/utils";

vi.mock(import("@kitware/vtk.js/Rendering/Misc/GenericRenderWindow"), async (importOriginal) => {
  const actual = await importOriginal();
  const { fakeGenericRenderWindow } = await import("@ogw_tests/unit/helpers/fake_vtk_cube");
  return {
    ...actual,
    // oxlint-disable-next-line no-unsafe-type-assertion -- the fake only implements what the panel calls
    newInstance: fakeGenericRenderWindow as unknown as typeof actual.newInstance,
  };
});
vi.mock(import("@kitware/vtk.js/Rendering/Core/AnnotatedCubeActor"), async (importOriginal) => {
  const actual = await importOriginal();
  const { fakeAnnotatedCubeActor } = await import("@ogw_tests/unit/helpers/fake_vtk_cube");
  return {
    ...actual,
    // oxlint-disable-next-line no-unsafe-type-assertion -- the fake only implements what the panel calls
    newInstance: fakeAnnotatedCubeActor as unknown as typeof actual.newInstance,
  };
});

vi.setConfig({ testTimeout: 10_000 });

describe("camera orientation panel", () => {
  test("the opposite view button next to close asks for the opposite view", async () => {
    const wrapper = await mountSuspended(CameraOrientation, {
      global: { provide: viewerProvide, plugins: [vuetify] },
      props: { panel: true, show: true },
    });

    const button = wrapper.get('[data-testid="toolPanelActionButton"]');

    expect(button.text()).toBe("Opposite view");

    await button.trigger("click");

    expect(wrapper.emitted("opposite")).toStrictEqual([[]]);
    expect(wrapper.emitted("select")).toBeUndefined();
  });
});
