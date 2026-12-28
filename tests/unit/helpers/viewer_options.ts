// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import type { AttributeRange } from "@ogw_front/types/attribute";
import type { FeatureId } from "@ogw_front/types/features";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import ColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import FileUploader from "@ogw_front/components/FileUploader.vue";
import TextureItem from "@ogw_front/components/Viewer/Options/TextureItem.vue";
import TimeStepSlider from "@ogw_front/components/Viewer/Options/TimeStepSlider.vue";
import { vuetify } from "@ogw_tests/utils";

const ID = "12345678901234567890123456789012";
const OPACITY = 0.5;
const COLOR = { red: 255, green: 0, blue: 0, alpha: OPACITY };
const RANGE: AttributeRange = [0, 1];

async function mountColoringTypeSelector(
  coloringStyleKey: string,
  feature: FeatureId = "dataStyle.coloring",
): Promise<VueWrapper> {
  const wrapper = await mountSuspended(ColoringTypeSelector, {
    global: {
      plugins: [vuetify],
      stubs: {
        ViewerOptionsAttributeSelector: true,
        ViewerOptionsColorPicker: true,
        ViewerOptionsTexturesSelector: true,
      },
    },
    props: {
      dataId: ID,
      feature,
      coloring_style_key: coloringStyleKey,
      color: COLOR,
      opacity: OPACITY,
      vertex_attribute_name: "points",
      vertex_attribute_range: RANGE,
    },
  });
  await flushPromises();
  return wrapper;
}

async function mountTimeStepSlider(timeSteps: number[]): Promise<VueWrapper> {
  const wrapper = await mountSuspended(TimeStepSlider, {
    global: { plugins: [vuetify] },
    props: { timeSteps, modelValue: 0 },
  });
  await flushPromises();
  return wrapper;
}

// The mocked back store answers the texture upload with the response held by the test
async function uploadTexture(
  saveViewableFile: { response: unknown },
  response: unknown,
): Promise<VueWrapper> {
  saveViewableFile.response = response;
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

export { emittedIds, mountColoringTypeSelector, mountTimeStepSlider, uploadTexture };
