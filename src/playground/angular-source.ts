import { Fragment, isValidElement, type VNode } from 'preact';
import {
  uiComponents,
  componentModels,
  type UiComponentName,
} from '@revolist/ui/framework';
import { sampleCallback } from './sample-callback';

const tags = new Map<unknown, string>(
  Object.entries(uiComponents).map(([name, component]) => [component, name]),
);
const identifier = /^[A-Za-z_$][\w$]*$/;

function html(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;')
    .replaceAll('@', '&#64;');
}

function selector(name: string) {
  return `rv-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
}

function serialize(value: unknown, hint = 'callback'): string {
  if (typeof value === 'function') {
    return sampleCallback(hint, 'ts') ?? '(..._args: any[]): any => undefined';
  }
  if (isValidElement(value)) {
    return 'null';
  }
  if (value instanceof Date) {
    return `new Date(${JSON.stringify(value.toISOString())})`;
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => serialize(item, hint)).join(', ')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([key, item]) => {
      const label = identifier.test(key) ? key : JSON.stringify(key);
      return `${label}: ${serialize(item, key)}`;
    });
    return `{ ${entries.join(', ')} }`;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return String(value);
  }
  return JSON.stringify(value) ?? 'undefined';
}

function skipProperty(name: string, key: string, value: unknown) {
  return (
    key === 'children' ||
    key === 'key' ||
    value === undefined ||
    (name === 'Checkbox' && key === 'disabled')
  );
}

function isSlot(value: unknown) {
  return (
    isValidElement(value) ||
    (Array.isArray(value) && value.some(isValidElement))
  );
}

function componentName(node: VNode, rootName?: string) {
  const name =
    typeof node.type === 'string'
      ? node.type
      : (tags.get(node.type) ?? rootName);
  if (!name || name === 'Select' || name === 'Toaster') {
    throw new Error(
      `Angular source is unavailable for ${name ?? 'this component'}.`,
    );
  }
  return name;
}

function controlledModel(name: string, props: Record<string, unknown>) {
  const model = componentModels[name as UiComponentName];
  if (
    !model ||
    typeof props[model.callback] !== 'function' ||
    !(model.prop in props)
  ) {
    return undefined;
  }
  return model;
}

class AngularWriter {
  readonly imports = new Set<string>();
  readonly fields: string[] = [];
  private readonly names = new Set<string>();

  private unique(hint: string) {
    const base = hint.replace(/[^A-Za-z0-9_$]/g, '') || 'value';
    let name = /^[A-Za-z_$]/.test(base) ? base : `value${base}`;
    let suffix = 2;
    while (this.names.has(name)) {
      name = `${base}${suffix++}`;
    }
    this.names.add(name);
    return name;
  }

  private field(hint: string, value: unknown) {
    const name = this.unique(hint);
    this.fields.push(`  ${name}: any = ${serialize(value)};`);
    return name;
  }

  private children(value: unknown): string {
    if (Array.isArray(value)) {
      return value.map((child) => this.children(child)).join('');
    }
    if (isValidElement(value)) {
      return this.markup(value);
    }
    if (value == null || typeof value === 'boolean') {
      return '';
    }
    return html(String(value));
  }

  private callback(key: string, attrs: string[]) {
    if (key === 'onClick') {
      attrs.push('(click)="onClick()"');
      this.placeholder('onClick', 'onClick(): void');
      return;
    }
    if (key.startsWith('on')) {
      const event = '(uiEvent)="onUiEvent($event)"';
      if (!attrs.includes(event)) {
        attrs.push(event);
      }
      this.placeholder('onUiEvent', 'onUiEvent(_event: unknown): void');
      return;
    }
    const handler = this.unique(key);
    const expression =
      sampleCallback(key, 'ts') ?? '(..._args: any[]): any => undefined';
    this.fields.push(`  ${handler} = ${expression};`);
    attrs.push(`[${key}]="${handler}"`);
  }

  private placeholder(name: string, signature: string) {
    if (this.names.has(name)) {
      return;
    }
    this.names.add(name);
    this.fields.push(
      `  ${signature} {\n    // Add application behavior here.\n  }`,
    );
  }

  private attribute(key: string, value: unknown, state?: string) {
    const label = key === 'className' ? 'class' : key;
    if (state) {
      return `[${label}]="${state}"`;
    }
    if (typeof value === 'string') {
      return `${label}="${html(value)}"`;
    }
    if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      return `[${label}]="${String(value)}"`;
    }
    return `[${label}]="${this.field(key, value)}"`;
  }

  private slot(key: string, value: unknown, native: boolean) {
    if (native) {
      throw new Error(
        'Angular source is unavailable for this native property.',
      );
    }
    this.imports.add('UiSlotDirective');
    return `<ng-template rvUiSlot="${html(key)}">${this.children(value)}</ng-template>`;
  }

  private attributes(
    name: string,
    native: boolean,
    props: Record<string, unknown>,
  ) {
    const model = controlledModel(name, props);
    const controlled = !!model;
    const state = controlled
      ? this.field(model.prop, props[model.prop])
      : undefined;
    const attrs: string[] = [];
    const slots: string[] = [];
    if (name === 'CalendarPicker' && props.mode === undefined) {
      attrs.push('mode="single"');
    }
    for (const [key, value] of Object.entries(props)) {
      if (skipProperty(name, key, value)) {
        continue;
      }
      if (isSlot(value)) {
        slots.push(this.slot(key, value, native));
        continue;
      }
      if (controlled && key === model.callback) {
        attrs.push(`(valueChange)="${state} = $event"`);
        continue;
      }
      if (typeof value === 'function') {
        this.callback(key, attrs);
        continue;
      }
      attrs.push(
        this.attribute(
          key,
          value,
          controlled && key === model.prop ? state : undefined,
        ),
      );
    }
    return { attrs, slots };
  }

  markup(node: VNode, rootName?: string): string {
    if (node.type === Fragment) {
      return this.children(node.props.children);
    }
    const native = typeof node.type === 'string';
    const name = componentName(node, rootName);
    if (!native) {
      this.imports.add(name);
    }
    const tag = native ? name : selector(name);
    const props = node.props as Record<string, unknown>;
    const { attrs, slots } = this.attributes(name, native, props);
    const attributes = attrs.length ? ` ${attrs.join(' ')}` : '';
    const markup = `<${tag}${attributes}>${this.children(props.children)}${slots.join('')}</${tag}>`;
    return name === 'Checkbox' && props.disabled
      ? `<fieldset disabled>${markup}</fieldset>`
      : markup;
  }
}

function formatTemplate(template: string) {
  const parts = template.replaceAll('><', '>\n<').split('\n');
  let depth = 1;
  return parts
    .map((part) => {
      if (part.startsWith('</')) {
        depth = Math.max(1, depth - 1);
      }
      const line = `${'  '.repeat(depth)}${part}`;
      if (/^<[^/!][^>]*>$/.test(part) && !part.includes('</')) {
        depth++;
      }
      return line;
    })
    .join('\n');
}

/** Generate a standalone Angular component using the public named adapters. */
export function angularSource(node: VNode, name: string): string {
  const writer = new AngularWriter();
  const template = formatTemplate(writer.markup(node, name));
  const imports = [...writer.imports];
  return [
    "import { Component } from '@angular/core';",
    `import { ${imports.join(', ')} } from '@revolist/ui/angular';`,
    "import '@revolist/ui/styles.css';",
    '',
    '@Component({',
    "  selector: 'app-example',",
    '  standalone: true,',
    `  imports: [${imports.join(', ')}],`,
    `  template: \`\n${template.replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('${', '\\${')}\n  \`,`,
    '})',
    'export class ExampleComponent {',
    ...writer.fields,
    '}',
  ].join('\n');
}
