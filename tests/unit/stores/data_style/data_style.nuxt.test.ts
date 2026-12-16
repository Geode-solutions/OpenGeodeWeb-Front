// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataStyleDb,
  sceneStyleDb,
} from "@ogw_internal/database/accessors";
import { mockViewer, sentRequests } from "@ogw_tests/unit/helpers/image_style";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const points_schemas = viewer_schemas.opengeodeweb_viewer.mesh.points;
const RED = { red: 255, green: 0, blue: 0, alpha: 1 };

// The style rows a viewer holds for a data
async function storedStyle(viewerId: string, dataId: string): Promise<unknown> {
  const style = await dataStyleDb().get([viewerId, dataId]);
  return style;
}

// One row in each of the 4 style tables for the viewer
async function seedStyles(viewerId: string, dataId: string): Promise<void> {
  await dataStyleDb().put({ viewer_id: viewerId, data_id: dataId });
  await componentDataStyleDb().put({ viewer_id: viewerId, id_model: dataId, id_component: "c" });
  await componentTypeDataStyleDb().put({ viewer_id: viewerId, id_model: dataId, type: "Surface" });
  await sceneStyleDb().put({ ...getDefaultSceneStyle(), viewer_id: viewerId });
}

async function storedRows(viewerId: string, dataId: string): Promise<unknown[]> {
  const rows = await Promise.all([
    dataStyleDb().get([viewerId, dataId]),
    componentDataStyleDb().get([viewerId, dataId, "c"]),
    componentTypeDataStyleDb().get([viewerId, dataId, "Surface"]),
    sceneStyleDb().get(viewerId),
  ]);
  return rows;
}

describe("data style store by viewer", () => {
  // Styles persist in the database between tests: each test styles its own mesh
  let meshId = "";

  beforeEach(() => {
    setupActivePinia();
    meshId = crypto.randomUUID();
  });

  test("styles are isolated per viewer", async () => {
    const request = mockViewer();
    const viewer1 = useDataStyleStore("viewer_1");
    const viewer2 = useDataStyleStore("viewer_2");
    await viewer1.addDataStyle(meshId, "PointSet3D");
    await viewer2.addDataStyle(meshId, "PointSet3D");
    await vi.waitFor(() => {
      expect(viewer2.styles[meshId]).toBeDefined();
    });
    const defaultColor = viewer2.meshPointsRemoteColor(meshId);

    await viewer1.setMeshPointsRemoteColor(meshId, RED);

    expect(viewer1.meshPointsRemoteColor(meshId)).toStrictEqual(RED);
    expect(viewer2.meshPointsRemoteColor(meshId)).toStrictEqual(defaultColor);
    expect(sentRequests(request)).toStrictEqual([
      { schema: points_schemas.color, params: { viewer_id: "viewer_1", id: meshId, color: RED } },
    ]);
  });

  test("clear deletes the styles of its viewer only", async () => {
    await seedStyles("viewer_1", meshId);
    await seedStyles("viewer_2", meshId);

    await useDataStyleStore("viewer_2").clear();

    const kept = await storedRows("viewer_1", meshId);

    expect(kept.every((row) => row !== undefined)).toBe(true);
    await expect(storedRows("viewer_2", meshId)).resolves.toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("a removed data leaves no style in its viewer, the other data keep theirs", async () => {
    const keptId = crypto.randomUUID();
    await seedStyles("viewer_1", meshId);
    await seedStyles("viewer_1", keptId);
    const store = useDataStyleStore("viewer_1");
    await store.loadFromDatabase();

    await store.removeDataStyle(meshId);

    expect(store.styles[meshId]).toBeUndefined();
    expect(Object.keys(store.componentStyles)).not.toContain(`${meshId}_c`);
    expect(Object.keys(store.componentStyles)).toContain(`${keptId}_c`);

    const [style, componentStyle, typeStyle] = await storedRows("viewer_1", meshId);

    expect([style, componentStyle, typeStyle]).toStrictEqual([undefined, undefined, undefined]);

    const kept = await storedRows("viewer_1", keptId);

    expect(kept.every((row) => row !== undefined)).toBe(true);
  });

  test("a style left without data is not applied", async () => {
    const request = mockViewer();
    useFakeRenderWindow();
    const store = useDataStyleStore("viewer_1");
    await store.addDataStyle(meshId, "PointSet3D");

    await expect(store.applyAllStylesFromState()).resolves.toBeUndefined();

    expect(JSON.stringify(sentRequests(request))).not.toContain(meshId);
  });

  test("a duplicated viewer styles its own copy", async () => {
    mockViewer();
    const source = useDataStyleStore("viewer_1");
    await source.addDataStyle(meshId, "PointSet3D");
    await vi.waitFor(() => {
      expect(source.styles[meshId]).toBeDefined();
    });
    const sourceColor = source.meshPointsRemoteColor(meshId);
    const copy = useDataStyleStore("viewer_3");

    const exported = source.exportStores();
    await copy.importStores(exported);
    await copy.setMeshPointsRemoteColor(meshId, RED);

    // The snapshot is not tied to the viewer it comes from
    expect(exported.styles[meshId]).not.toHaveProperty("viewer_id");
    expect(source.meshPointsRemoteColor(meshId)).toStrictEqual(sourceColor);
    await expect(storedStyle("viewer_1", meshId)).resolves.toMatchObject({
      viewer_id: "viewer_1",
      points: { coloring: { constant: sourceColor } },
    });
    await expect(storedStyle("viewer_3", meshId)).resolves.toMatchObject({ viewer_id: "viewer_3" });
  });
});
