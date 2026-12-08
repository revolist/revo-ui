import { useEffect, useRef, useState } from 'preact/hooks';
import { createControlId } from '../../core/control-id';
import type { ColorHsba } from './color-space';
import { hasPickerContent, type PickerLayout } from './picker-content';
import type { ColorPickerPanelProps } from './picker-props';
import {
  DEFAULT_COLOR_PICKER_LABELS,
  type ColorPickerLabels,
  type PickerField,
} from './types';
import {
  useInputErrors,
  useOpenState,
  usePickerState,
  type PickerState,
} from './use-picker-state';
import { usePopover } from './use-popover';

export type PickerRootProps = ColorPickerPanelProps & {
  readonly label: string;
  readonly value?: string;
  readonly disabled?: boolean;
  readonly invalidColor?: string;
  readonly className: string;
  readonly onChange?: (value: string | undefined) => void;
};

export function pickerLayout(props: PickerRootProps): PickerLayout {
  return {
    area: props.area ?? true,
    xChannel: props.xChannel,
    yChannel: props.yChannel,
    showDots: props.showDots ?? false,
    sliders: props.sliders ?? ['hue', 'alpha'],
    sliderOrientation: props.sliderOrientation ?? 'horizontal',
    sliderLabels: props.sliderLabels ?? false,
    eyeDropper: props.eyeDropper ?? true,
    swatches: props.swatches ?? [],
    inputs: props.inputs ?? [],
    formatSelect: props.formatSelect ?? false,
    alpha: props.alpha ?? true,
  };
}

/**
 * Message precedence: unreadable typed text, then `validate`, then the
 * host's `errorMessage` while `invalid` is set.
 */
export function pickerMessage(
  props: PickerRootProps,
  color: ColorHsba,
  labels: ColorPickerLabels,
  hasInputError: boolean,
) {
  const validation = props.validate?.(color) || undefined;
  const hostMessage = props.invalid ? props.errorMessage : undefined;
  const message = hasInputError
    ? (props.invalidColor ?? labels.invalidColor)
    : (validation ?? hostMessage);
  const invalid = Boolean(props.invalid || validation || hasInputError);
  return { message, invalid };
}

function pickerIds(id: string, props: PickerRootProps) {
  return {
    root: id,
    label: `${id}-label`,
    description: props.description ? `${id}-description` : undefined,
    error: `${id}-error`,
    popover: `${id}-content`,
    anchor: `--${id}-anchor`,
  };
}

export type PickerIds = ReturnType<typeof pickerIds>;

function usePickerIds(props: PickerRootProps) {
  const [ownId] = useState(() => createControlId('rv-color-picker'));
  return pickerIds(props.id ?? ownId, props);
}

/** The field every control shares, and the message it is described by. */
function usePickerField(
  props: PickerRootProps,
  ids: PickerIds,
  labels: ColorPickerLabels,
  state: PickerState,
) {
  const inputErrors = useInputErrors();
  const color =
    props.alpha === false ? { ...state.color, alpha: 1 } : state.color;
  const { message, invalid } = pickerMessage(
    props,
    color,
    labels,
    inputErrors.hasError,
  );
  const describedBy =
    [ids.description, message && ids.error].filter(Boolean).join(' ') ||
    undefined;
  const field: PickerField = {
    color,
    labels,
    disabled: props.disabled,
    readOnly: props.readOnly,
    required: props.required,
    invalid,
    describedBy,
    onChange: state.change,
    onInputError: inputErrors.report,
  };
  return { field, message };
}

/** All picker state and derived values; rendering lives in `PickerRoot`. */
export function usePickerModel(props: PickerRootProps) {
  const ids = usePickerIds(props);
  const labels = { ...DEFAULT_COLOR_PICKER_LABELS, ...props.labels };
  const locked = Boolean(props.disabled || props.readOnly);
  const state = usePickerState({ ...props, locked });
  const open = useOpenState(props);
  const layout = pickerLayout(props);
  const withPopover = !props.inline && hasPickerContent(layout);
  const popover = usePopover({
    enabled: withPopover && !props.disabled,
    open: open.open,
    autoFocus: props.openAutoFocus ?? true,
    onToggle: open.report,
  });
  const { field, message } = usePickerField(props, ids, labels, state);
  const chooseSwatch = (next: ColorHsba) => {
    state.change(next, 'end');
    if (props.closeOnSelect) {
      popover.close();
    }
  };
  return {
    ids,
    state,
    open,
    layout,
    withPopover,
    popover,
    message,
    field,
    chooseSwatch,
  };
}

export type PickerModel = ReturnType<typeof usePickerModel>;

/** Restores the starting color when the surrounding form is reset. */
export function useFormReset(
  root: { current: HTMLElement | null },
  reset: () => void,
) {
  const latest = useRef(reset);
  latest.current = reset;
  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) {
      return;
    }
    const onReset = () => latest.current();
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, []);
}
