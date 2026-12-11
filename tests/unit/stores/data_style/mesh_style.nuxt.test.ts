import { beforeEach, describe, expect, test } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteMeshStyle } from "@ogw_internal/stores/data_style/remote/mesh/index";

const MESH_ID = "mesh-1";

describe("mesh style", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("applying a style holding only its data_id applies nothing", async () => {
    await useRemoteDataStyleState().mutateStyle(MESH_ID, {});

    await expect(useRemoteMeshStyle().applyMeshRemoteStyle(MESH_ID)).resolves.toStrictEqual([]);
  });
});
