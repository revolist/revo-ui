import { useEffect, useRef, useState } from 'preact/hooks';
import { normalizeHexColor } from './color-model';
import type { ColorPickerPreset } from './color-picker';
import { COLOR_PICKER_DEFAULT_COLOR } from './color-picker.constants';
import { createColorPickerId } from './color-picker.id';

/** Palette options a preset can also set. */
export interface PaletteOptionProps {
  readonly preset?: ColorPickerPreset;
  readonly optional?: boolean;
  readonly allowHexInput?: boolean;
  readonly disabled?: boolean;
}

/** Explicit props win over the preset; by default the palette is optional and editable. */
export function resolveOptions(props: PaletteOptionProps) {
  const preset = props.preset?.props;
  return {
    optional: props.optional ?? preset?.optional ?? true,
    allowHexInput: props.allowHexInput ?? preset?.allowHexInput ?? true,
    disabled: props.disabled ?? preset?.disabled ?? false,
  };
}

/** Native popover targets share document scope, so every id is unique per picker. */
export function usePaletteIds() {
  const [id] = useState(createColorPickerId);
  return {
    popover: `rv-format-color-popover-${id}`,
    custom: `rv-format-color-custom-${id}`,
    hexError: `rv-format-color-error-${id}`,
    anchor: `--rv-format-color-anchor-${id}`,
  };
}

export type PaletteIds = ReturnType<typeof usePaletteIds>;

/** Tracks the native popover and closes it when the picker becomes disabled. */
export function usePalettePopover(disabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.hidePopover?.();
  const isOpen = () => Boolean(ref.current?.matches(':popover-open'));

  useEffect(() => {
    if (disabled) {
      close();
      setOpen(false);
    }
  }, [disabled]);

  const onToggle = () => setOpen(isOpen());

  // Escape dismisses this nested chooser before its containing dialog.
  const onKeyDownCapture = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  return { ref, open, close, onToggle, onKeyDownCapture };
}

/**
 * Hex text the user is editing. It follows the controlled value, and an
 * unreadable entry stays visible with an error until it is corrected.
 */
export function useHexDraft(
  value: string | undefined,
  disabled: boolean,
  onChange: (value: string) => void,
) {
  const [hex, setHex] = useState(value ?? COLOR_PICKER_DEFAULT_COLOR);
  const [invalid, setInvalid] = useState(false);
  const synced = useRef(value);

  // Only a new controlled value replaces the draft. The mount pass is skipped
  // so a late first effect cannot clear an entry typed before it ran.
  useEffect(() => {
    if (synced.current === value) {
      return;
    }
    synced.current = value;
    setHex(value ?? COLOR_PICKER_DEFAULT_COLOR);
    setInvalid(false);
  }, [value]);

  const edit = (text: string) => {
    setHex(text);
    if (invalid) {
      setInvalid(false);
    }
  };

  const commit = (text: string) => {
    const normalized = normalizeHexColor(text);
    if (!normalized) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setHex(normalized);
    if (!disabled) {
      onChange(normalized);
    }
  };

  return { hex, invalid, edit, commit };
}

export type HexDraft = ReturnType<typeof useHexDraft>;
