/** @jsxImportSource preact */
import { h } from 'preact';
import { ChannelInput } from './channel-input';
import {
  INPUT_ROW_CHANNELS,
  rowFormat,
  type ColorInputChannel,
  type ColorInputRow,
  type ColorPickerLabels,
  type PickerField,
} from './types';

export interface InputRowProps extends PickerField {
  readonly row: ColorInputRow;
  readonly id?: string;
  /** Shows the row name, such as "RGB", before its fields. */
  readonly showLabel?: boolean;
  /** Prefixes each field name, as in "Brand color, Hex". */
  readonly labelPrefix?: string;
}

export function inputRowName(row: ColorInputRow, labels: ColorPickerLabels) {
  if (row === 'hex' || row === 'hexa') {
    return labels.hex;
  }
  if (row === 'css') {
    return labels.css;
  }
  if (row.startsWith('rgb')) {
    return labels.formats.rgba;
  }
  return row.startsWith('hsl') ? labels.formats.hsla : labels.formats.hsba;
}

/** A labelled group of channel fields that edit one color together. */
export function InputRow({
  row,
  showLabel,
  labelPrefix,
  id,
  ...field
}: InputRowProps) {
  const name = inputRowName(row, field.labels);
  const format = rowFormat(row);
  const fieldName = (channel: ColorInputChannel) =>
    labelPrefix ? `${labelPrefix}, ${field.labels[channel]}` : undefined;
  return (
    <div
      class="rv-color-input-row"
      data-part="input-row"
      data-row={row}
      role="group"
      aria-label={name}
    >
      {showLabel ? (
        <span class="rv-color-input-row__label" aria-hidden="true">
          {name}
        </span>
      ) : null}
      {INPUT_ROW_CHANNELS[row].map((channel) => (
        <ChannelInput
          {...field}
          key={channel}
          id={id ? `${id}-${row}-${channel}` : undefined}
          ariaLabel={fieldName(channel)}
          channel={channel}
          format={format}
        />
      ))}
    </div>
  );
}
