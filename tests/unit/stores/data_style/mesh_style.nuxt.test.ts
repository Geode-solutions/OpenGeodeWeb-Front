import { beforeEach, describe, expect, test } from "vitest";
import { recordRequests } from "@ogw_tests/unit/helpers/viewer_requests";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteMeshStyle } from "@ogw_internal/stores/data_style/remote/mesh/index";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const MESH_ID = "mesh-1";
const mesh_schemas = viewer_schemas.opengeodeweb_viewer.mesh;

describe("mesh style", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("applying a style holding only its data_id applies nothing", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_ID, {});

    await expect(
      useRemoteMeshStyle("viewer_1").applyMeshRemoteStyle(MESH_ID),
    ).resolves.toStrictEqual([]);
  });

  test("applying a style holding the time steps of its attributes", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_ID, { timeSteps: {} });

    await expect(
      useRemoteMeshStyle("viewer_1").applyMeshRemoteStyle(MESH_ID),
    ).resolves.toStrictEqual([]);
  });

  // The visibility of the polygons is the one of the whole mesh in the viewer: the last one applied wins
  test("applying the style of a hidden mesh with visible polygons leaves it hidden", async () => {
    const { request, schemas } = recordRequests();
    useViewerStore().request = request;
    await useDataStyleStore("viewer_1").addDataStyle(MESH_ID, "PolygonalSurface3D");
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_ID, { visibility: false });

    await useRemoteMeshStyle("viewer_1").applyMeshRemoteStyle(MESH_ID);

    expect(schemas).toContain(mesh_schemas.polygons.visibility);
    expect(schemas.at(-1)).toBe(mesh_schemas.visibility);
  });
});
