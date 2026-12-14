// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { USER_SCENE_STYLE, mockHybridBackground } from "@ogw_tests/unit/helpers/scene_style";
import { mockViewer } from "@ogw_tests/unit/helpers/image_style";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";

vi.setConfig({ testTimeout: 10_000 });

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
