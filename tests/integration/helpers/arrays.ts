// Narrows the first item of an array (e.g. the first component id of a model) through a real runtime check
function firstElement<Item>(array: readonly Item[]): Item {
  const [element] = array;
  if (element === undefined) {
    throw new Error("Expected array to contain at least one element");
  }
  return element;
}

export { firstElement };
