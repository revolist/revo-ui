import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { featuredPreviews } from './directory-featured';
import { familyPreviews } from './directory-families';
import { demos } from './playground/registry';
import { Sample } from './theme-samples';
import type { DirectoryEntry } from './component-directory';

const previews: Record<string, ComponentType> = {
  ...featuredPreviews,
  ...familyPreviews,
};
const values: Record<string, Record<string, unknown>> = {
  search: { value: 'Atlas' },
  textarea: { value: 'Review the new dashboard before Friday.' },
  'toggle-button': { pressed: true },
  'button-group': { side: 'Center' },

  'mini-calendar': { days: 5 },
  'icon-button': { label: 'Add member' },
  'history-review': { showVersions: false, compare: false },
  'backup-history': { readOnly: true },
  'slider-field': { layout: 'stacked' },
  'comparison-preview': { original: '1280', formatted: '$1,280' },
  'distribution-chart': { type: 'line', june: 40 },
  'multi-select': { selected: ['Atlas', 'Horizon'] },
  'ai-chat': { reply: '16 orders in Europe.' },
};
const captions: Record<string, string> = {
  'icon-button': 'Add member',
  'number-stepper': 'Seats',
  'number-input': 'Quantity',
  'single-value-slider': 'Alert at 60%',
  'progress-bar': 'Uploading · 65%',
  'circular-progress': 'Import progress',
  spinner: 'Preparing export…',
  avatar: 'Alex Kim',
  'date-input': 'Due date',
  'date-time-field': 'Publish at',
  'loading-overlay': 'Refreshing report…',
  rating: 'Rate your experience',
  'calendar-navigator': 'Reporting period',
  dropdown: 'Project',
  select: 'Default project',
  'lookup-field': 'Link a project',
  'resource-picker': 'Collaborators',
  'record-navigation': 'Warehouse records',
  'color-palette': 'Choose a color',
};
function Example({ entry }: { entry: DirectoryEntry }) {
  const Preview = previews[entry.id];
  if (Preview) {
    return <Preview />;
  }
  const demo = demos[entry.id === 'search' ? 'search-input' : entry.id];
  if (!demo) {
    return <Sample name={entry.name ?? entry.title.replaceAll(' ', '')} />;
  }
  const settings = Object.fromEntries(
    demo.fields.map((field) => [field.key, field.initial]),
  );
  const sample = demo.render({ ...settings, ...values[entry.id] }, () => {});
  if (entry.id === 'resize-handle') {
    return (
      <div class="directory-resize">
        <span>Left</span>
        {sample}
        <span>Right</span>
      </div>
    );
  }
  const caption = captions[entry.id];
  return caption ? (
    <div class="directory-caption">
      <span>{caption}</span>
      {sample}
    </div>
  ) : (
    sample
  );
}

export function DirectoryPreview({ entry }: { entry: DirectoryEntry }) {
  const frame = useRef<HTMLDivElement>(null);
  const sample = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const box = frame.current!;
    const content = sample.current!;
    const observer = new IntersectionObserver(
      ([item]) => setVisible(item.isIntersecting),
      { rootMargin: '300px' },
    );
    observer.observe(box);
    const resize = new ResizeObserver(() => {
      const scale = Math.min(
        1,
        box.clientWidth / Math.max(1, content.scrollWidth),
        box.clientHeight / Math.max(1, content.scrollHeight),
      );
      content.style.transform = 'scale(' + scale + ')';
    });
    resize.observe(box);
    resize.observe(content);
    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  }, []);
  return (
    <div class="directory-preview" inert aria-hidden="true" ref={frame}>
      <div ref={sample} data-preview={entry.id}>
        {visible && <Example entry={entry} />}
      </div>
    </div>
  );
}
