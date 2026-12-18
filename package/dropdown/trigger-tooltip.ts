import { useLayoutEffect, useRef } from 'preact/hooks';
import { TooltipController } from '../core/popover-controller';
import { bindAriaDescription } from '../core/aria-description';
import { clippedText } from '../core/clipped-text';

export interface TriggerTooltipOptions {
  /** Static hint the host passed as the trigger's `title`. */
  hint?: string;
  /** Also show the selected label while an ellipsis cuts it. */
  overflow?: boolean;
  /** Whether the option list is open. */
  open?: boolean;
}

/** Selected text an ellipsis cuts, including an editable field's value. */
function clippedLabel(trigger: HTMLElement) {
  const input = trigger.querySelector('input');
  const typed =
    input?.value && input.scrollWidth > input.clientWidth ? input.value : '';
  return [clippedText(trigger, { ellipsis: true }), typed]
    .filter(Boolean)
    .join('\n');
}

/**
 * One shared tooltip for a dropdown trigger: the host's hint and, when
 * `overflow` is on, the full label of a cut-off selection. The label is
 * measured whenever the tooltip would open, so resizes and new values count,
 * and nothing opens while the label fits and there is no hint.
 */
export function useTriggerTooltip<T extends HTMLElement>({
  hint,
  overflow = false,
  open = false,
}: TriggerTooltipOptions) {
  const anchor = useRef<T>(null);
  const tooltip = useRef<TooltipController>();
  const expanded = useRef(open);
  expanded.current = open;

  useLayoutEffect(() => {
    const trigger = anchor.current;
    if (!trigger || (!hint && !overflow)) {
      return;
    }
    // The open list already shows every label in full.
    const text = () => {
      const label = overflow && !expanded.current ? clippedLabel(trigger) : '';
      return [label, hint].filter(Boolean).join('\n');
    };
    const controller = new TooltipController();
    tooltip.current = controller;
    // An editable trigger keeps focus in its field, so the field must name the
    // tooltip too; the wrapper still places it and detects hover.
    const field = trigger.querySelector<HTMLElement>('input[role="combobox"]');
    let undescribe: (() => void) | undefined;
    const describe = (next: boolean) => {
      undescribe?.();
      undescribe = undefined;
      const id = controller.element?.id;
      if (next && field && id) {
        undescribe = bindAriaDescription(field, id);
      }
    };
    const release = controller.bind(trigger, hint ?? '', {
      renderContent: text,
      onBeforeOpenChange: (next) => !next || !!text(),
      onOpenChange: describe,
    });
    return () => {
      tooltip.current = undefined;
      describe(false);
      release();
    };
  }, [hint, overflow]);

  useLayoutEffect(() => {
    if (open && overflow) {
      tooltip.current?.hide();
    }
  }, [open, overflow]);

  return anchor;
}
