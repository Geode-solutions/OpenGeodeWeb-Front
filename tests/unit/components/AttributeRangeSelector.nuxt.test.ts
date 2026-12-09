// Third party imports
import { describe, expect, test } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { mountAttributeRangeSelector } from "@ogw_tests/unit/helpers/attribute_selector";

const MINIMUM = 0;
const MAXIMUM = 10;
const SCIENTIFIC_VALUE = 1.5e7;

describe("attributeRangeSelector", () => {
  test("accepts scientific notation on enter", async () => {
    const wrapper = await mountAttributeRangeSelector(MINIMUM, MAXIMUM);
    const input = wrapper.find('[data-testid="attributeMaxInput"] input');
    await input.setValue("1.5e");
    await input.setValue("1.5e7");
    await input.trigger("keydown", { key: "Enter" });
    await flushPromises();

    expect(wrapper.emitted("update:maximum")).toStrictEqual([[SCIENTIFIC_VALUE]]);
  });

  test("ignores invalid values", async () => {
    const wrapper = await mountAttributeRangeSelector(MINIMUM, MAXIMUM);
    const input = wrapper.find<HTMLInputElement>('[data-testid="attributeMinInput"] input');
    await input.setValue("abc");
    await input.trigger("blur");
    await flushPromises();

    expect(wrapper.emitted("update:minimum")).toBeUndefined();
    expect(input.element.value).toBe(String(MINIMUM));
  });
});
