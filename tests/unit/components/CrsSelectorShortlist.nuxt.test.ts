// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  LAMBERT,
  NZGD_3D,
  NZTM,
  mountShortlist,
} from "@ogw_tests/unit/helpers/crs_selector_shortlist";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";

vi.setConfig({ testTimeout: 10_000 });

const EXPECTED_LENGTH = 1;
const FIRST_INDEX = 0;
const PAGE_SIZE = 10;

// oxlint-disable-next-line eslint/init-declarations
let pinia: ReturnType<typeof setupActivePinia>;

describe("favorite and recent crs", () => {
  beforeEach(() => {
    pinia = setupActivePinia();
    (useBackStore() as { base_url: string }).base_url = "/";
  });

  test("shows the favorite and recent crs present in the list as chips", async () => {
    const wrapper = await mountShortlist(pinia, { favorites: [NZTM, NZGD_3D], recent: [LAMBERT] });
    const favoriteChips = wrapper.findAll('[data-testid="crsFavoriteChip"]');
    const recentChips = wrapper.findAll('[data-testid="crsRecentChip"]');

    expect(favoriteChips).toHaveLength(EXPECTED_LENGTH);
    expect(favoriteChips[FIRST_INDEX]?.text()).toContain("EPSG:2193");
    expect(recentChips).toHaveLength(EXPECTED_LENGTH);
    expect(recentChips[FIRST_INDEX]?.text()).toContain("EPSG:2154");
  });

  test("shows the favorites and the recent crs in their own labeled row", async () => {
    const favoritesOnly = await mountShortlist(pinia, { favorites: [NZTM] });

    expect(favoritesOnly.find('[data-testid="crsFavoriteRow"]').text()).toContain("Favorites");
    expect(favoritesOnly.find('[data-testid="crsRecentRow"]').exists()).toBe(false);

    const recentOnly = await mountShortlist(pinia, { recent: [LAMBERT] });

    expect(recentOnly.find('[data-testid="crsRecentRow"]').text()).toContain("Recent");
    expect(recentOnly.find('[data-testid="crsFavoriteRow"]').exists()).toBe(false);
  });

  test("a click on a chip selects its crs", async () => {
    const wrapper = await mountShortlist(pinia, { recent: [{ ...LAMBERT }] });
    await wrapper.find('[data-testid="crsRecentChip"]').trigger("click");

    expect(
      wrapper.emitted<unknown[]>()["update:modelValue"]?.[FIRST_INDEX]?.[FIRST_INDEX],
    ).toStrictEqual(LAMBERT);
  });

  test("a click on a chip shows its crs highlighted in the table", async () => {
    const others = Array.from({ length: PAGE_SIZE + 1 }, (_unused, index) => ({
      authority: "EPSG",
      code: String(index),
      name: `Other ${index}`,
    }));
    const wrapper = await mountShortlist(
      pinia,
      {
        favorites: [LAMBERT],
        "onUpdate:modelValue": async (crs: unknown) => {
          await wrapper.setProps({ modelValue: crs });
        },
      },
      [...others, LAMBERT],
    );
    await wrapper.find('[data-testid="crsSearchInput"] input').setValue("Other");
    await wrapper.find('[data-testid="crsFavoriteChip"]').trigger("click");
    await flushPromises();
    const selectedRow = wrapper.find("tbody tr.bg-primary");

    expect(selectedRow.text()).toContain("RGF93 v1 / Lambert-93");
  });

  test("no chip row nor star column without a shortlist", async () => {
    const wrapper = await mountShortlist(pinia, {});

    expect(wrapper.find('[data-testid="crsFavoriteChip"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="crsRecentChip"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="crsFavoriteToggle"]').exists()).toBe(false);
  });

  test("the star toggles a favorite without selecting the row", async () => {
    const wrapper = await mountShortlist(pinia, { onToggleFavorite: vi.fn() });
    await wrapper.find('[data-testid="crsFavoriteToggle"]').trigger("click");

    expect(
      wrapper.emitted<unknown[]>()["toggle-favorite"]?.[FIRST_INDEX]?.[FIRST_INDEX],
    ).toStrictEqual(NZTM);
    expect(wrapper.emitted()).not.toHaveProperty("update:modelValue");
  });

  test("a favorite shows a filled star on its row and its chip", async () => {
    const wrapper = await mountShortlist(pinia, { favorites: [NZTM], onToggleFavorite: vi.fn() });
    for (const testid of ["crsFavoriteToggle", "crsFavoriteChip"]) {
      expect(wrapper.find(`[data-testid="${testid}"] i`).classes()).toContain("ph-fill");
    }
  });

  test("enter on the star does not select the row", async () => {
    const wrapper = await mountShortlist(pinia, { onToggleFavorite: vi.fn() });
    await wrapper.find('[data-testid="crsFavoriteToggle"]').trigger("keydown", { key: "Enter" });

    expect(wrapper.emitted()).not.toHaveProperty("update:modelValue");
  });
});
