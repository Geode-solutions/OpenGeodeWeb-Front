// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { clickEye, isOffered, mountOnlineTree, row } from "@ogw_tests/unit/helpers/online_tree";
import { createTopographyMocks, surfaceResponse } from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import { closeViewers } from "@ogw_tests/unit/helpers/topography_view";
import { mockAs } from "@ogw_tests/utils";

vi.setConfig({ testTimeout: 10_000 });

describe("sign of a provider that did not answer", () => {
  afterEach(closeViewers);

  test("is on the row of the topography only, says who, and goes with the eye", async () => {
    const mocks = createTopographyMocks();
    const pinia = await setupTopography(mocks);
    mocks.topographyRequest.mockReset();
    mocks.topographyRequest.mockResolvedValue({
      ...surfaceResponse("surface-1"),
      failed_sources: ["ign_rge_alti"],
    });
    const tree = await mountOnlineTree(pinia);

    expect(isOffered(tree, "rowWarning")).toBe(false);

    await showTopography();
    await flushPromises();
    const sign = row(tree, "Topography").find('[data-testid="rowWarning"]');
    const tooltip = tree
      .findAllComponents(InfoTooltip)
      .find(({ element }) => sign.element.contains(mockAs<Node>(element)));

    expect(tree.findAll('[data-testid="rowWarning"]')).toHaveLength(1);
    expect(tooltip?.props("text")).toBe("No answer from IGN RGE ALTI");
    // Reached with the keyboard, and read by a screen reader
    expect(sign.attributes()).toMatchObject({
      tabindex: "0",
      role: "img",
      "aria-label": "No answer from IGN RGE ALTI",
    });

    await clickEye(tree, "Topography");

    expect(isOffered(tree, "rowWarning")).toBe(false);

    tree.unmount();
  });
});
