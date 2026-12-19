import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Listbox as __themeOriginal_Listbox } from '@revolist/ui/selection-list';
import { Example } from './catalog';
import { withThemePreview } from './theme-preview';

const Listbox = withThemePreview(__themeOriginal_Listbox, 'Listbox');

const assets = Array.from({ length: 5_000 }, (_, index) => {
  const number = String(index + 1).padStart(5, '0');
  return { value: number, label: `Asset ${number}` };
});
const formatCount = new Intl.NumberFormat('en-US');

export function VirtualSelectionListExample() {
  const scroller = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string>();
  const [mounted, setMounted] = useState<number>();

  useEffect(() => {
    const target = scroller.current;
    if (!target) {
      return;
    }
    const measure = () =>
      setMounted(target.querySelectorAll('[role="option"]').length);
    const observer = new MutationObserver(measure);
    observer.observe(target, { childList: true, subtree: true });
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <Example title="Virtualized list" wide>
      <p style={{ margin: 0 }}>
        All 5,000 assets are available, but only the options near the viewport
        are mounted. Scroll the list, or focus it and press <kbd>End</kbd> to
        jump to the last asset.
      </p>
      <p style={{ margin: 0 }}>
        <strong>
          {mounted === undefined ? '…' : formatCount.format(mounted)}
        </strong>{' '}
        of {formatCount.format(assets.length)} options mounted in the DOM
      </p>
      <div
        ref={scroller}
        style={{
          blockSize: '15rem',
          inlineSize: '100%',
          maxInlineSize: '28rem',
          overflow: 'auto',
          border: '1px solid var(--rv-ui-border)',
          borderRadius: 'var(--rv-ui-radius)',
        }}
      >
        <Listbox
          label="Assets"
          options={assets}
          value={selected}
          onSelect={setSelected}
          virtualScroll
        />
      </div>
    </Example>
  );
}
