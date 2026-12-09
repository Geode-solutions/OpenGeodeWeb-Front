// Normalizes the (optional) legacy `items` field read off the mock snapshot into a plain
// Array, so the test body can `.map()` over it without branching inline.
function toItemsArray(items: Record<string, unknown>[] | undefined): Record<string, unknown>[] {
  return items ?? [];
}

export { toItemsArray };
