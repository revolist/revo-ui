import { h, type ComponentChildren } from 'preact';
import { Disclosure } from '@revolist/ui/preact';
import { SvgIcon } from '@revolist/ui/icons/icon';
import chevronRight from '@fortawesome/fontawesome-free/svgs/solid/chevron-right.svg?raw';
import { CopyCodeButton, Highlight } from './example-source';

export function ApiChevron() {
  return <SvgIcon svg={chevronRight} className="component-api-chevron" />;
}

export function ApiDisclosure({
  label,
  count,
  onToggle,
  children,
}: {
  label: string;
  count?: number;
  onToggle?: (open: boolean) => void;
  children: ComponentChildren;
}) {
  return (
    <Disclosure
      className="component-api-disclosure"
      onToggle={(event) => onToggle?.(event.currentTarget.open)}
      summary={
        <>
          <ApiChevron />
          <span>{label}</span>
          {count !== undefined && (
            <span class="component-api-disclosure-count">{count}</span>
          )}
        </>
      }
    >
      {children}
    </Disclosure>
  );
}

export function ApiCodeExample({
  title,
  label,
  code,
}: {
  title: string;
  label: string;
  code: string;
}) {
  return (
    <ApiDisclosure label={label}>
      <div class="example-code is-expanded">
        <div class="example-code-toolbar">
          <span>{title}</span>
          <CopyCodeButton code={code} />
        </div>
        <div class="example-code-body">
          <pre tabIndex={0} aria-label={`${title} usage`}>
            <Highlight code={code} />
          </pre>
        </div>
      </div>
    </ApiDisclosure>
  );
}
