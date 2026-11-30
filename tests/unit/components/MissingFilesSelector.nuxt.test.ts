// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// Not auto-fixable (eslint's sort-imports core rule has no autofixer) and this file's import order doesn't match its syntax-kind-then-alphabetical requirement - left as-is rather than manually reordered across the codebase for a purely cosmetic rule.
// oxlint-disable eslint/sort-imports
// Third party imports
import * as components from "vuetify/components";
import { describe, expect, test, vi } from "vitest";
import { mountSuspended, registerEndpoint } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { mockAs, setupActivePinia, toHTTPMethod, vuetify } from "@ogw_tests/utils";
import DragAndDrop from "@ogw_front/components/DragAndDrop.vue";
import FileUploader from "@ogw_front/components/FileUploader.vue";
import MissingFilesSelector from "@ogw_front/components/MissingFilesSelector.vue";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { uploadPath } from "@ogw_front/utils/upload_path";

const EXPECTED_LENGTH = 1;
const FIRST_INDEX = 0;
const SECOND_INDEX = 1;

const upload_file_schema = schemas.opengeodeweb_back.upload_file;

function missing(files: string[]): object {
  return { has_missing_files: files.length > 0, mandatory_files: files, additional_files: [] };
}

describe("missing files selector", () => {
  const pinia = setupActivePinia();
  const backStore = useBackStore();
  (backStore as { base_url: string }).base_url = "/";

  test("select file", async () => {
    backStore.request = mockAs<typeof backStore.request>(
      vi.fn(
        async (
          _request: unknown,
          callbacks: { response_function?: (response: unknown) => void },
        ) => {
          callbacks?.response_function?.({
            has_missing_files: true,
            mandatory_files: ["fake_file.txt"],
            additional_files: ["fake_file_2.txt"],
          });
          await Promise.resolve();
          return {
            has_missing_files: true,
            mandatory_files: ["fake_file.txt"],
            additional_files: ["fake_file_2.txt"],
          };
        },
      ),
    );

    const wrapper = await mountSuspended(MissingFilesSelector, {
      global: {
        plugins: [vuetify, pinia],
      },
      props: {
        multiple: false,
        geodeObjectTypes: { "fake_file.txt": ["BRep"] },
        filenames: ["fake_file.txt"],
      },
    });

    const file_uploader = wrapper.findComponent(FileUploader);

    expect(file_uploader.exists()).toBe(true);

    const v_file_input = file_uploader.find('input[type="file"]');
    const files = [new File(["fake_file"], "fake_file.txt")];
    Object.defineProperty(v_file_input.element, "files", {
      value: files,
      writable: true,
    });
    await v_file_input.trigger("change");
    await flushPromises();
    const v_btn = file_uploader.findComponent(components.VBtn);

    registerEndpoint(upload_file_schema.$id, {
      method: toHTTPMethod(upload_file_schema.methods[SECOND_INDEX]),
      handler: () => ({}),
    });
    await v_btn.trigger("click");
    await flushPromises();
    await flushPromises();

    expect(wrapper.emitted()).toHaveProperty("update_values");
    expect(wrapper.emitted<unknown[]>().update_values).toHaveLength(EXPECTED_LENGTH);
    expect(wrapper.emitted<unknown[]>().update_values?.[FIRST_INDEX]?.[FIRST_INDEX]).toStrictEqual({
      additional_files: files,
      skipped_files: [],
    });
    expect(wrapper.emitted().increment_step).toHaveLength(EXPECTED_LENGTH);
  });

  test("time series uploads the referenced files found in a folder, level by level", async () => {
    const request_mock = vi.fn();
    request_mock
      .mockResolvedValueOnce(missing(["outputs/a.vtm"]))
      .mockResolvedValueOnce(missing(["outputs/a/b.vtu"]))
      .mockResolvedValue(missing([]));
    backStore.request = mockAs<typeof backStore.request>(request_mock);
    const upload_mock = vi.fn<typeof backStore.upload>().mockResolvedValue({});
    backStore.upload = mockAs<typeof backStore.upload>(upload_mock);

    const wrapper = await mountSuspended(MissingFilesSelector, {
      global: { plugins: [vuetify, pinia] },
      props: { multiple: false, filenames: ["a.pvd"], timeSeries: true },
    });
    const folder = [
      Object.assign(new File(["b"], "b.vtu"), { relativePath: "run/outputs/a/b.vtu" }),
      Object.assign(new File(["a"], "a.vtm"), { relativePath: "run/outputs/a.vtm" }),
      Object.assign(new File(["m"], "model.og_brep"), { relativePath: "run/model.og_brep" }),
    ];
    wrapper.findComponent(DragAndDrop).vm.$emit("files-selected", folder);
    await flushPromises();

    expect(upload_mock.mock.calls.map(([file]) => uploadPath(file))).toStrictEqual([
      "outputs/a.vtm",
      "outputs/a/b.vtu",
    ]);
    expect(wrapper.emitted().increment_step).toHaveLength(EXPECTED_LENGTH);
  });

  test("time series warns when the folder lacks the missing files", async () => {
    backStore.request = mockAs<typeof backStore.request>(
      vi.fn().mockResolvedValue({
        has_missing_files: true,
        mandatory_files: ["a.vtm"],
        additional_files: [],
      }),
    );
    const warning_spy = vi.spyOn(useFeedbackStore(), "add_warning");

    const wrapper = await mountSuspended(MissingFilesSelector, {
      global: { plugins: [vuetify, pinia] },
      props: { multiple: false, filenames: ["a.pvd"], timeSeries: true },
    });
    wrapper.findComponent(DragAndDrop).vm.$emit("files-selected", [new File(["x"], "other.txt")]);
    await flushPromises();

    expect(warning_spy).toHaveBeenCalledWith("The selected folder does not contain: a.vtm");
    expect(wrapper.emitted().increment_step).toBeUndefined();
  });

  test("per file: checks each file with its own type and skips files missing mandatory files", async () => {
    const missing_by_file: Record<string, object> = {
      "a.vtu": missing(["a.vtp"]),
      "b.og_brep": missing([]),
    };
    const request_mock = vi.fn(
      async ({ params }: { params: { filename: string; geode_object_type: string } }) => {
        await Promise.resolve();
        return missing_by_file[params.filename];
      },
    );
    backStore.request = mockAs<typeof backStore.request>(request_mock);

    const wrapper = await mountSuspended(MissingFilesSelector, {
      global: { plugins: [vuetify, pinia] },
      props: {
        multiple: true,
        geodeObjectTypes: { "a.vtu": ["TetrahedralSolid3D"], "b.og_brep": ["BRep"] },
        filenames: ["a.vtu", "b.og_brep", "file.toto"],
      },
    });
    await flushPromises();

    expect(request_mock.mock.calls.map(([request]) => request.params)).toStrictEqual([
      { geode_object_type: "TetrahedralSolid3D", filename: "a.vtu" },
      { geode_object_type: "BRep", filename: "b.og_brep" },
    ]);
    expect(wrapper.text()).toContain("a.vtu");
    expect(wrapper.text()).toContain("Skipped if mandatory files are not added");

    await wrapper.find('[data-testid="skipMissingFilesButton"]').trigger("click");

    expect(wrapper.emitted<unknown[]>().update_values?.[FIRST_INDEX]?.[FIRST_INDEX]).toStrictEqual({
      skipped_files: ["a.vtu"],
    });
    expect(wrapper.emitted().increment_step).toHaveLength(EXPECTED_LENGTH);
  });

  test("per file: a file with several types is checked once per type", async () => {
    const missing_by_type: Record<string, object> = {
      TriangulatedSurface3D: {
        has_missing_files: true,
        mandatory_files: [],
        additional_files: ["surface.txt"],
      },
      TetrahedralSolid3D: {
        has_missing_files: true,
        mandatory_files: ["solid.vtp"],
        additional_files: ["surface.txt"],
      },
    };
    const request_mock = vi.fn(
      async ({ params }: { params: { filename: string; geode_object_type: string } }) => {
        await Promise.resolve();
        return missing_by_type[params.geode_object_type];
      },
    );
    backStore.request = mockAs<typeof backStore.request>(request_mock);

    const wrapper = await mountSuspended(MissingFilesSelector, {
      global: { plugins: [vuetify, pinia] },
      props: {
        multiple: true,
        geodeObjectTypes: { "mesh.vtu": ["TriangulatedSurface3D", "TetrahedralSolid3D"] },
        filenames: ["mesh.vtu"],
      },
    });
    await flushPromises();

    expect(request_mock.mock.calls.map(([request]) => request.params)).toStrictEqual([
      { geode_object_type: "TriangulatedSurface3D", filename: "mesh.vtu" },
      { geode_object_type: "TetrahedralSolid3D", filename: "mesh.vtu" },
    ]);
    expect(wrapper.text()).toContain("solid.vtp");
    // Shared by both types, listed once
    expect(wrapper.text().split("surface.txt")).toHaveLength(2);
    expect(wrapper.emitted().increment_step).toBeUndefined();
  });
});
