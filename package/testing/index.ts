import { activeFocus } from '../behaviors/focus-recovery';

export { checkPattern, type UiPattern } from './pattern';

export type PressKey = (key: string) => void | Promise<void>;

export interface KeyboardExpectation {
  readonly key: string;
  /** Resolve the target after interaction so tests can cover replaced nodes. */
  readonly focus: () => Element | null;
}

/** Uses a real browser driver supplied by the test and checks focus after each step. */
export async function checkKeyboardNavigation(
  document: Document,
  press: PressKey,
  steps: readonly KeyboardExpectation[],
): Promise<void> {
  for (const { key, focus } of steps) {
    await press(key);
    const target = focus();
    const root = target?.getRootNode();
    const focused =
      root && 'activeElement' in root
        ? activeFocus(root as Document | ShadowRoot)
        : null;
    if (!target || target.ownerDocument !== document || focused !== target) {
      throw new Error(
        `Unexpected focus after ${key}: expected ${target?.outerHTML ?? 'a mounted target'}.`,
      );
    }
  }
}

/** Checks that a horizontal widget mirrors one forward move in each direction. */
export async function checkDirection({
  document,
  press,
  setup,
}: {
  document: Document;
  press: PressKey;
  setup: (direction: 'ltr' | 'rtl') => KeyboardExpectation['focus'];
}): Promise<void> {
  await checkKeyboardNavigation(document, press, [
    { key: 'ArrowRight', focus: setup('ltr') },
  ]);
  await checkKeyboardNavigation(document, press, [
    { key: 'ArrowLeft', focus: setup('rtl') },
  ]);
}

/** A nested surface must close and restore focus before its owner receives Escape. */
export async function checkPopupOwnership({
  document,
  press,
  layers,
}: {
  document: Document;
  press: PressKey;
  /** Innermost surface first. Each step checks the remaining owners too. */
  layers: readonly {
    open: () => boolean;
    returnFocus: KeyboardExpectation['focus'];
  }[];
}): Promise<void> {
  for (const [index, layer] of layers.entries()) {
    if (!layer.open()) {
      throw new Error(`Expected popup layer ${index + 1} to be open.`);
    }
    await checkFocusRecovery(document, press, layer.returnFocus);
    if (
      layer.open() ||
      layers.slice(index + 1).some((owner) => !owner.open())
    ) {
      throw new Error(`Escape must close only popup layer ${index + 1}.`);
    }
  }
}

export function checkFocusRecovery(
  document: Document,
  press: PressKey,
  focus: KeyboardExpectation['focus'],
) {
  return checkKeyboardNavigation(document, press, [{ key: 'Escape', focus }]);
}
