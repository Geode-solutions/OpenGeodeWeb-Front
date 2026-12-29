import type { Feature, FeatureId, FeatureTarget } from "@ogw_front/types/features";
import { featureGroup, openersOf } from "@ogw_front/utils/feature_ids";

interface FeatureButtons {
  addButton: (target: FeatureTarget, button: HTMLElement) => void;
  // From all its targets
  removeButton: (button: HTMLElement) => void;
  buttonOf: (target: FeatureTarget) => HTMLElement | undefined;
  // The button that opens the menu of a feature
  openerOf: (id: FeatureId) => HTMLElement | undefined;
  // A feature, then what leads to it from the closest
  targetsOf: (id: FeatureId) => FeatureTarget[];
  // Of the buttons on the page
  closestTarget: (id: FeatureId) => FeatureTarget | undefined;
  // One on each viewer, for it or for its menu: only the user can choose
  hasSeveralButtons: (id: FeatureId) => boolean;
  isInButtonOf: (target: FeatureTarget, element: Element) => boolean;
}

// The buttons on the page, of a feature or opening a group of them: each viewer has its own toolbar, and a table has
// Some on each row. By target, for a new button to concern nothing else
function useFeatureButtons(getFeature: (id: FeatureId) => Feature | undefined): FeatureButtons {
  const buttons = shallowReactive(new Map<FeatureTarget, HTMLElement[]>());
  const targets = new Map<HTMLElement, Set<FeatureTarget>>();

  function addButton(target: FeatureTarget, button: HTMLElement): void {
    buttons.set(target, [...(buttons.get(target) ?? []), button]);
    targets.set(button, (targets.get(button) ?? new Set()).add(target));
  }

  function removeButton(button: HTMLElement): void {
    for (const target of targets.get(button) ?? []) {
      const others = buttons.get(target)?.filter((other) => other !== button) ?? [];
      if (others.length > 0) {
        buttons.set(target, others);
      } else {
        buttons.delete(target);
      }
    }
    targets.delete(button);
  }

  function buttonOf(target: FeatureTarget): HTMLElement | undefined {
    return buttons.get(target)?.[0];
  }

  function openerOf(id: FeatureId): HTMLElement | undefined {
    return (getFeature(id)?.menus ?? [featureGroup(id)])
      .map((menu) => buttonOf(menu))
      .find((button) => button !== undefined);
  }

  function targetsOf(id: FeatureId): FeatureTarget[] {
    return [id, ...openersOf(getFeature(id) ?? { id })];
  }

  function closestTarget(id: FeatureId): FeatureTarget | undefined {
    return targetsOf(id).find((target) => buttons.has(target));
  }

  function hasSeveralButtons(id: FeatureId): boolean {
    const target = closestTarget(id);
    return target !== undefined && (buttons.get(target)?.length ?? 0) > 1;
  }

  function isInButtonOf(target: FeatureTarget, element: Element): boolean {
    return buttons.get(target)?.some((button) => button.contains(element)) === true;
  }

  return {
    addButton,
    removeButton,
    buttonOf,
    openerOf,
    targetsOf,
    closestTarget,
    hasSeveralButtons,
    isInButtonOf,
  };
}

export { useFeatureButtons };
