import {
  h,
  type ButtonHTMLAttributes,
  type FunctionalComponent,
  type HTMLAttributes,
  type VNodeProps,
} from 'vue';
import { badgeClassName, type BadgeOptions } from './badge';
import { controlAttributes } from './control-attributes';

/** Vue owns rendering and slots; shared UI owns badge presentation. */
export const VueBadge: FunctionalComponent<
  BadgeOptions & HTMLAttributes & VNodeProps
> = (props, { slots }) =>
  h('span', { class: badgeClassName(props) }, slots.default?.());

VueBadge.props = ['variant', 'shape'];

export interface VueBadgeButtonProps extends ButtonHTMLAttributes, VNodeProps {
  /** Count or a count already formatted by the host. */
  count: number | string;
  badgeVariant?: BadgeOptions['variant'];
}

/** Rounded native button with a label slot and an inline count. */
export const VueBadgeButton: FunctionalComponent<VueBadgeButtonProps> = (
  { count, badgeVariant = 'neutral' },
  { attrs, slots },
) => {
  const button = controlAttributes('button', {
    ...attrs,
    rounded: true,
    className: 'rv-btn-with-badge',
  });
  return h('button', button, [
    h('span', { class: 'rv-btn-with-badge__label' }, slots.default?.()),
    h(VueBadge, { variant: badgeVariant }, () => String(count)),
  ]);
};

VueBadgeButton.props = ['count', 'badgeVariant'];
VueBadgeButton.inheritAttrs = false;
