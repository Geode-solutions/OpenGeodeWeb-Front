import type { FeatureId, FeatureTarget } from "@ogw_front/types/features";
import { closestTo } from "@ogw_front/utils/feature_ids";

interface FeatureButtons {
  addButton: (target: FeatureTarget, button: HTMLElement) => void;
  // From all its targets
  removeButton: (button: HTMLElement) => void;
  buttonOf: (target: FeatureTarget) => HTMLElement | undefined;
  // Of the buttons on the page
  closestTarget: (id: FeatureId) => FeatureTarget | undefined;
  isInButtonOf: (target: FeatureTarget, element: Element) => boolean;
}

// The buttons on the page, of a feature or opening a group of them: each viewer has its own toolbar
function useFeatureButtons(): FeatureButtons {
  const buttons = shallowRef<{ button: HTMLElement; target: FeatureTarget }[]>([]);

  function addButton(target: FeatureTarget, button: HTMLElement): void {
    buttons.value = [...buttons.value, { button, target }];
  }

  function removeButton(button: HTMLElement): void {
    buttons.value = buttons.value.filter((entry) => entry.button !== button);
  }

  function buttonOf(target: FeatureTarget): HTMLElement | undefined {
    return buttons.value.find((entry) => entry.target === target)?.button;
  }

  function closestTarget(id: FeatureId): FeatureTarget | undefined {
    return closestTo(
      id,
      buttons.value.map(({ target }) => target),
    );
  }

  function isInButtonOf(target: FeatureTarget, element: Element): boolean {
    return buttons.value.some((entry) => entry.target === target && entry.button.contains(element));
  }

  return { addButton, removeButton, buttonOf, closestTarget, isInButtonOf };
}

export { useFeatureButtons };
