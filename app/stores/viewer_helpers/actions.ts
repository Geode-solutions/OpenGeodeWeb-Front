import { type LaunchArgs, useInfraStore } from "@ogw_front/stores/infra";
import type { AuthToken } from "@ogw_front/types/server";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { Vector3 } from "@kitware/vtk.js/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerRequest } from "./request.js";
import { authorizationHeaders } from "@ogw_front/utils/auth_headers";
import { consola } from "consola";
import opengeodeweb_front_schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import opengeodeweb_viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { useAppStore } from "@ogw_front/stores/app";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

async function pickWorldPosition(
  request: ViewerRequest,
  viewerId: ViewerId,
  x: Coordinate,
  y: Coordinate,
): Promise<Vector3> {
  const schema = opengeodeweb_viewer_schemas.opengeodeweb_viewer.viewer.get_point_position;
  const {
    x: world_x,
    y: world_y,
    z: world_z,
  } = await request({
    schema,
    params: { viewer_id: viewerId, x: Math.round(x), y: Math.round(y) },
  });
  return [world_x, world_y, world_z];
}

async function launchViewerMicroservice(
  args: Readonly<LaunchArgs>,
  onPort: (port: string) => void,
  authToken?: AuthToken,
): Promise<unknown> {
  const appStore = useAppStore();
  const { COMMAND_VIEWER, NUXT_ROOT_PATH } = useRuntimeConfig().public;
  const schema = opengeodeweb_front_schemas.api.local.app.run_viewer;
  const params = {
    COMMAND_VIEWER,
    NUXT_ROOT_PATH,
    args,
  };
  const result = await appStore.request(
    {
      schema,
      params,
      headers: authorizationHeaders(authToken),
    },
    {
      response_function: (response) => {
        onPort(String(response.port));
        useInfraStore().set_microservices_token(response.token);
      },
    },
  );
  return result;
}

// Shows the viewer's warnings about its rendering setup, e.g. software rendering fallback.
// Informational only: a failure is logged, never thrown, so it cannot break the connection.
async function showRenderingWarnings(request: ViewerRequest): Promise<void> {
  const schema = opengeodeweb_viewer_schemas.opengeodeweb_viewer.rendering_warnings;
  try {
    const { warnings } = await request({ schema });
    const feedbackStore = useFeedbackStore();
    for (const warning of warnings) {
      feedbackStore.add_warning(warning);
    }
  } catch (error) {
    consola.warn("[viewer] Rendering warnings unavailable:", String(error));
  }
}

export { launchViewerMicroservice, pickWorldPosition, showRenderingWarnings };
