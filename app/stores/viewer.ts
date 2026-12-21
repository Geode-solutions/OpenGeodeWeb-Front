// Third party imports
// oxlint-disable-next-line no-unassigned-import
import "@kitware/vtk.js/Rendering/OpenGL/Profiles/Geometry";

import type { JsonRpcSchema, RequestHandlers, ResponseOf } from "@ogw_shared/utils/types.js";

// Local imports
import { type Microservice, useInfraStore } from "@ogw_front/stores/infra";
import { type ViewerRequestArgs, callViewer } from "./viewer_helpers/request.js";
import {
  getWebsocketApiPort,
  getWebsocketApiProtocol,
  isCloudMode,
} from "@ogw_front/utils/stores.js";
import {
  launchViewerMicroservice,
  pickWorldPosition,
  showRenderingWarnings,
} from "./viewer_helpers/actions.js";
import { useMicroserviceVersion, useRequestCounter } from "@ogw_internal/stores/microservice";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { Pixels } from "@ogw_front/types/ui";
import type { RpcClient } from "@ogw_shared/utils/call_raw.js";
import { Status } from "@ogw_front/utils/status";
import type { Vector3 } from "@kitware/vtk.js/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { connectImageStream } from "@kitware/vtk.js/Rendering/Misc/RemoteView";
import { initWebSocketClient } from "@ogw_internal/utils/ws_client";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";

interface ViewSize {
  width: Pixels;
  height: Pixels;
}

interface PickedPoint {
  x: Coordinate | undefined;
  y: Coordinate | undefined;
  z: Coordinate | undefined;
}

export const useViewerStore = defineStore(
  "viewer",
  // oxlint-disable-next-line max-lines-per-function, max-statements
  () => {
    const infraStore = useInfraStore();
    const default_local_port = ref("1234");
    // oxlint-disable-next-line no-unsafe-type-assertion -- placeholder before the real client is set by ws_connect.
    const client = ref<RpcClient>({} as RpcClient);
    const config = ref<unknown>(undefined);
    const picking_mode = ref(false);
    // The viewer the point was picked in
    const picked_viewer_id = ref<ViewerId | undefined>(undefined);
    const picked_point = ref<PickedPoint>({
      x: undefined,
      y: undefined,
      z: undefined,
    });
    // Pixel size of the remote rendering view of each viewer, as sent to the server by RemoteView.resize()
    const view_sizes = ref<Record<ViewerId, ViewSize>>({});
    const { request_counter, is_busy, start_request, stop_request } = useRequestCounter();
    const status = ref(Status.NOT_CONNECTED);
    // The viewer warnings are shown once, not again on each reconnection
    const rendering_warnings_shown = ref(false);
    const protocol = computed(() => getWebsocketApiProtocol());
    const port = computed(() => getWebsocketApiPort(default_local_port.value));
    const base_url = computed(() => {
      let viewer_url = `${protocol.value}://${infraStore.domain_name}:${port.value}`;
      if (isCloudMode()) {
        viewer_url += `/viewer`;
      }
      viewer_url += "/ws";
      return viewer_url;
    });
    function toggle_picking_mode(value: boolean): void {
      picking_mode.value = value;
    }
    function set_view_size(viewerId: ViewerId, width: Pixels, height: Pixels): void {
      view_sizes.value[viewerId] = { width, height };
    }
    // A closed viewer keeps no size
    function forget_view_size(viewerId: ViewerId): void {
      Reflect.deleteProperty(view_sizes.value, viewerId);
    }
    // 0×0 while the view of the viewer is not sized yet
    function view_size_of(viewerId: ViewerId): ViewSize {
      return view_sizes.value[viewerId] ?? { width: 0, height: 0 };
    }
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    async function request<Schema extends JsonRpcSchema>(
      args: ViewerRequestArgs<Schema>,
      callbacks: RequestHandlers<ResponseOf<Schema>> = {},
    ): Promise<ResponseOf<Schema>> {
      const microservice = {
        $id: "viewer",
        client: client.value,
        base_url: base_url.value,
        start_request,
        stop_request,
      };
      const result = await callViewer(microservice, args, callbacks);
      return result;
    }
    async function pick_world_position(
      viewerId: ViewerId,
      x: Coordinate,
      y: Coordinate,
    ): Promise<Vector3> {
      const position = await pickWorldPosition(request, viewerId, x, y);
      return position;
    }
    async function set_picked_point(
      viewerId: ViewerId,
      x: Coordinate,
      y: Coordinate,
    ): Promise<void> {
      const [world_x, world_y, world_z] = await pick_world_position(viewerId, x, y);
      picked_viewer_id.value = viewerId;
      picked_point.value = { x: world_x, y: world_y, z: world_z };
    }
    async function ws_connect(): Promise<void> {
      if (status.value === Status.CONNECTED) {
        return;
      }
      await navigator.locks.request("viewer.ws_connect", async () => {
        if (status.value === Status.CONNECTED) {
          return;
        }
        try {
          status.value = Status.CONNECTING;
          const wsClient = await initWebSocketClient(base_url.value, client.value, {
            onConnectionClose: () => {
              status.value = Status.NOT_CONNECTED;
            },
            secret: infraStore.microservices_token,
          });
          // oxlint-disable-next-line no-unsafe-type-assertion -- initWebSocketClient's return is not typed as RpcClient.
          client.value = wsClient as unknown as RpcClient;
          connectImageStream(client.value.getConnection().getSession());
          // oxlint-disable-next-line no-unsafe-type-assertion -- endBusy is not part of the RpcClient type.
          (client.value as unknown as { endBusy: () => void }).endBusy();
          // The project starts from viewer_1 alone, whatever viewers the viewer still holds
          const viewersStore = await loadViewersStore();
          await viewersStore.resetViewers();
          status.value = Status.CONNECTED;
        } catch (error) {
          status.value = Status.NOT_CONNECTED;
          throw error;
        }
        if (!rendering_warnings_shown.value) {
          rendering_warnings_shown.value = true;
          void showRenderingWarnings(request);
        }
      });
    }
    // The signature the infra store calls, see Microservice in stores/infra
    async function launch(
      ...[args, authToken]: Parameters<NonNullable<Microservice["launch"]>>
    ): Promise<unknown> {
      const result = await launchViewerMicroservice(
        args,
        (new_port) => {
          default_local_port.value = new_port;
        },
        authToken,
      );
      return result;
    }
    async function connect(): Promise<void> {
      await ws_connect();
    }
    const { version, get_version } = useMicroserviceVersion(request);
    return {
      default_local_port,
      client,
      config,
      picking_mode,
      picked_point,
      picked_viewer_id,
      view_sizes,
      set_view_size,
      view_size_of,
      forget_view_size,
      request_counter,
      status,
      protocol,
      port,
      base_url,
      is_busy,
      toggle_picking_mode,
      set_picked_point,
      pick_world_position,
      ws_connect,
      start_request,
      stop_request,
      launch,
      connect,
      request,
      version,
      get_version,
    };
  },
  {
    share: {
      omit: ["status", "client", "view_sizes"],
    },
  },
);
