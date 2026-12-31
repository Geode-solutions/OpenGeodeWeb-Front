// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { USER_SCENE_STYLE, mockHybridBackground } from "@ogw_tests/unit/helpers/scene_style";
import { mockViewer, sentRequests } from "@ogw_tests/unit/helpers/image_style";
import { OPAQUE_WHITE } from "@ogw_front/utils/rgb";
import { SCENE_DEFAULT_TEXT_COLOR } from "@ogw_front/utils/default_styles/constants";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const { set_text_style } = viewer_schemas.opengeodeweb_viewer.viewer;
const DARK_BACKGROUND = { red: 20, green: 20, blue: 20, alpha: 1 };
const LIGHT_BACKGROUND = { red: 240, green: 240, blue: 240, alpha: 1 };

const PROJECT_STYLE = {
  id: "scene" as const,
  background_color: { red: 1, green: 2, blue: 3, alpha: 1 },
  text: {
    color: { red: 4, green: 5, blue: 6, alpha: 1 },
    font_family: "times" as const,
  },
  orientation_widget: "axes" as const,
};

describe("scene style of the user", () => {
  beforeEach(async () => {
    setupActivePinia();
    mockViewer();
    mockHybridBackground();
    // The scene style is first read from the database: a change made before would be replaced
    await useRemoteDataStyleState("viewer_1").loadFromDatabase();
  });

  afterEach(() => {
    useSceneStylePreference().value = {};
  });

  test("keeps each scene choice of the menu as the user scene style", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    const { background_color, text, orientation_widget } = USER_SCENE_STYLE;

    await dataStyleStore.setSceneRemoteBackgroundColor(background_color);
    await dataStyleStore.setSceneRemoteTextColor(text.color);
    await dataStyleStore.setSceneRemoteFontFamily(text.font_family);
    await dataStyleStore.setSceneRemoteOrientationWidget(orientation_widget);

    expect(useSceneStylePreference().value).toStrictEqual(USER_SCENE_STYLE);
  });

  test("keeps only the chosen value, not the rest of a loaded project style", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    await dataStyleStore.importSceneRemoteStyle(PROJECT_STYLE);

    await dataStyleStore.setSceneRemoteBackgroundColor(USER_SCENE_STYLE.background_color);
    await dataStyleStore.setSceneRemoteFontFamily(USER_SCENE_STYLE.text.font_family);

    expect(useSceneStylePreference().value).toStrictEqual({
      background_color: USER_SCENE_STYLE.background_color,
      text: { font_family: USER_SCENE_STYLE.text.font_family },
    });
  });

  test("leaves the user scene style when a project is loaded", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    useSceneStylePreference().value = USER_SCENE_STYLE;

    await dataStyleStore.importSceneRemoteStyle(PROJECT_STYLE);
    await dataStyleStore.applySceneRemoteStyle();

    expect(dataStyleStore.sceneStyle).toMatchObject(PROJECT_STYLE);
    expect(useSceneStylePreference().value).toStrictEqual(USER_SCENE_STYLE);
  });

  test("gives a project saved without scene style the user one", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    useSceneStylePreference().value = USER_SCENE_STYLE;

    await dataStyleStore.importSceneRemoteStyle(undefined);

    expect(dataStyleStore.sceneStyle).toMatchObject({ id: "scene", ...USER_SCENE_STYLE });
  });
});

describe("scene text color on a background change", () => {
  beforeEach(async () => {
    setupActivePinia();
    mockViewer();
    mockHybridBackground();
    await useRemoteDataStyleState("viewer_1").loadFromDatabase();
    // The database keeps the scene style of the previous test
    await useDataStyleStore("viewer_1").importSceneRemoteStyle(undefined);
  });

  afterEach(() => {
    useSceneStylePreference().value = {};
  });

  test("turns the text light on a dark background, then dark again on a light one", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.setSceneRemoteBackgroundColor(DARK_BACKGROUND);

    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(OPAQUE_WHITE);

    await dataStyleStore.setSceneRemoteBackgroundColor(LIGHT_BACKGROUND);

    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(SCENE_DEFAULT_TEXT_COLOR);
    // The automatic color is not a choice of the user: the next backgrounds still adapt it
    expect(useSceneStylePreference().value).toStrictEqual({ background_color: LIGHT_BACKGROUND });
  });

  test("applies a background to this scene alone, not to the next ones", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.applySceneRemoteBackgroundColor(DARK_BACKGROUND);

    expect(dataStyleStore.sceneStyle.background_color).toStrictEqual(DARK_BACKGROUND);
    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(OPAQUE_WHITE);
    expect(useSceneStylePreference().value).toStrictEqual({});
  });

  test("sends the text style only when the background change needs another color", async () => {
    const request = mockViewer();
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.setSceneRemoteBackgroundColor(LIGHT_BACKGROUND);

    expect(sentRequests(request)).toStrictEqual([]);

    await dataStyleStore.setSceneRemoteBackgroundColor(DARK_BACKGROUND);

    expect(sentRequests(request)).toStrictEqual([
      {
        schema: set_text_style,
        params: {
          viewer_id: "viewer_1",
          color: { red: 255, green: 255, blue: 255 },
          font_family: "arial",
          opacity: 1,
        },
      },
    ]);
  });

  test("follows quick background changes up to the last one", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await Promise.all([
      dataStyleStore.setSceneRemoteBackgroundColor(DARK_BACKGROUND),
      dataStyleStore.setSceneRemoteBackgroundColor(LIGHT_BACKGROUND),
    ]);

    expect(dataStyleStore.sceneStyle.background_color).toStrictEqual(LIGHT_BACKGROUND);
    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(SCENE_DEFAULT_TEXT_COLOR);
  });

  test("keeps the text color the user chose, even black on a dark background", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    await dataStyleStore.setSceneRemoteTextColor(SCENE_DEFAULT_TEXT_COLOR);

    await dataStyleStore.setSceneRemoteBackgroundColor(DARK_BACKGROUND);

    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(SCENE_DEFAULT_TEXT_COLOR);
  });

  test("keeps the text color of a loaded project", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    await dataStyleStore.importSceneRemoteStyle(PROJECT_STYLE);

    await dataStyleStore.setSceneRemoteBackgroundColor(DARK_BACKGROUND);

    expect(dataStyleStore.sceneStyle.text.color).toStrictEqual(PROJECT_STYLE.text.color);
  });
});
