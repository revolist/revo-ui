import {
  createElement,
  forwardRef,
  type ComponentPropsWithoutRef,
} from 'react';
import { controlAttributes, type ControlTag } from './control-attributes';

// Wrap native controls without changing React refs or events.
function control<K extends ControlTag>(tag: K) {
  const Component = forwardRef<
    HTMLElementTagNameMap[K],
    ComponentPropsWithoutRef<K>
  >((props, ref) => {
    const { class: className, ...attributes } = controlAttributes(tag, props);
    return createElement(tag, { ...attributes, className, ref });
  });
  Component.displayName = `Ui${tag[0].toUpperCase()}${tag.slice(1)}`;
  return Component;
}

export const ButtonControl = control('button');
export const Input = control('input');
export const TextArea = control('textarea');
export const Summary = control('summary');
