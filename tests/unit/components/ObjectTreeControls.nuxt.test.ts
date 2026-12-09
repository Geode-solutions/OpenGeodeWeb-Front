// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { openSearch } from "@ogw_tests/unit/helpers/object_tree_controls";

describe("object tree toolbar search", () => {
  test("the search field takes the focus as it shows", async () => {
    const wrapper = await openSearch();
    const input = wrapper.find('[data-testid="searchObjectsInput"] input');

    expect(document.activeElement).toBe(input.element);

    wrapper.unmount();
  });

  test("leaving the toolbar folds an empty search back", async () => {
    const wrapper = await openSearch();
    await wrapper.find(".controls-capsule").trigger("focusout", { relatedTarget: document.body });

    expect(wrapper.find(".controls-capsule").classes()).not.toContain("is-expanded");

    wrapper.unmount();
  });

  test("leaving the toolbar keeps a search in progress shown", async () => {
    const wrapper = await openSearch();
    await wrapper.setProps({ search: "corner" });
    await wrapper.find(".controls-capsule").trigger("focusout", { relatedTarget: document.body });

    expect(wrapper.find(".controls-capsule").classes()).toContain("is-expanded");

    wrapper.unmount();
  });
});
