import type { ComponentChildren, VNode } from 'preact';

export type Settings = Record<string, any>;
export type Property = {
  key: string;
  label: string;
  initial: string | number | boolean;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
};

export type Demo = {
  title: string;
  detail: string;
  fields: Property[];
  render: (settings: Settings, set: (patch: Settings) => void) => VNode;
  trigger?: (p: Settings, set: (patch: Settings) => void) => ComponentChildren;
  workspace?: (settings: Settings) => ComponentChildren;
  source?: (settings: Settings) => string;
  name?: string;
};

export const text = (key: string, label: string, initial = '') => ({
  key,
  label,
  initial,
});
export const toggle = (key: string, label: string, initial = false) => ({
  key,
  label,
  initial,
});
export const number = (
  key: string,
  label: string,
  initial: number,
  ...[min = 0, max = 100, step = 1]: [min?: number, max?: number, step?: number]
) => ({ key, label, initial, min, max, step });
export const choice = (
  key: string,
  label: string,
  options: string[],
  initial = options[0],
) => ({ key, label, initial, options });
