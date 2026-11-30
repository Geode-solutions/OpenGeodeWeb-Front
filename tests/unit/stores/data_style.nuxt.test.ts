// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { mockViewer, sentRequests } from "@ogw_tests/unit/stores/image_style_helpers";
import { dataStyleDb } from "@ogw_internal/database/database";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const points_schemas = viewer_schemas.opengeodeweb_viewer.mesh.points;
const RED = { red: 255, green: 0, blue: 0, alpha: 1 };

// The style rows a scene holds for a data
async function storedStyle(sceneId: string, dataId: string): Promise<unknown> {
  const style = await dataStyleDb().get([sceneId, dataId]);
  return style;
}

describe("data style store by scene", () => {
  // Styles persist in the database between tests: each test styles its own mesh
  let meshId = "";

  beforeEach(() => {
    setupActivePinia();
    meshId = crypto.randomUUID();
  });

  test("styles are isolated per scene", async () => {
    const request = mockViewer();
    const scene1 = useDataStyleStore("scene_1");
    const scene2 = useDataStyleStore("scene_2");
    await scene1.addDataStyle(meshId, "PointSet3D");
    await scene2.addDataStyle(meshId, "PointSet3D");
    await vi.waitFor(() => {
      expect(scene2.styles[meshId]).toBeDefined();
    });
    const defaultColor = scene2.meshPointsColor(meshId);

    await scene1.setMeshPointsColor(meshId, RED);

    expect(scene1.meshPointsColor(meshId)).toStrictEqual(RED);
    expect(scene2.meshPointsColor(meshId)).toStrictEqual(defaultColor);
    expect(sentRequests(request)).toStrictEqual([
      { schema: points_schemas.color, params: { scene_id: "scene_1", id: meshId, color: RED } },
    ]);
  });

  test("clear deletes the styles of its scene only", async () => {
    await useDataStyleStore("scene_1").addDataStyle(meshId, "PointSet3D");
    await useDataStyleStore("scene_2").addDataStyle(meshId, "PointSet3D");

    await useDataStyleStore("scene_2").clear();

    await expect(storedStyle("scene_1", meshId)).resolves.toBeDefined();
    await expect(storedStyle("scene_2", meshId)).resolves.toBeUndefined();
  });

  test("a duplicated scene styles its own copy", async () => {
    mockViewer();
    const source = useDataStyleStore("scene_1");
    await source.addDataStyle(meshId, "PointSet3D");
    await vi.waitFor(() => {
      expect(source.styles[meshId]).toBeDefined();
    });
    const sourceColor = source.meshPointsColor(meshId);
    const copy = useDataStyleStore("scene_3");

    await copy.importStores(source.exportStores());
    await copy.setMeshPointsColor(meshId, RED);

    expect(source.meshPointsColor(meshId)).toStrictEqual(sourceColor);
    await expect(storedStyle("scene_1", meshId)).resolves.toMatchObject({ scene_id: "scene_1" });
    await expect(storedStyle("scene_3", meshId)).resolves.toMatchObject({ scene_id: "scene_3" });
  });
});
