// Third party imports
import { type Mock, vi } from "vitest";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";

// Local imports
import type { ViewerStyle } from "@ogw_internal/stores/data_style/remote/types";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

type SetBackgroundColor = (color: ColorRGB) => Promise<void>;

// A whole scene style a user chose, unlike every default one
const USER_SCENE_STYLE: Readonly<Omit<ViewerStyle, "id">> = {
  background_color: { red: 10, green: 20, blue: 30, alpha: 1 },
  text: {
    color: { red: 250, green: 240, blue: 230, alpha: 0.5 },
    font_family: "courier",
  },
  orientation_widget: "compass",
};

// The local renderer takes any background color at once
function mockHybridBackground(): Mock<SetBackgroundColor> {
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  const setBackgroundColor = vi.fn<SetBackgroundColor>(async () => {
    await Promise.resolve();
  });
  hybridViewerStore.setBackgroundColor =
    mockAs<typeof hybridViewerStore.setBackgroundColor>(setBackgroundColor);
  return setBackgroundColor;
}

export { USER_SCENE_STYLE, mockHybridBackground };
