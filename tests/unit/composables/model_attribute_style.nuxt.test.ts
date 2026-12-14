// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { runInViewer } from "@ogw_tests/utils";

// Local imports
import { useModelAttributeStyle } from "@ogw_front/composables/model_attribute_style";

const MODEL_ID = "model";
const COMPONENT_BLOCK_ID = 48;
const BLOCK_GEODE_ID = "block";

const setColorMap =
  vi.fn<(modelId: string, blockGeodeIds: string[], colorMap: string) => boolean>();
const remoteRender = vi.fn<() => undefined>();

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, () => ({
  useDataStyleStore: (): Record<string, unknown> => ({
    modelBlockRemoteActiveColoring: (): string => "polyhedron",
    modelBlocksRemotePolyhedronAttributeName: (): string => "pressure",
    modelBlocksRemotePolyhedronAttributeColorMap: (): string => "batlow",
    setModelBlocksRemotePolyhedronAttributeColorMap: setColorMap,
  }),
}));
vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, () => ({
  useDataStore: (): Record<string, unknown> => ({
    getComponentsByBlockIds: (): { type: string; geode_id: string }[] => [
      { type: "Block", geode_id: BLOCK_GEODE_ID },
    ],
  }),
}));
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, () => ({
  useHybridViewerStore: (): Record<string, unknown> => ({ remoteRender }),
}));
vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): Record<string, unknown> => ({
    request: vi.fn<() => { attributes: [] }>().mockReturnValue({ attributes: [] }),
  }),
}));

describe("model attribute style", () => {
  test("applies the colormap to the model blocks of the picked scalar bar", async () => {
    const { currentColormap, applyGlobalColormap } = runInViewer(() =>
      useModelAttributeStyle(ref(MODEL_ID), ref([COMPONENT_BLOCK_ID])),
    );
    await flushPromises();

    expect(currentColormap.value).toBe("batlow");

    await applyGlobalColormap("viridis");

    expect(setColorMap).toHaveBeenCalledWith(MODEL_ID, [BLOCK_GEODE_ID], "viridis");
    expect(remoteRender).toHaveBeenCalledWith();
  });
});
