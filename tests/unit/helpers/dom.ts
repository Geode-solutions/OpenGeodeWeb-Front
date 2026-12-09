// Clicks the element of the document matching the selector, like a user would
function click(selector: string): void {
  document.body.querySelector(selector)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function clickTestId(testId: string): void {
  click(`[data-testid="${testId}"]`);
}

export { click, clickTestId };
