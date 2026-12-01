// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataStyleDb,
  sceneStyleDb,
} from "@ogw_internal/database/accessors";
import { mockViewer, sentRequests } from "@ogw_tests/unit/stores/image_style_helpers";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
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

// One row in each of the 4 style tables for the scene
async function seedStyles(sceneId: string, dataId: string): Promise<void> {
  await dataStyleDb().put({ scene_id: sceneId, data_id: dataId });
  await componentDataStyleDb().put({ scene_id: sceneId, id_model: dataId, id_component: "c" });
  await componentTypeDataStyleDb().put({ scene_id: sceneId, id_model: dataId, type: "Surface" });
  await sceneStyleDb().put({ ...getDefaultSceneStyle(), scene_id: sceneId });
}

async function storedRows(sceneId: string, dataId: string): Promise<unknown[]> {
  const rows = await Promise.all([
    dataStyleDb().get([sceneId, dataId]),
    componentDataStyleDb().get([sceneId, dataId, "c"]),
    componentTypeDataStyleDb().get([sceneId, dataId, "Surface"]),
    sceneStyleDb().get(sceneId),
  ]);
  return rows;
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
    await seedStyles("scene_1", meshId);
    await seedStyles("scene_2", meshId);

    await useDataStyleStore("scene_2").clear();

    const kept = await storedRows("scene_1", meshId);

    expect(kept.every((row) => row !== undefined)).toBe(true);
    await expect(storedRows("scene_2", meshId)).resolves.toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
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

    const exported = source.exportStores();
    await copy.importStores(exported);
    await copy.setMeshPointsColor(meshId, RED);

    // The snapshot is not tied to the scene it comes from
    expect(exported.styles[meshId]).not.toHaveProperty("scene_id");
    expect(source.meshPointsColor(meshId)).toStrictEqual(sourceColor);
    await expect(storedStyle("scene_1", meshId)).resolves.toMatchObject({
      scene_id: "scene_1",
      points: { coloring: { constant: sourceColor } },
    });
    await expect(storedStyle("scene_3", meshId)).resolves.toMatchObject({ scene_id: "scene_3" });
  });
});
