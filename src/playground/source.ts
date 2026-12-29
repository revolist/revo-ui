import { Fragment, isValidElement, type VNode } from 'preact';
import { uiComponents } from '@revolist/ui/framework';

// Resolve nested tags through the public registry even in minified builds.
const tags = new Map<unknown, string>(
  Object.entries(uiComponents).map(([name, component]) => [component, name]),
);
const identifier = /^[A-Za-z_$][\w$]*$/;
const jsxTextSpecial = /[<>{}&\n\r\t]|^\s|\s$|\s{2}/;
const jsxAttributeSpecial = /["&<>\n\r\t]/;

function componentTag(node: VNode) {
  if (node.type === Fragment) {
    return '';
  }
  if (typeof node.type === 'string') {
    return node.type;
  }
  return tags.get(node.type);
}

function callbackName(value: Function, hint: string) {
  if (identifier.test(hint)) {
    return hint;
  }
  if (identifier.test(value.name)) {
    return value.name;
  }
  return 'handler';
}

function literal(value: unknown) {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return String(value);
  }
  return JSON.stringify(value) ?? 'undefined';
}

class SourceWriter {
  readonly imports = new Set<string>();

  constructor(private readonly framework: 'react' | 'preact') {}

  private expression(value: unknown, hint: string, indent: string): string {
    if (typeof value === 'function') {
      return callbackName(value, hint);
    }
    if (isValidElement(value)) {
      const tag = componentTag(value);
      return tag === undefined ? hint : this.markup(value, tag, indent);
    }
    if (Array.isArray(value)) {
      const items = value.map((item) => this.expression(item, hint, indent));
      return `[${items.join(', ')}]`;
    }
    if (value instanceof Date) {
      return `new Date(${literal(value.toISOString())})`;
    }
    if (value && typeof value === 'object') {
      const properties = Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => {
          const label = identifier.test(key) ? key : literal(key);
          return `${label}: ${this.expression(item, key, indent)}`;
        });
      return `{ ${properties.join(', ')} }`;
    }
    return literal(value);
  }

  private attribute(key: string, value: unknown, indent: string) {
    if (value === undefined || (value === false && key === 'disabled')) {
      return '';
    }
    const label =
      key === 'class' && this.framework === 'react' ? 'className' : key;
    if (value === true && !/^(?:aria|data)-/.test(key)) {
      return label;
    }
    if (typeof value === 'string' && !jsxAttributeSpecial.test(value)) {
      return `${label}="${value}"`;
    }
    return `${label}={${this.expression(value, key, indent)}}`;
  }

  private childMarkup(child: unknown, indent: string): string {
    if (Array.isArray(child)) {
      return child.map((item) => this.childMarkup(item, indent)).join('');
    }
    if (isValidElement(child)) {
      const tag = componentTag(child);
      return tag === undefined ? '{children}' : this.markup(child, tag, indent);
    }
    if (child == null || typeof child === 'boolean') {
      return '';
    }
    const value = String(child);
    return jsxTextSpecial.test(value) ? `{${literal(value)}}` : value;
  }

  markup(element: VNode, tag: string, indent = ''): string {
    if (/^[A-Z]/.test(tag)) {
      this.imports.add(tag);
    }
    const { children, disabled, ...props } = element.props as Record<
      string,
      unknown
    >;
    const inner = `${indent}  `;
    const attrs = Object.entries({ disabled, ...props })
      .map(([key, value]) => this.attribute(key, value, inner))
      .filter(Boolean);
    const multiline =
      attrs.join(' ').length > 60 || attrs.some((attr) => attr.includes('\n'));
    const separator = multiline ? `\n${inner}` : ' ';
    const start = [`<${tag}`, ...attrs].join(separator);
    const close = multiline ? `\n${indent}` : '';
    if (children == null && tag) {
      return `${start}${close || ' '}/>`;
    }
    const body = this.childMarkup(children, inner);
    return `${start}${close}>${body}</${tag}>`;
  }
}

export function sampleSource(
  node: VNode,
  name: string,
  framework: 'react' | 'preact',
) {
  const writer = new SourceWriter(framework);

  const body = writer.markup(node, name);
  const shared = [...writer.imports].filter((tag) => tag !== 'Select');
  const statements: string[] = [];
  if (shared.length) {
    statements.push(
      `import { ${shared.join(', ')} } from '@revolist/ui/${framework}';`,
    );
  }
  if (writer.imports.has('Select')) {
    statements.push("import { Select } from '@revolist/ui/select';");
  }
  return [...statements, '', body].join('\n');
}
