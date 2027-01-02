import { resolve } from 'node:path';
import {
  isTypeLiteralNode,
  isVariableDeclaration,
  isVariableStatement,
  type PropertyDeclaration,
} from '@typescript/native/ast';
import {
  API,
  formatDiagnostics,
  TypeFlags,
  TypeFormatFlags,
  type Type,
  type TypeReference,
} from '@typescript/native/sync';
import { describe, expect, it } from 'vitest';
import {
  componentNestedSlots,
  componentRenderSlots,
} from './component-metadata';
import { contentProps } from './react-adapter';
import { withFrameworkContent } from './framework-mount';
import { h } from 'preact';
import { uiComponents } from './component-catalog';
import {
  restoreNestedCallbackArguments,
  withNestedFrameworkContent,
} from './nested-framework-content';

describe('framework content catalog', () => {
  it('retains private-field getter receivers on slotted options', () => {
    class Option {
      #value = 'private';
      get value() {
        return this.#value;
      }
      get label() {
        return 'Original';
      }
    }
    const option = new Option();
    const result = withNestedFrameworkContent(
      'ChoiceChips',
      { options: [option] },
      {
        slots: { optionLabel: 'slot' },
        render: () => 'Custom',
      },
    );
    expect(result.props.options[0].value).toBe('private');
    expect(result.props.options[0].label).toBe('Custom');
    expect(option.label).toBe('Original');
  });
  it('preserves inherited and non-enumerable option properties when applying slots', () => {
    class Option {
      constructor() {
        Object.defineProperty(this, 'identifier', {
          value: 'a',
          enumerable: false,
        });
      }
      get value() {
        return (this as any).identifier;
      }
      get label() {
        return 'Alpha';
      }
    }
    const option = new Option();
    let selected: unknown;
    const input = {
      options: [option],
      onChange: (_value: unknown, item: unknown) => {
        selected = item;
      },
    };
    const transformed = withNestedFrameworkContent('ChoiceChips', input, {
      slots: { optionLabel: 'slot' },
      render: () => 'custom',
    });
    const mapped = transformed.props.options[0];
    expect(mapped.value).toBe('a');
    expect(mapped.label).toBe('custom');
    expect(mapped).toBeInstanceOf(Option);
    restoreNestedCallbackArguments(
      transformed.props,
      transformed.originals,
    ).onChange(mapped.value, mapped);
    expect(selected).toBe(option);
    expect(option.label).toBe('Alpha');
  });
  it('applies every declared nested slot without mutating its data', () => {
    for (const component of Object.keys(uiComponents)) {
      for (const [slot, descriptor] of Object.entries(
        componentNestedSlots(component),
      )) {
        const originalLeaf = descriptor.args ? () => 'fallback' : 'fallback';
        const make = (depth: number): any => {
          if (depth === descriptor.path.length) return originalLeaf;
          const key = descriptor.path[depth];
          return key === '*' ? [make(depth + 1)] : { [key]: make(depth + 1) };
        };
        const props = make(0);
        const snapshot = JSON.stringify(props);
        const captured: Record<string, unknown>[] = [];
        const transformed = withNestedFrameworkContent(component, props, {
          slots: { [slot]: 'supplied' },
          render: (_value, scope) => {
            captured.push(scope);
            return 'rendered';
          },
        }).props;
        let leaf = transformed;
        for (const key of descriptor.path)
          leaf = key === '*' ? leaf[0] : leaf[key];
        if (descriptor.args) {
          expect(leaf('first', 'second'), `${component}.${slot}`).toBe(
            'rendered',
          );
          expect(captured[0]).toEqual(
            Object.fromEntries(
              descriptor.args.map((arg, i) => [
                arg,
                i === 0 ? 'first' : 'second',
              ]),
            ),
          );
        } else {
          expect(leaf, `${component}.${slot}`).toBe('rendered');
          expect(captured).toHaveLength(1);
          if (descriptor.item)
            expect(captured[0]).toMatchObject({
              [descriptor.item]: expect.any(Object),
              index: 0,
            });
        }
        expect(JSON.stringify(props)).toBe(snapshot);
        let original = props;
        for (const key of descriptor.path)
          original = key === '*' ? original[0] : original[key];
        expect(original, `${component}.${slot} original`).toBe(originalLeaf);
        expect(
          withNestedFrameworkContent(component, props, {
            slots: {},
            render: () => 'unused',
          }).props,
        ).toBe(props);
      }
    }
  });

  it('keeps callback item identity and nested tree scopes', () => {
    const child = { id: 'child', title: 'Child', status: 'done' };
    const step = {
      id: 'root',
      title: 'Root',
      status: 'done',
      children: [child],
    };
    const scopes: Record<string, unknown>[] = [];
    const props = { steps: [step], onSelect: (item: unknown) => item };
    const result = withNestedFrameworkContent('Trace', props, {
      slots: { stepTitle: 'slot' },
      render: (_slot, scope) => {
        scopes.push(scope);
        return 'title';
      },
    });
    expect(scopes).toEqual([
      { step, index: 0, path: [0] },
      { step: child, index: 0, path: [0, 0] },
    ]);
    expect(
      restoreNestedCallbackArguments(result.props, result.originals).onSelect(
        result.props.steps[0],
      ),
    ).toBe(step);
    expect(step.title).toBe('Root');
  });

  it('does not create optional disabled actions or a missing chart', () => {
    const action = { deleteAction: false };
    const footer = withNestedFrameworkContent('DialogActionFooter', action, {
      slots: { deleteLabel: 'slot', cancelLabel: 'slot' },
      render: () => 'label',
    }).props;
    expect(footer.deleteAction).toBe(false);
    expect(footer.cancel.label).toBe('label');
    const props = { chart: null };
    expect(
      withNestedFrameworkContent('BrushRange', props, {
        slots: { chartTooltip: 'slot' },
        render: () => 'tooltip',
      }).props,
    ).toBe(props);
  });
  it('bridges a nested icon without replacing the visual options', () => {
    const visual = { accent: 'red', detailLead: 'Detail' };
    const node = h('span');
    const result = withFrameworkContent(
      'MetricTile',
      { visual },
      { visualIcon: 'slot' },
      () => node,
    );
    expect(result.visual).toEqual({ ...visual, icon: node });
    expect(visual).toEqual({ accent: 'red', detailLead: 'Detail' });
  });
  it('removes the element factory from scoped assignee values', () => {
    const contexts: Record<string, unknown>[] = [];
    const props = withFrameworkContent(
      'AssigneeField',
      {},
      { value: 'slot' },
      (_slot, scope) => {
        contexts.push(scope!);
        return h('span');
      },
    );
    const option = { id: 'a' };
    props.renderValue(h, option, 50);
    expect(contexts).toEqual([{ option, units: 50 }]);
  });
  it('covers public content props and node-rendering callbacks', () => {
    using compiler = new API();
    const config = compiler.parseConfigFile(resolve('tsconfig.json'));
    expect(formatDiagnostics(config.errors, compiler)).toBe('');
    using program = compiler.createProgram(config.fileNames, config.options);
    const { checker } = program.getProject();
    const source = program.getSourceFile(
      resolve('package/component-catalog.ts'),
    )!;
    const declaration = source.statements
      .filter(isVariableStatement)
      .flatMap((node) => [...node.declarationList.declarations])
      .find((node) => node.name.getText() === 'uiComponents')!;
    const catalog = checker.getTypeAtLocation(declaration.name);
    const missing: string[] = [];
    const nestedMissing = new Set<string>();
    const catalogComponents = checker.getPropertiesOfType(catalog);
    const catalogNames = new Set(
      catalogComponents.map((component) => component.name),
    );
    for (const name of ['react', 'vue']) {
      const frameworkSource = program.getSourceFile(
        resolve(`package/${name}.ts`),
      )!;
      const exports = checker.getExportsOfModule(
        checker.getSymbolAtLocation(frameworkSource)!,
      );
      const extra = exports
        .filter((symbol) => {
          const declaration = symbol.valueDeclaration?.resolve();
          return (
            declaration &&
            isVariableDeclaration(declaration) &&
            /^[A-Z]/.test(symbol.name) &&
            !catalogNames.has(symbol.name)
          );
        })
        .map((symbol) => symbol.name)
        .sort();
      expect(extra, `${name} components outside the catalog`).toEqual([]);
      const exportedNames = new Set(
        exports
          .filter((symbol) => !!symbol.valueDeclaration)
          .map((symbol) => symbol.name),
      );
      expect(
        [...catalogNames].filter((component) => !exportedNames.has(component)),
        `${name} missing catalog components`,
      ).toEqual([]);
    }
    for (const component of catalogComponents) {
      const type = checker.getTypeOfSymbolAtLocation(component, declaration);
      const signature = type.getCallSignatures()[0];
      const parameter = signature?.getParameters()[0];
      expect(parameter, `${component.name} public props`).toBeDefined();
      if (!parameter) continue;
      const props = checker.getTypeOfSymbolAtLocation(parameter, declaration);
      const mapped = new Set(
        Object.values(componentRenderSlots(component.name)).map(
          (slot) => slot.prop,
        ),
      );
      const nestedPaths = new Set(
        Object.values(componentNestedSlots(component.name)).map((slot) =>
          slot.path.join('.'),
        ),
      );
      const visit = (type: Type, path: string[], visited: Set<number>) => {
        if (path.length > 9) return;
        if (type.isUnionType() || type.isIntersectionType()) {
          for (const part of type.getTypes()) visit(part, path, visited);
          return;
        }
        if (
          type.flags &
          (TypeFlags.Any |
            TypeFlags.Unknown |
            TypeFlags.Never |
            TypeFlags.StringLike |
            TypeFlags.NumberLike |
            TypeFlags.BooleanLike |
            TypeFlags.Null |
            TypeFlags.Undefined |
            TypeFlags.TypeParameter)
        )
          return;
        if (checker.isArrayType(type) || checker.isTupleType(type)) {
          for (const item of checker.getTypeArguments(type as TypeReference))
            visit(item, [...path, '*'], visited);
          return;
        }
        if (type.getCallSignatures().length) return;
        const { id } = type;
        if (visited.has(id)) return;
        const nextVisited = new Set(visited).add(id);
        for (const prop of checker.getPropertiesOfType(type)) {
          if (
            prop.name.startsWith('__') ||
            prop.name === 'ref' ||
            prop.name === 'key'
          )
            continue;
          const decl = (
            prop.valueDeclaration ?? prop.declarations[0]
          )?.resolve();
          if (!decl) continue;
          const file = decl.getSourceFile().fileName;
          if (
            !(file.includes('/package/') || file.startsWith('package/')) ||
            file.includes('/node_modules/')
          )
            continue;
          const propType = checker.getTypeOfSymbolAtLocation(prop, decl);
          const typeNode =
            'type' in decl ? (decl as PropertyDeclaration).type : undefined;
          const written = typeNode?.getText() ?? '';
          const printed = checker.typeToString(
            propType,
            decl,
            TypeFormatFlags.NoTruncation,
          );
          const choiceLabel =
            file.endsWith('/choice-chips/index.tsx') &&
            prop.name === 'label' &&
            written === 'any';
          const content =
            (!typeNode || !isTypeLiteralNode(typeNode)) &&
            (/\b(ComponentChildren|ComponentChild|VNode|JSX\.Element|ElementContent|DropdownRenderable|SegmentedSwitchRenderable)\b/.test(
              written,
            ) ||
              /\b(ComponentChildren|ComponentChild|VNode)\b/.test(printed));
          const next = [...path, prop.name];
          if (content || choiceLabel) {
            if (next.length > 1 && !nestedPaths.has(next.join('.')))
              nestedMissing.add(`${component.name}.${next.join('.')}`);
          } else visit(propType, next, nextVisited);
        }
      };
      visit(props, [], new Set());
      for (const prop of checker.getPropertiesOfType(props)) {
        const propType = checker.getTypeOfSymbolAtLocation(prop, declaration);
        const printed = checker.typeToString(propType);
        if (
          prop.name.startsWith('render') &&
          checker.getNonNullableType(propType).getCallSignatures().length
        ) {
          if (
            !(
              component.name === 'AiChatEmptyState' &&
              prop.name === 'renderContent'
            ) &&
            !(
              component.name === 'CollapsibleSection' &&
              prop.name === 'renderRoot'
            ) &&
            !mapped.has(prop.name)
          )
            missing.push(`${component.name}.${prop.name}`);
        } else if (
          (printed.includes('ComponentChildren') ||
            printed.includes('VNode')) &&
          !contentProps.includes(prop.name as (typeof contentProps)[number])
        ) {
          missing.push(`${component.name}.${prop.name}`);
        }
      }
    }
    expect(missing).toEqual([]);
    expect([...nestedMissing]).toEqual([]);
    expect(componentNestedSlots('Trace').stepTitle.recursiveChildren).toBe(
      'children',
    );
  }, 30000);
});
