// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { getSharedState } from "@ogw_internal/stores/data_style/state_shared";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const VIEWER_ID = "viewer_1";
const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";

async function addModel(modelId: string, componentTypes: string[]): Promise<void> {
  const dataStore = useDataStore();
  await dataStore.addItem({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    name: modelId,
    viewer_object_type: "model",
    geode_object_type: "BRep",
  });
  await dataStore.addComponents({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    viewer_object_type: "model",
    geode_object_type: "BRep",
    mesh_components: componentTypes.map((type, index) => ({
      geode_id: `${type}_${index}`,
      name: `${type} ${index}`,
      type,
      block_id: index + 1,
      is_active: true,
    })),
    collection_components: [],
  });
}

describe("modelComponentsVisibility", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore(VIEWER_ID).clear();
  });

  test("visible when every component is", async () => {
    const modelId = "all_visible_model";
    await addModel(modelId, ["Corner", "Surface", "Surface"]);
    const dataStyleStore = useDataStyleStore(VIEWER_ID);

    await vi.waitFor(() => {
      expect(dataStyleStore.modelComponentsVisibility(modelId)).toBe(true);
    });
  });

  test("hidden when one component is hidden", async () => {
    const modelId = "one_hidden_model";
    await addModel(modelId, ["Corner", "Surface", "Surface"]);
    const dataStyleStore = useDataStyleStore(VIEWER_ID);
    await vi.waitFor(() => {
      expect(dataStyleStore.modelComponentsVisibility(modelId)).toBe(true);
    });

    getSharedState(VIEWER_ID).updateComponentStyleCache(modelId, "Surface_2", {
      visibility: false,
    });

    expect(dataStyleStore.modelComponentsVisibility(modelId)).toBe(false);
  });

  test("hidden when the model has no component", async () => {
    const modelId = "empty_model";
    await addModel(modelId, []);
    const dataStyleStore = useDataStyleStore(VIEWER_ID);

    expect(dataStyleStore.modelComponentsVisibility(modelId)).toBe(false);
  });
});
