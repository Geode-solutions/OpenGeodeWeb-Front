import { describe, expect, test, vi } from "vitest";
import BlocksOptions from "@ogw_front/components/Viewer/Generic/Model/BlocksOptions.vue";
import SurfacesOptions from "@ogw_front/components/Viewer/Generic/Model/SurfacesOptions.vue";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { vuetify } from "@ogw_tests/utils";

vi.setConfig({ testTimeout: 10_000 });

const MODEL_ID = "model-1";
const FIRST = "00000000-0000-0000-0000-00000000000a";
const SECOND = "00000000-0000-0000-0000-00000000000b";
const NAME = "pressure";

const cases = [
  {
    name: "blocks",
    component: BlocksOptions,
    props: { blockGeodeId: FIRST, targetBlockGeodeIds: [FIRST, SECOND] },
    setVertexName: "setModelBlocksRemoteVertexAttributeName",
    setElementName: "setModelBlocksRemotePolyhedronAttributeName",
    elementModel: "update:polyhedron_attribute_name",
  },
  {
    name: "surfaces",
    component: SurfacesOptions,
    props: { surfaceId: FIRST, targetSurfaceIds: [FIRST, SECOND] },
    setVertexName: "setModelSurfacesRemoteVertexAttributeName",
    setElementName: "setModelSurfacesRemotePolygonAttributeName",
    elementModel: "update:polygon_attribute_name",
  },
] as const;

describe("model component options", () => {
  test.each(cases)(
    "the $name type options color the targeted components, the component options their component",
    async ({ component, props, setVertexName, setElementName, elementModel }) => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.addDataStyle(MODEL_ID, "BRep");
      const setVertex = vi.spyOn(dataStyleStore, setVertexName).mockResolvedValue(true);
      const setElement = vi.spyOn(dataStyleStore, setElementName).mockResolvedValue(true);
      vi.spyOn(useHybridViewerStore("viewer_1"), "remoteRender").mockResolvedValue();
      const wrapper = await mountSuspended(component, {
        global: {
          plugins: [vuetify],
          stubs: { ViewerOptionsColoringTypeSelector: true, VisibilitySwitch: true },
        },
        props: {
          viewerId: "viewer_1",
          modelId: MODEL_ID,
          collections: undefined,
          activeTab: undefined,
          ...props,
        },
      });
      const [typeSelector, componentSelector] = wrapper.findAllComponents(
        ViewerOptionsColoringTypeSelector,
      );

      typeSelector?.vm.$emit("update:vertex_attribute_name", NAME);
      componentSelector?.vm.$emit(elementModel, NAME);
      await flushPromises();

      expect(setVertex.mock.calls).toStrictEqual([[MODEL_ID, [FIRST, SECOND], NAME]]);
      expect(setElement.mock.calls).toStrictEqual([[MODEL_ID, [FIRST], NAME]]);
    },
  );
});
