import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SymbolFlags } from '@typescript/native/sync';

const definitions = [
  [
    'AppearanceConfigurator',
    'appearance-configurator',
    'AppearanceConfigurator',
  ],
  ['BenchmarkCard', 'benchmark-card', 'createBenchmarkCardContent'],
  ['MetricProgressRow', 'native', 'createMetricProgressRow'],
  ['RecordNavigation', 'native', 'createRecordNavigation'],
];

export function directApiSources(library, gallery) {
  const { exports } = JSON.parse(
    readFileSync(resolve(library, 'package.json'), 'utf8'),
  );
  const pages = JSON.parse(
    readFileSync(resolve(gallery, 'src/component-pages.json'), 'utf8'),
  );
  return definitions.map(([name, entry, symbol]) => {
    const page = pages.find((item) => item.name === name);
    const file = exports[`./${entry}`];
    if (!page || typeof file !== 'string') {
      throw new Error(`Missing direct API source: ${name}`);
    }
    return {
      page,
      path: resolve(library, file),
      entry: `@revolist/ui/${entry}`,
      symbol,
    };
  });
}

export function directReference(
  { page, path, entry, symbol },
  program,
  checker,
  graph,
) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(path));
  const exported = checker
    .getExportsOfModule(module)
    .find((item) => item.name === symbol);
  if (!exported) {
    throw new Error(`Missing public export: ${symbol} from ${entry}`);
  }
  const declaration =
    exported.flags & SymbolFlags.Alias
      ? checker.getAliasedSymbol(exported)
      : exported;
  const node = declaration.valueDeclaration?.resolve();
  const signature = checker.getTypeAtLocation(node).getCallSignatures()[0];
  const native = symbol !== page.name;
  const options = checker.getTypeOfSymbolAtLocation(
    signature.getParameters()[native ? 1 : 0],
    node,
  );
  const members = checker.getPropertiesOfType(options).map(graph.member);
  const methods = native ? [graph.member(declaration)] : [];
  return {
    name: page.name,
    families: [page.family],
    description: page.description,
    directImport: { entry, symbol, native },
    props: members.filter((item) => !/^on[A-Z]/.test(item.name)),
    events: members.filter((item) => /^on[A-Z]/.test(item.name)),
    methods,
    types: graph.collect([...members, ...methods]),
  };
}

export function directApiMarkdown(component, id) {
  const { entry, symbol, native } = component.directImport;
  const escape = (text) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');
  const tables = [
    [native ? 'Options' : 'Props', component.props],
    ['Callbacks', component.events],
    ['Functions', component.methods],
  ];
  const sections = tables
    .filter(([, members]) => members.length)
    .map(([title, members]) =>
      [
        `## ${title}`,
        '',
        '| Name | Type | Required | Description |',
        '| --- | --- | --- | --- |',
        ...members.map(
          (member) =>
            `| \`${member.name}\` | \`${escape(member.type)}\` | ${member.required ? 'Yes' : 'No'} | ${escape(member.description)} |`,
        ),
      ].join('\n'),
    );
  return (
    [
      `# ${component.name}`,
      component.description,
      `[Live example](https://ui.rv-grid.com/components/${id}/) · [Component index](../component-reference.md)`,
      ['```ts', `import { ${symbol} } from '${entry}';`, '```'].join('\n'),
      ...sections,
      '## Framework slots\n\nThis entry has no framework adapter slots.',
    ].join('\n\n') + '\n'
  );
}
