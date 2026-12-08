/** @jsxImportSource preact */
import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import eyeDropperIcon from '@fortawesome/fontawesome-free/svgs/solid/eye-dropper.svg?raw';
import { useControlTooltip } from '../../core/tooltip';
import { parseColor } from './color-format';
import type { ColorHsba } from './color-space';
import type { ColorChange } from './types';

interface EyeDropperResult {
  readonly sRGBHex: string;
}

interface EyeDropperApi {
  open(options?: { signal?: AbortSignal }): Promise<EyeDropperResult>;
}

type EyeDropperConstructor = new () => EyeDropperApi;

function eyeDropperClass() {
  return typeof window === 'undefined'
    ? undefined
    : (window as { EyeDropper?: EyeDropperConstructor }).EyeDropper;
}

/**
 * Support is checked after mount so server and client markup match. Browsers
 * without the EyeDropper API (Firefox, Safari) get no dead button.
 */
export function useEyeDropperSupport() {
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(Boolean(eyeDropperClass())), []);
  return supported;
}

/** Resolves to the picked color, or `undefined` after Escape or an abort. */
async function pickScreenColor(signal: AbortSignal) {
  const EyeDropper = eyeDropperClass();
  if (!EyeDropper) {
    return undefined;
  }
  try {
    const { sRGBHex } = await new EyeDropper().open({ signal });
    return parseColor(sRGBHex);
  } catch {
    return undefined;
  }
}

/** Starting a pick cancels the previous one; unmounting cancels any pick. */
function usePickRequest() {
  const pending = useRef<AbortController>();
  useEffect(() => () => pending.current?.abort(), []);
  return () => {
    pending.current?.abort();
    pending.current = new AbortController();
    return pending.current.signal;
  };
}

export interface EyeDropperButtonProps {
  readonly color: ColorHsba;
  readonly label: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly onChange: ColorChange;
}

export function EyeDropperButton(props: EyeDropperButtonProps) {
  const tooltip = useControlTooltip(props.label, true);
  const startPick = usePickRequest();

  const pick = async () => {
    const picked = await pickScreenColor(startPick());
    // The screen has no alpha; keep the opacity the user already chose.
    if (picked) {
      props.onChange({ ...picked, alpha: props.color.alpha }, 'end');
    }
  };

  return (
    <button
      type="button"
      class="rv-color-eye-dropper"
      data-part="eye-dropper"
      aria-label={props.label}
      disabled={props.disabled || props.readOnly}
      {...tooltip.triggerProps}
      onClick={pick}
    >
      <span
        class="rv-color-eye-dropper__icon"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: eyeDropperIcon }}
      />
      {tooltip.tooltip}
    </button>
  );
}
