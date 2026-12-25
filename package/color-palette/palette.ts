import { runtimeColors } from './runtime-palette';

export interface ColorPaletteOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export type ColorPaletteValue = string | null;

export const DEFAULT_COLOR_PALETTE_OPTIONS: readonly ColorPaletteOption[] = [
  { value: runtimeColors.hexe53935, label: 'Red' },
  { value: runtimeColors.hexd81b60, label: 'Pink' },
  { value: runtimeColors.hexc000c0, label: 'Magenta' },
  { value: runtimeColors.hex8e24aa, label: 'Purple' },
  { value: runtimeColors.hex5e35b1, label: 'Deep purple' },
  { value: runtimeColors.hex4527a0, label: 'Violet' },
  { value: runtimeColors.hex3949ab, label: 'Indigo' },
  { value: runtimeColors.blue600, label: 'Blue' },
  { value: runtimeColors.hex03a9f4, label: 'Light blue' },
  { value: runtimeColors.hex26c6da, label: 'Cyan' },
  { value: runtimeColors.hex00897b, label: 'Teal' },
  { value: runtimeColors.hex43a047, label: 'Green' },
  { value: runtimeColors.hex8bc34a, label: 'Light green' },
  { value: runtimeColors.hexc0ca33, label: 'Lime' },
  { value: runtimeColors.hexfdd835, label: 'Yellow' },
  { value: runtimeColors.hexffb300, label: 'Amber' },
  { value: runtimeColors.hexfb8c00, label: 'Orange' },
  { value: runtimeColors.hexf4511e, label: 'Vermilion' },
  { value: runtimeColors.hex6d4c41, label: 'Brown' },
  { value: runtimeColors.hexe0e0e0, label: 'Light gray' },
  { value: runtimeColors.hexbdbdbd, label: 'Silver' },
  { value: runtimeColors.hex757575, label: 'Gray' },
  { value: runtimeColors.black, label: 'Black' },
] as const;
