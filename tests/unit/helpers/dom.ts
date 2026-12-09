// Clicks the element of the page matching the selector, if any
function click(selector: string): void {
  document.body.querySelector(selector)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function clickTestId(testId: string): void {
  document.body
    .querySelector(`[data-testid="${testId}"]`)
    ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function moveMouse(clientX: number): void {
  document.dispatchEvent(new MouseEvent("mousemove", { clientX }));
}

export { click, clickTestId, moveMouse };
