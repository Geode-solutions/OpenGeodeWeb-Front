// Local imports
import { Z_SCALE } from "@ogw_tests/unit/helpers/project_import";

// Constants
const PANEL_WIDTH = 300;
const FOCAL_POINT1 = 1;
const FOCAL_POINT2 = 2;
const FOCAL_POINT3 = 3;
const FOCAL_POINT = [FOCAL_POINT1, FOCAL_POINT2, FOCAL_POINT3];
const VIEW_UP1 = 0;
const VIEW_UP2 = 1;
const VIEW_UP3 = 0;
const VIEW_UP = [VIEW_UP1, VIEW_UP2, VIEW_UP3];
const POSITION1 = 10;
const POSITION2 = 11;
const POSITION3 = 12;
const POSITION = [POSITION1, POSITION2, POSITION3];
const VIEW_ANGLE = 30;
const CLIPPING_RANGE1 = 0.1;
const CLIPPING_RANGE2 = 1000;
const CLIPPING_RANGE = [CLIPPING_RANGE1, CLIPPING_RANGE2];
const POINT_SIZE = 2;

// Snapshot
const snapshotMock = {
  crs: { projectCrs: { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" } },
  data: {
    items: [
      {
        data_id: "abc123",
        geode_id: "11111111-1111-1111-1111-111111111111",
        viewer_object_type: "mesh",
        geode_object_type: "PointSet2D",
        native_file: "native.ext",
        viewable_file: "viewable.ext",
        name: "My Data",
        binary_light_viewable: "VGxpZ2h0RGF0YQ==",
      },
    ],
  },
  viewers: {
    viewers: [{ id: "viewer_1", name: "Viewer 1", view_id: "view" }],
    links: [],
    counter: 1,
  },
  "treeview-viewer_1": {
    isAdditionnalTreeDisplayed: false,
    panelWidth: PANEL_WIDTH,
    model_id: "",
    isTreeCollection: false,
    selectedTree: undefined,
    selectionIds: [],
  },
  "dataStyle-viewer_1": {
    styles: {
      abc123: {
        points: {
          visibility: true,
          coloring: {
            active: "color",
            color: { red: 255, green: 255, blue: 255, alpha: 1 },
            vertex: undefined,
          },
          size: POINT_SIZE,
        },
      },
    },
  },
  basemap: { maps: ["satellite"] },
  cameraManager: { positions: [] },
  "hybridViewer-viewer_1": {
    zScale: Z_SCALE,
    camera_options: {
      focal_point: FOCAL_POINT,
      view_up: VIEW_UP,
      position: POSITION,
      view_angle: VIEW_ANGLE,
      clipping_range: CLIPPING_RANGE,
    },
  },
};

export { snapshotMock };
