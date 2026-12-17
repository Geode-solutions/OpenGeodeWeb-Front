// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  IMAGE_TYPES,
  mockHybridVisibility,
  mockViewer,
  sentRequests,
} from "@ogw_tests/unit/helpers/image_style";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { getDefaultStyle } from "@ogw_front/utils/default_styles";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteImageStyle } from "@ogw_internal/stores/data_style/remote/image/index";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const image_schemas = viewer_schemas.opengeodeweb_viewer.image;
const HALF_OPACITY = 0.5;
const LOW_OPACITY = 0.2;
const STORED_OPACITY = 0.3;

describe("image default style", () => {
  test.each(IMAGE_TYPES)("%s is visible and opaque", (type) => {
    expect(getDefaultStyle(type)).toStrictEqual({ visibility: true, opacity: 1 });
  });
});

describe("image style", () => {
  // Styles persist in the database between tests: each test styles its own image
  let imageId = "";

  beforeEach(() => {
    setupActivePinia();
    imageId = crypto.randomUUID();
  });

  test("applying a style holding only its data_id applies nothing", async () => {
    const request = mockViewer();
    await useRemoteDataStyleState("viewer_1").mutateStyle(imageId, {});

    await expect(
      useRemoteImageStyle("viewer_1").applyImageRemoteStyle(imageId),
    ).resolves.toStrictEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  test("an unknown style key is refused", async () => {
    mockViewer();
    await useRemoteDataStyleState("viewer_1").mutateStyle(imageId, { points: {} });

    await expect(useRemoteImageStyle("viewer_1").applyImageRemoteStyle(imageId)).rejects.toThrow(
      "Unknown image key: points",
    );
  });

  test.each([true, false])("visibility %s is sent and stored", async (visibility) => {
    const request = mockViewer();
    const setVisibility = mockHybridVisibility();
    const imageStyle = useRemoteImageStyle("viewer_1");

    await imageStyle.setImageRemoteVisibility(imageId, visibility);

    expect(sentRequests(request)).toStrictEqual([
      {
        schema: image_schemas.visibility,
        params: { viewer_id: "viewer_1", id: imageId, visibility },
      },
    ]);
    expect(setVisibility).toHaveBeenCalledWith(imageId, visibility);
    expect(imageStyle.imageRemoteVisibility(imageId)).toBe(visibility);
  });

  test.each([0, HALF_OPACITY, 1])("opacity %s is sent and stored", async (opacity) => {
    const request = mockViewer();
    const imageStyle = useRemoteImageStyle("viewer_1");

    await imageStyle.setImageRemoteOpacity(imageId, opacity);

    expect(sentRequests(request)).toStrictEqual([
      { schema: image_schemas.opacity, params: { viewer_id: "viewer_1", id: imageId, opacity } },
    ]);
    expect(imageStyle.imageRemoteOpacity(imageId)).toBe(opacity);
  });

  test("a failed request leaves the style unchanged", async () => {
    const viewerStore = useViewerStore();
    viewerStore.request = mockAs<typeof viewerStore.request>(
      vi.fn<() => Promise<never>>().mockRejectedValue(new Error("viewer down")),
    );
    await useRemoteDataStyleState("viewer_1").mutateStyle(imageId, {
      visibility: true,
      opacity: 1,
    });
    const imageStyle = useRemoteImageStyle("viewer_1");

    await expect(imageStyle.setImageRemoteOpacity(imageId, LOW_OPACITY)).rejects.toThrow(
      "viewer down",
    );
    await expect(imageStyle.setImageRemoteVisibility(imageId, false)).rejects.toThrow(
      "viewer down",
    );
    expect(imageStyle.imageRemoteOpacity(imageId)).toBe(1);
    expect(imageStyle.imageRemoteVisibility(imageId)).toBe(true);
  });

  test("applying the stored style sends its visibility and opacity", async () => {
    const request = mockViewer();
    mockHybridVisibility();
    await useRemoteDataStyleState("viewer_1").mutateStyle(imageId, {
      visibility: false,
      opacity: STORED_OPACITY,
    });

    await useRemoteImageStyle("viewer_1").applyImageRemoteStyle(imageId);

    const sent = sentRequests(request);

    expect(sent).toHaveLength(2);
    expect(sent).toContainEqual({
      schema: image_schemas.visibility,
      params: { viewer_id: "viewer_1", id: imageId, visibility: false },
    });
    expect(sent).toContainEqual({
      schema: image_schemas.opacity,
      params: { viewer_id: "viewer_1", id: imageId, opacity: STORED_OPACITY },
    });
  });
});
