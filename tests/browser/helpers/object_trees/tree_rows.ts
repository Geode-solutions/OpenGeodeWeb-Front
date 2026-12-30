// Third party imports
import { type Locator, expect } from "@playwright/test";

const SORT_ICONS = { name: "ph-sort-ascending", id: "ph-list-numbers" } as const;

// The icon of the sort button tells how the rows of the tree are sorted
async function expectSortedBy(tree: Locator, sortType: keyof typeof SORT_ICONS): Promise<void> {
  await expect(
    tree.getByTestId("sortObjectsButton").locator(`.${SORT_ICONS[sortType]}`),
  ).toBeVisible();
}

// The rows of the tree, or those with the given text
function getTreeRows(tree: Locator, text = ""): Locator {
  return tree.getByTestId("treeRowWrapper").filter({ hasText: text });
}

export { expectSortedBy, getTreeRows };
