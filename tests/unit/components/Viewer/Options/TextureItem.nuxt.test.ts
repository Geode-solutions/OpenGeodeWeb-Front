// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { emittedIds, uploadTexture } from "@ogw_tests/unit/helpers/texture_item";

vi.setConfig({ testTimeout: 10_000 });

type BackRequest = (
  request: { schema: { $id: string } },
  options?: { response_function: (response: unknown) => void },
) => unknown;

const backResponse: { saveViewableFile: unknown } = { saveViewableFile: undefined };

vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): { request: unknown } => ({
    request: vi.fn<BackRequest>().mockImplementation(({ schema }, options) => {
      if (schema.$id.endsWith("save_viewable_file")) {
        options?.response_function(backResponse.saveViewableFile);
        return backResponse.saveViewableFile;
      }
      return { texture_coordinates: [] };
    }),
  }),
}));
vi.mock(import("@ogw_front/composables/batch_style") as Promise<unknown>, () => ({
  useBatchGroup: (): Ref<undefined> => ref<undefined>(undefined),
}));

describe("texture item upload", () => {
  test("uses the first imported item as the texture", async () => {
    const wrapper = await uploadTexture(backResponse, {
      data: [{ id: "texture_1" }, { id: "texture_2" }],
    });

    expect(emittedIds(wrapper)).toStrictEqual(["texture_1"]);
  });

  test("keeps the texture when nothing was imported", async () => {
    const wrapper = await uploadTexture(backResponse, { data: [] });

    expect(emittedIds(wrapper)).toStrictEqual([]);
  });
});
