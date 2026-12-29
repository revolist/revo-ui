import { h } from 'preact';
import { Button } from '@revolist/ui/preact';
import {
  controlPages,
  hasFamilyOverview,
  type ControlPage,
} from './component-catalog-pages';
import { componentHref, familyHref } from './routing';
import './control-page-links.css';

const buttonGuidance: Partial<
  Record<
    string,
    { description: string; target: string; label: string; use: string }
  >
> = {
  'option-button': {
    description:
      'Use Option Button to pick a value in a row with a label or supporting detail.',
    target: 'toggle-button',
    label: 'Toggle Button',
    use: 'to turn a toolbar action on or off, such as Bold.',
  },
  'toggle-button': {
    description:
      'Use Toggle Button for an action with a pressed state, such as Bold.',
    target: 'option-button',
    label: 'Option Button',
    use: 'to pick a value in a row with a label or supporting detail.',
  },
};

export function RelatedControls({ page }: { page: ControlPage }) {
  const guidance = buttonGuidance[page.id];
  const links = controlPages.filter(
    (item) => item.family === page.family && item.id !== page.id,
  );
  const overview = familyHref(page.family);
  const showOverview = hasFamilyOverview(
    page.family,
    overview.split('/').at(-2) ?? '',
  );
  if (links.length === 0 && !showOverview) {
    return null;
  }

  return (
    <nav class="component-related" aria-label="Related components">
      <h2>Related components</h2>
      {guidance && (
        <p class="component-related-guidance">
          {guidance.description} Use{' '}
          <a href={componentHref(guidance.target)}>{guidance.label}</a>{' '}
          {guidance.use}
        </p>
      )}
      <div>
        {showOverview && (
          <Button href={overview} size="compact">
            {page.family}
          </Button>
        )}
        {links.map(({ id, title }) => (
          <Button key={id} href={componentHref(id)} size="compact">
            {title}
          </Button>
        ))}
      </div>
    </nav>
  );
}
