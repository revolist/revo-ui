import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Button } from '@revolist/ui/preact';

export function useCatalogMobileNavigation() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  useEffect(() => {
    if (!open) {
      return;
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        close();
      }
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [open]);

  const button = (
    <Button
      ref={trigger}
      className="catalog-mobile-nav rv-btn-icon"
      variant="ghost"
      aria-label="Browse components"
      aria-expanded={open}
      aria-controls="component-navigation"
      onClick={() => setOpen(!open)}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </Button>
  );
  return { open, setOpen, close, button };
}
