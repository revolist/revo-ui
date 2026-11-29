import { renderSwitch } from './native';
import { ButtonControl } from '../native-control';
import { h } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { selectionSettle } from '../core/settle-motion';
import {
  motionAllowed,
  presetAnimation,
  type MotionPreset,
} from '../presets/motion';

export type SwitchRenderable = any;

export type SwitchPreset = {
  motion?: MotionPreset;
  props?: { labelPosition?: 'before' | 'after' };
  className?: string;
  tokens?: {
    trackWidth?: string;
    trackHeight?: string;
    trackPadding?: string;
    thumbSize?: string;
    trackOff?: string;
    trackOn?: string;
    thumb?: string;
  };
};

export type SwitchProps = {
  preset?: SwitchPreset;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Called only when the selection animation finishes, not when motion is skipped or cancelled. */
  onSelectionAnimationEnd?: (checked: boolean) => void;
  label: SwitchRenderable;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  labelPosition?: 'before' | 'after';
  title?: string;
  testId?: string;
};

/** Shared compact binary control for Pro UI. */
export function Switch({
  preset,
  checked,
  onChange,
  onSelectionAnimationEnd,
  label,
  ariaLabel,
  className = '',
  disabled = false,
  labelPosition,
  title,
  testId,
}: SwitchProps): any {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const previousChecked = useRef(checked);
  const animationEnd = useRef(onSelectionAnimationEnd);
  animationEnd.current = onSelectionAnimationEnd;
  useLayoutEffect(() => {
    const changed = previousChecked.current !== checked;
    previousChecked.current = checked;
    const thumb = thumbRef.current;
    const win = thumb?.ownerDocument.defaultView;
    if (
      !changed ||
      disabled ||
      !thumb ||
      !win ||
      typeof thumb.animate !== 'function' ||
      !motionAllowed(thumb)
    )
      return;
    const configured = presetAnimation(preset?.motion, 'settle', {
      keyframes: [
        { transform: 'scaleX(1)' },
        {
          transform: `scaleX(${selectionSettle.scale})`,
          offset: selectionSettle.offset,
        },
        { transform: 'scaleX(1)' },
      ],
      options: {
        duration: selectionSettle.duration,
        easing: selectionSettle.easing,
      },
    });
    if (
      !configured ||
      configured.options.duration === 0 ||
      configured.options.iterations === 0
    )
      return;
    const animation = thumb.animate(configured.keyframes, configured.options);
    let cancelled = false;
    void animation.finished.catch(() => {});
    animation.onfinish = () => {
      const related = [thumb, thumb.parentElement].flatMap((element) =>
        element && typeof element.getAnimations === 'function'
          ? element
              .getAnimations()
              .filter(
                (item) =>
                  item !== animation &&
                  item.playState === 'running' &&
                  'transitionProperty' in item,
              )
          : [],
      );
      const notify = () => {
        if (!cancelled && thumb.isConnected) animationEnd.current?.(checked);
      };
      if (related.length)
        void Promise.all(related.map((item) => item.finished)).then(
          notify,
          () => {},
        );
      else notify();
    };
    return () => {
      cancelled = true;
      animation.cancel();
    };
  }, [checked, disabled, preset?.motion]);
  const tokens = preset?.tokens;
  const presetStyle = tokens && {
    '--rv-ui-switch-preset-track-width': tokens.trackWidth,
    '--rv-ui-switch-preset-track-height': tokens.trackHeight,
    '--rv-ui-switch-preset-track-padding': tokens.trackPadding,
    '--rv-ui-switch-preset-thumb-size': tokens.thumbSize,
    '--rv-ui-switch-preset-track-off': tokens.trackOff,
    '--rv-ui-switch-preset-track-on': tokens.trackOn,
    '--rv-ui-switch-preset-thumb': tokens.thumb,
  };
  return renderSwitch(
    h,
    {
      checked,
      label,
      ariaLabel,
      className: [preset?.className, className].filter(Boolean).join(' '),
      style: presetStyle,
      disabled,
      title,
      testId,
      thumbRef,
      labelPosition: labelPosition ?? preset?.props?.labelPosition ?? 'before',
      onClick: () => onChange(!checked),
    },
    ButtonControl,
  );
}
