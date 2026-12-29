import { Fragment, isValidElement, type VNode } from 'preact';
import { sampleCallback } from './sample-callback';
import {
  componentModels,
  uiComponents,
  type UiComponentName,
} from '@revolist/ui/framework';

const tags = new Map<unknown, string>(
  Object.entries(uiComponents).map(([name, component]) => [component, name]),
);
const identifier = /^[A-Za-z_$][\w$]*$/;
function literal(value: unknown) {
  return (JSON.stringify(value) ?? 'undefined').replace(/</g, '\\u003c');
}

function escapeAttribute(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function escapeText(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\{/g, '&#123;');
}

class VueSourceWriter {
  readonly imports = new Set<string>();
  readonly handlers = new Map<string, string>();
  readonly notes = new Set<string>();
  readonly declarations: string[] = [];
  readonly names = new Set<string>();
  usesRef = false;

  private unique(hint: string) {
    const base = identifier.test(hint) ? hint : 'value';
    let name = base;
    let suffix = 2;
    while (this.names.has(name)) {
      name = `${base}${suffix++}`;
    }
    this.names.add(name);
    return name;
  }

  private handler(hint: string) {
    const name = this.unique(hint);
    this.handlers.set(
      name,
      `function ${name}(...args) {\n  console.log('${name}', ...args);\n}`,
    );
    return name;
  }

  private expression(value: unknown, hint: string): string {
    if (typeof value === 'function') {
      return sampleCallback(hint, 'js') ?? this.handler(hint);
    }
    if (isValidElement(value)) {
      this.notes.add('Nested component content requires a Vue named slot.');
      return 'undefined';
    }
    if (Array.isArray(value)) {
      return `[${value.map((item) => this.expression(item, hint)).join(', ')}]`;
    }
    if (value instanceof Date) {
      return `new Date(${literal(value.toISOString())})`;
    }
    if (value && typeof value === 'object') {
      const entries = Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(
          ([key, item]) =>
            `${identifier.test(key) ? key : literal(key)}: ${this.expression(item, key)}`,
        );
      return `{ ${entries.join(', ')} }`;
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      return String(value);
    }
    return literal(value);
  }

  private child(value: unknown): string {
    if (Array.isArray(value)) {
      return value.map((item) => this.child(item)).join('');
    }
    if (isValidElement(value)) {
      const tag =
        typeof value.type === 'string' ? value.type : tags.get(value.type);
      if (value.type === Fragment) {
        return this.child(value.props.children);
      }
      if (tag) {
        return this.markup(value, tag);
      }
      this.notes.add('An unregistered component could not be represented.');
      return '<!-- Unregistered component -->';
    }
    if (value == null || typeof value === 'boolean') {
      return '';
    }
    return escapeText(String(value));
  }

  private attribute(key: string, value: unknown): string {
    const label = key === 'className' ? 'class' : key;
    if (key === 'onClick' && typeof value === 'function') {
      return `@click="${this.handler(key)}"`;
    }
    if (
      typeof value === 'string' ||
      (typeof value === 'boolean' && /^(aria|data)-/.test(key))
    ) {
      return `${label}="${escapeAttribute(String(value))}"`;
    }
    if (value && typeof value === 'object') {
      const name = this.unique(key);
      this.declarations.push(`const ${name} = ${this.expression(value, key)};`);
      return `:${label}="${name}"`;
    }
    return `:${label}="${escapeAttribute(this.expression(value, key))}"`;
  }

  private collectProps(
    props: Record<string, unknown>,
    model: { prop: string; callback: string } | undefined,
    controlled: boolean | undefined,
    attributes: string[],
    slots: string[],
  ) {
    for (const [key, value] of Object.entries(props)) {
      if (
        ['children', 'key', 'ref'].includes(key) ||
        value === undefined ||
        (controlled && (model?.prop === key || model?.callback === key))
      ) {
        continue;
      }
      if (
        isValidElement(value) ||
        (Array.isArray(value) && value.some(isValidElement))
      ) {
        slots.push(`<template #${key}>${this.child(value)}</template>`);
        continue;
      }
      attributes.push(this.attribute(key, value));
    }
  }

  private formatMarkup(
    tag: string,
    attributes: string[],
    children: unknown,
    slots: string[],
  ) {
    const joined = attributes.join(' ');
    let attrs = joined ? ` ${joined}` : '';
    if (joined.length > 80) {
      attrs = `\n    ${attributes.join('\n    ')}\n  `;
    }
    const body = this.child(children) + slots.join('');
    if (!body) {
      return `<${tag}${attrs} />`;
    }
    const hasElements =
      isValidElement(children) ||
      (Array.isArray(children) && children.some(isValidElement)) ||
      slots.length > 0;
    if (!hasElements) {
      return `<${tag}${attrs}>${body}</${tag}>`;
    }
    return `<${tag}${attrs}>\n  ${body.replace(/\n/g, '\n  ')}\n</${tag}>`;
  }

  markup(node: VNode, tag: string): string {
    if (/^[A-Z]/.test(tag)) {
      this.imports.add(tag);
    }
    const props = node.props as Record<string, unknown>;
    const attributes: string[] = [];
    const slots: string[] = [];
    const model = componentModels[tag as UiComponentName];
    const controlled =
      model &&
      props[model.prop] !== undefined &&
      typeof props[model.callback] === 'function';
    if (model && controlled) {
      const name = this.unique(model.prop);
      this.usesRef = true;
      this.declarations.push(
        `const ${name} = ref(${this.expression(props[model.prop], model.prop)});`,
      );
      attributes.push(`v-model="${name}"`);
    }
    this.collectProps(props, model, controlled, attributes, slots);
    return this.formatMarkup(tag, attributes, props.children, slots);
  }
}

export function vueSource(node: VNode, name: string): string {
  const writer = new VueSourceWriter();
  const body = writer.markup(node, name);
  const imports = [...writer.imports];
  const script = [
    writer.usesRef ? "import { ref } from 'vue';" : '',
    imports.length
      ? `import { ${imports.join(', ')} } from '@revolist/ui/vue';`
      : '',
    "import '@revolist/ui/styles.css';",
    ...[...writer.notes].map((note) => `// ${note}`),
    ...writer.handlers.values(),
    ...writer.declarations,
  ]
    .filter(Boolean)
    .join('\n\n');
  return `<script setup>\n${script}\n</script>\n\n<template>\n  ${body.replace(/\n/g, '\n  ')}\n</template>`;
}
