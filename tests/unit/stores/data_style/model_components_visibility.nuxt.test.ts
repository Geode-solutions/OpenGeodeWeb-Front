// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { getSharedState } from "@ogw_internal/stores/data_style/remote/state_shared";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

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
      viewer_id: index + 1,
      is_active: true,
    })),
    collection_components: [],
  });
}

describe("modelComponentsRemoteVisibility", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore().clear();
  });

  test("visible when every component is", async () => {
    const modelId = "all_visible_model";
    await addModel(modelId, ["Corner", "Surface", "Surface"]);
    const dataStyleStore = useDataStyleStore();

    await vi.waitFor(() => {
      expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(true);
    });
  });

  test("hidden when one component is hidden", async () => {
    const modelId = "one_hidden_model";
    await addModel(modelId, ["Corner", "Surface", "Surface"]);
    const dataStyleStore = useDataStyleStore();
    await vi.waitFor(() => {
      expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(true);
    });

    getSharedState().updateComponentStyleCache(modelId, "Surface_2", { visibility: false });

    expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(false);
  });

  test("hidden when the model has no component", async () => {
    const modelId = "empty_model";
    await addModel(modelId, []);
    const dataStyleStore = useDataStyleStore();

    expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(false);
  });
});
