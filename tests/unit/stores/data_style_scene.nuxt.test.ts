// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { mockViewer } from "@ogw_tests/unit/stores/image_style_helpers";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";

vi.setConfig({ testTimeout: 10_000 });

const BACKGROUND = { red: 10, green: 20, blue: 30, alpha: 1 };
const TEXT_COLOR = { red: 250, green: 240, blue: 230, alpha: 0.5 };
const PROJECT_STYLE = {
  id: "scene" as const,
  background_color: { red: 1, green: 2, blue: 3, alpha: 1 },
  text: {
    color: { red: 4, green: 5, blue: 6, alpha: 1 },
    font_family: "times" as const,
  },
  orientation_widget: "compass" as const,
};
const USER_STYLE = {
  background_color: BACKGROUND,
  text: { color: TEXT_COLOR, font_family: "courier" as const },
  orientation_widget: "axes" as const,
};

function mockHybridBackground(): void {
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.setBackgroundColor = mockAs<typeof hybridViewerStore.setBackgroundColor>(
    vi.fn(async () => {
      await Promise.resolve();
    }),
  );
}

describe("scene style of the user", () => {
  beforeEach(async () => {
    setupActivePinia();
    mockViewer();
    mockHybridBackground();
    // The scene style is first read from the database: a change made before would be replaced
    await useDataStyleState().loadFromDatabase();
  });

  afterEach(() => {
    useSceneStylePreference().value = {};
  });

  test("keeps each scene choice of the menu as the user scene style", async () => {
    const dataStyleStore = useDataStyleStore();
    const { text } = getDefaultSceneStyle();

    await dataStyleStore.setSceneBackgroundColor(BACKGROUND);

    expect(useSceneStylePreference().value).toStrictEqual({
      background_color: BACKGROUND,
      text,
      orientation_widget: getDefaultSceneStyle().orientation_widget,
    });

    await dataStyleStore.setSceneTextColor(TEXT_COLOR);
    await dataStyleStore.setSceneFontFamily("courier");
    await dataStyleStore.setSceneOrientationWidget("compass");

    expect(useSceneStylePreference().value).toStrictEqual({
      ...USER_STYLE,
      orientation_widget: "compass",
    });
  });

  test("leaves the user scene style when a project is loaded", async () => {
    const dataStyleStore = useDataStyleStore();
    useSceneStylePreference().value = USER_STYLE;

    await dataStyleStore.importSceneStyle(PROJECT_STYLE);
    await dataStyleStore.applySceneStyle();

    expect(dataStyleStore.sceneStyle).toStrictEqual(PROJECT_STYLE);
    expect(useSceneStylePreference().value).toStrictEqual(USER_STYLE);
  });

  test("gives a project saved without scene style the user one", async () => {
    const dataStyleStore = useDataStyleStore();
    useSceneStylePreference().value = USER_STYLE;

    await dataStyleStore.importSceneStyle(undefined);

    expect(dataStyleStore.sceneStyle).toStrictEqual({
      id: "scene",
      ...USER_STYLE,
    });
  });
});
