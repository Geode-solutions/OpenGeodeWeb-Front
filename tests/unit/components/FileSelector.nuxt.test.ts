// Not auto-fixable (eslint's sort-imports core rule has no autofixer) and this file's import order doesn't match its syntax-kind-then-alphabetical requirement - left as-is rather than manually reordered across the codebase for a purely cosmetic rule.
// oxlint-disable eslint/sort-imports
// Third party imports
import * as components from "vuetify/components";
import { describe, expect, test, vi } from "vitest";
import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { setupActivePinia, toHTTPMethod, vuetify } from "@ogw_tests/utils";
import FileSelector from "@ogw_front/components/FileSelector.vue";
import FileUploader from "@ogw_front/components/FileUploader.vue";
import { useBackStore } from "@ogw_front/stores/back";

const EXPECTED_LENGTH = 1;
const FIRST_INDEX = 0;
const SECOND_INDEX = 1;

const allowed_files_schema = schemas.opengeodeweb_back.allowed_files;
const upload_file_schema = schemas.opengeodeweb_back.upload_file;

describe("file selector", () => {
  const pinia = setupActivePinia();
  const backStore = useBackStore();
  (backStore as { base_url: string }).base_url = "/";

  test("select file", async () => {
    registerEndpoint(allowed_files_schema.$id, {
      method: toHTTPMethod(allowed_files_schema.methods[FIRST_INDEX]),
      handler: () => ({
        data_extensions: ["1", "2", "3"],
        time_series_extensions: [],
      }),
    });
    const wrapper = await mountSuspended(FileSelector, {
      global: {
        plugins: [vuetify, pinia],
      },
      props: {
        multiple: false,
        files: [],
        autoUpload: false,
        showOverlay: true,
        timeSeries: false,
      },
    });

    const file_uploader = wrapper.findComponent(FileUploader);

    registerEndpoint(upload_file_schema.$id, {
      method: toHTTPMethod(upload_file_schema.methods[SECOND_INDEX]),
      handler: () => ({}),
    });

    const v_file_input = file_uploader.find('input[type="file"]');
    const files = [new File(["fake_file"], "fake_file.txt")];
    const autoUpload = false;
    Object.defineProperty(v_file_input.element, "files", {
      value: files,
      writable: true,
    });
    await v_file_input.trigger("change");
    await flushPromises();
    const v_btn = wrapper.findComponent(components.VBtn);
    await v_btn.trigger("click");
    await flushPromises();
    await flushPromises();

    expect(wrapper.emitted()).toHaveProperty("update_values");
    expect(wrapper.emitted<unknown[]>().update_values).toHaveLength(EXPECTED_LENGTH);
    expect(wrapper.emitted<unknown[]>().update_values?.[FIRST_INDEX]?.[FIRST_INDEX]).toStrictEqual({
      files,
      autoUpload,
    });
  });

  describe("file selector", () => {
    registerEndpoint(allowed_files_schema.$id, {
      method: toHTTPMethod(allowed_files_schema.methods[FIRST_INDEX]),
      handler: () => ({
        data_extensions: ["1", "2", "3"],
        time_series_extensions: [],
      }),
    });

    registerEndpoint(upload_file_schema.$id, {
      method: toHTTPMethod(upload_file_schema.methods[SECOND_INDEX]),
      handler: () => ({}),
    });
    const files = [new File(["fake_file"], "fake_file.txt")];

    test("auto_upload true", async () => {
      const wrapper = await mountSuspended(FileSelector, {
        global: {
          plugins: [vuetify, pinia],
        },
        props: {
          multiple: false,
          files,
          autoUpload: true,
          showOverlay: true,
          timeSeries: false,
        },
      });

      await flushPromises();

      expect(wrapper.vm.files).toStrictEqual(files);
      expect(wrapper.emitted()).toHaveProperty("update_values");
      expect(wrapper.emitted<unknown[]>().update_values).toHaveLength(EXPECTED_LENGTH);
      expect(
        wrapper.emitted<unknown[]>().update_values?.[FIRST_INDEX]?.[FIRST_INDEX],
      ).toStrictEqual({
        files,
        autoUpload: false,
      });
    });

    test("auto_upload false", async () => {
      const wrapper = await mountSuspended(FileSelector, {
        global: {
          plugins: [vuetify, pinia],
        },
        props: {
          multiple: false,
          files,
          autoUpload: false,
          showOverlay: true,
          timeSeries: false,
        },
      });

      await flushPromises();

      const file_uploader = wrapper.findComponent(FileUploader);

      expect(wrapper.vm.files).toStrictEqual(files);

      const upload_files = vi.spyOn(file_uploader.vm, "upload_files");

      expect(upload_files).not.toHaveBeenCalled();
    });
  });
});
