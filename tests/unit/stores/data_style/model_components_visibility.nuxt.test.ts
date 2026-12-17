// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { addModel } from "@ogw_tests/unit/helpers/data_store";
import { getSharedState } from "@ogw_internal/stores/data_style/remote/state_shared";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const VIEWER_ID = "viewer_1";

describe("modelComponentsRemoteVisibility", () => {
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
      expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(true);
    });
  });

  test("hidden when one component is hidden", async () => {
    const modelId = "one_hidden_model";
    await addModel(modelId, ["Corner", "Surface", "Surface"]);
    const dataStyleStore = useDataStyleStore(VIEWER_ID);
    await vi.waitFor(() => {
      expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(true);
    });

    getSharedState(VIEWER_ID).updateComponentStyleCache(modelId, "Surface_2", {
      visibility: false,
    });

    expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(false);
  });

  test("hidden when the model has no component", async () => {
    const modelId = "empty_model";
    await addModel(modelId, []);
    const dataStyleStore = useDataStyleStore(VIEWER_ID);

    expect(dataStyleStore.modelComponentsRemoteVisibility(modelId)).toBe(false);
  });
});
