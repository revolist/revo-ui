/** @jsxImportSource preact */
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { channelDisplay, channelValueText } from './channel-text';
import { formatColor, parseColor } from './color-format';
import {
  COLOR_CHANNEL_RANGES,
  keySteps,
  setColorChannel,
  stepColorChannel,
  type ColorChannel,
  type ColorFormat,
  type ColorHsba,
} from './color-space';
import {
  isWholeColorField,
  type ColorInputChannel,
  type PickerField,
} from './types';

export interface ChannelInputProps extends PickerField {
  readonly channel: ColorInputChannel;
  /** Decides whether `saturation` is the HSL or the HSB channel. */
  readonly format: ColorFormat;
  readonly id?: string;
  /** Overrides the channel name, e.g. to include the picker's own label. */
  readonly ariaLabel?: string;
}

function displayText(
  color: ColorHsba,
  channel: ColorInputChannel,
  format: ColorFormat,
) {
  if (isWholeColorField(channel)) {
    return formatColor(color, channel);
  }
  return channelDisplay(color, channel, format);
}

/** Applies typed text to `color`, or returns `undefined` when unreadable. */
function readChannelText(
  color: ColorHsba,
  channel: ColorInputChannel,
  format: ColorFormat,
  text: string,
): ColorHsba | undefined {
  if (isWholeColorField(channel)) {
    return readColorText(color, channel, text);
  }
  return readNumberText(color, channel, format, text);
}

/** Grays keep the current hue; opaque hex keeps the current alpha. */
function readColorText(color: ColorHsba, field: 'hex' | 'css', text: string) {
  const parsed = parseColor(text);
  if (!parsed) {
    return undefined;
  }
  const gray = parsed.saturation === 0 || parsed.brightness === 0;
  const keepsAlpha = field === 'hex' && isOpaqueHex(text);
  return {
    ...parsed,
    hue: gray ? color.hue : parsed.hue,
    alpha: keepsAlpha ? color.alpha : parsed.alpha,
  };
}

/** 3- and 6-digit hex has no alpha digits; 4- and 8-digit hex sets alpha. */
function isOpaqueHex(text: string) {
  const digits = text.trim().replace(/^#/, '').length;
  return digits === 3 || digits === 6;
}

/** Accepts a decimal comma and the units the fields display. */
function readNumberText(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat,
  text: string,
) {
  const normalized = text.trim().replace(',', '.').replace(/[%°]$/, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return undefined;
  }
  return setColorChannel(color, channel, Number(normalized), format);
}

const KEY_DIRECTIONS: Readonly<Record<string, number>> = {
  ArrowUp: 1,
  ArrowDown: -1,
};

/**
 * Typed text stays a draft until Enter or blur commits it. Unreadable text
 * stays visible and is reported, so the user can correct it (WCAG 3.3.1).
 */
function useChannelDraft(props: ChannelInputProps) {
  const { color, channel, format } = props;
  const [draft, setDraft] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const key = `${channel}:${format}`;
  // An unmounted field (closed popover, switched format) holds no error.
  useEffect(() => () => props.onInputError(key, false), [key]);

  const update = (text: string | null, isFailed: boolean) => {
    setDraft(text);
    setFailed(isFailed);
    props.onInputError(key, isFailed);
  };
  const discard = () => update(null, false);

  const commit = () => {
    if (draft === null || props.readOnly) {
      return;
    }
    const next = readChannelText(color, channel, format, draft);
    if (!next) {
      update(draft, true);
      return;
    }
    discard();
    props.onChange(next, 'end');
  };

  const step = (event: KeyboardEvent, direction: number) => {
    if (isWholeColorField(channel) || props.readOnly) {
      return;
    }
    event.preventDefault();
    discard();
    const steps = direction * keySteps(channel, event.shiftKey);
    props.onChange(stepColorChannel(color, channel, steps, format), 'end');
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      commit();
    } else if (event.key === 'Escape' && draft !== null) {
      // Escape first discards the edit; a second press closes the popover.
      event.preventDefault();
      event.stopPropagation();
      discard();
    } else if (KEY_DIRECTIONS[event.key]) {
      step(event, KEY_DIRECTIONS[event.key]);
    }
  };

  const edit = (text: string) => update(text, false);
  return { draft, failed, edit, commit, onKeyDown };
}

/** Spin-button semantics for numeric channels; hex and CSS stay text boxes. */
function spinButton(
  color: ColorHsba,
  channel: ColorInputChannel,
  format: ColorFormat,
) {
  if (isWholeColorField(channel)) {
    return { inputMode: 'text' as const };
  }
  const range = COLOR_CHANNEL_RANGES[channel];
  return {
    role: 'spinbutton' as const,
    inputMode: 'decimal' as const,
    'aria-valuemin': range.min,
    'aria-valuemax': range.max,
    'aria-valuenow': Number(channelDisplay(color, channel, format)),
    'aria-valuetext': channelValueText(color, channel, format),
  };
}

export function ChannelInput(props: ChannelInputProps) {
  const { color, channel, format, labels } = props;
  const draft = useChannelDraft(props);
  const invalid = draft.failed || props.invalid || undefined;
  return (
    <input
      id={props.id}
      type="text"
      class="rv-control rv-color-input"
      data-part="input"
      data-channel={channel}
      data-invalid={invalid}
      data-dirty={draft.draft !== null || undefined}
      spellcheck={false}
      autoComplete="off"
      {...spinButton(color, channel, format)}
      aria-label={props.ariaLabel ?? labels[channel]}
      aria-invalid={invalid}
      aria-required={props.required || undefined}
      aria-describedby={props.describedBy}
      disabled={props.disabled}
      readOnly={props.readOnly}
      value={draft.draft ?? displayText(color, channel, format)}
      onInput={(event) => draft.edit(event.currentTarget.value)}
      onBlur={draft.commit}
      onKeyDown={draft.onKeyDown}
    />
  );
}
