// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import FileUploader from "@ogw_front/components/FileUploader.vue";
import TextureItem from "@ogw_front/components/Viewer/Options/TextureItem.vue";
import { vuetify } from "@ogw_tests/utils";

// The back answers save_viewable_file with the response stored in backResponse
async function uploadTexture(
  backResponse: { saveViewableFile: unknown },
  response: unknown,
): Promise<VueWrapper> {
  backResponse.saveViewableFile = response;
  const wrapper = await mountSuspended(TextureItem, {
    global: { plugins: [vuetify] },
    props: { dataId: "id", textureId: "", textureName: "" },
  });
  await flushPromises();
  wrapper.findComponent(FileUploader).vm.$emit("files_uploaded", [new File(["png"], "tex.png")]);
  await flushPromises();
  return wrapper;
}

function emittedIds(wrapper: VueWrapper): unknown[] {
  return (wrapper.emitted<[{ key: string; value: string }]>().update_value ?? [])
    .map(([payload]) => payload)
    .filter((payload) => payload.key === "id")
    .map((payload) => payload.value);
}

export { emittedIds, uploadTexture };
