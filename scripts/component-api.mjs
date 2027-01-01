import {
  getCombinedModifierFlags,
  isAsExpression,
  isClassDeclaration,
  isParameterDeclaration,
  isSatisfiesExpression,
  isVariableStatement,
  ModifierFlags,
} from '@typescript/native/ast';
import {
  API,
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  SymbolFlags,
  TypeFormatFlags,
} from '@typescript/native/sync';
import { directApiSources, directReference } from './direct-api.mjs';
import { createTypeGraph, declarationOf, symbolType } from './api-types.mjs';
import { supplementalDescription } from './api-descriptions.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function dashboardReference(exports, checker, graph) {
  function get(name) {
    const symbol = exports.find((item) => item.name === name);
    if (!symbol) {
      throw new Error(`Missing Dashboard export: ${name}`);
    }
    return checker.getAliasedSymbol(symbol);
  }
  const fields = (name) =>
    checker
      .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(get(name)))
      .map(graph.member);
  const options = fields('DashboardLayoutOptions');
  const widgetFields = fields('DashboardWidget');
  const methods = [
    'attachDashboardLayout',
    'createWidgetGrid',
    'addDashboardWidget',
    'arrangeDashboard',
    'compactDashboard',
    'editDashboardWidget',
    'isDashboardLayout',
  ].map((name) => graph.member(get(name)));
  return {
    name: 'Dashboard',
    families: ['Dashboard'],
    props: options.filter((option) => option.name !== 'onChange'),
    events: options.filter((option) => option.name === 'onChange'),
    methods,
    widgetFields,
    types: graph.collect([...options, ...widgetFields, ...methods]),
  };
}

function declaredControllerMethods(type, checker, graph, libraryDeclaration) {
  const hidden =
    ModifierFlags.Private | ModifierFlags.Protected | ModifierFlags.Static;
  const result = [];
  for (const part of type.isUnionType() ? type.getTypes() : [type]) {
    const symbol = part.getSymbol();
    const controller = symbol?.declarations.some((item) => {
      const node = item.resolve();
      return node && isClassDeclaration(node) && libraryDeclaration(node);
    });
    if (!controller) {
      continue;
    }
    for (const member of checker.getPropertiesOfType(part)) {
      const location = declarationOf(member);
      if (
        !location ||
        !libraryDeclaration(location) ||
        member.name.startsWith('#')
      ) {
        continue;
      }
      if (getCombinedModifierFlags(location) & hidden) {
        continue;
      }
      const memberType = checker.getTypeOfSymbolAtLocation(member, location);
      if (memberType.getCallSignatures().length) {
        result.push({
          ...graph.member(member),
          name: `${symbol.name}.${member.name}`,
        });
      }
    }
  }
  return result;
}

function createControllerReference(checker, graph, libraryDeclaration) {
  const methodsByType = new Map();
  const referencesByProperty = new Map();

  function methods(type) {
    if (!methodsByType.has(type.id)) {
      methodsByType.set(
        type.id,
        declaredControllerMethods(type, checker, graph, libraryDeclaration),
      );
    }
    return methodsByType.get(type.id);
  }

  return (property) => {
    const cached = referencesByProperty.get(property.id);
    if (cached) {
      return cached;
    }
    const location = declarationOf(property);
    const type = symbolType(checker, property, location);
    const result = methods(type).map((member) => ({
      ...member,
      via: property.name,
    }));
    for (const call of checker.getNonNullableType(type).getCallSignatures()) {
      for (const parameter of call.getParameters()) {
        const parameterType = symbolType(checker, parameter, location);
        for (const member of methods(parameterType)) {
          result.push({ ...member, via: `${property.name} callback` });
        }
      }
    }
    referencesByProperty.set(property.id, result);
    return result;
  };
}

function catalogEntries(program, checker, catalog, select) {
  const source = program.getSourceFile(catalog);
  const statement = source.statements
    .filter(isVariableStatement)
    .flatMap((node) => [...node.declarationList.declarations])
    .find((declaration) => declaration.name.getText(source) === 'uiComponents');
  let initializer = statement.initializer;
  while (isAsExpression(initializer) || isSatisfiesExpression(initializer)) {
    initializer = initializer.expression;
  }
  const entries = initializer.properties.map((property) => ({
    name: property.name.getText(source),
    node: property.initializer,
  }));
  // Registered component factories expose the same callable props contract.
  const selectModule = checker.getSymbolAtLocation(
    program.getSourceFile(select),
  );
  const selectExport = checker
    .getExportsOfModule(selectModule)
    .find((symbol) => symbol.name === 'Select');
  entries.push({
    name: 'Select',
    node: selectExport?.valueDeclaration?.resolve(),
  });
  return entries;
}

/** Build documentation from the same component contracts consumed by framework adapters. */
export function componentApi(
  library,
  gallery,
  watchSource = () => {},
  { dashboard = false } = {},
) {
  const catalog = resolve(library, 'package/component-catalog.ts');
  const select = resolve(library, 'package/select.tsx');
  const dashboardPath = resolve(library, 'package/dashboard/index.ts');
  const direct = directApiSources(library, gallery);
  const roots = [catalog, select, ...direct.map((item) => item.path)];
  if (dashboard) {
    roots.push(dashboardPath);
  }
  using compiler = new API();
  using program = compiler.createProgram(roots, {
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    jsx: JsxEmit.ReactJSX,
    jsxImportSource: 'preact',
    skipLibCheck: true,
    strict: true,
    allowSyntheticDefaultImports: true,
  });
  const { checker } = program.getProject();
  const packagePath = resolve(library, 'package');
  for (const file of program.getSourceFileNames()) {
    if (file.startsWith(packagePath)) {
      watchSource(file);
    }
  }
  watchSource(resolve(gallery, 'docs/component-groups.json'));
  watchSource(resolve(gallery, 'src/component-pages.json'));
  watchSource(resolve(library, 'package.json'));
  const groups = JSON.parse(
    readFileSync(resolve(gallery, 'docs/component-groups.json'), 'utf8'),
  );
  const libraryFile = (file) =>
    /(?:\/package\/|\/internal\/(?:dates|chart-utils)\/src\/)/.test(file);
  const libraryDeclaration = (node) =>
    libraryFile(node.getSourceFile().fileName);
  const documentedDeclaration = ({ path }) =>
    libraryFile(path) ||
    (path.includes('/node_modules/') &&
      !program.getSourceFileMetadataByPath(path)?.isDefaultLibrary);
  const format = (type, node) =>
    checker.typeToString(
      type,
      node,
      TypeFormatFlags.NoTruncation |
        TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
    );
  const describe = (property) => {
    const node = declarationOf(property);
    const type = format(symbolType(checker, property, node), node);
    return {
      name: property.name,
      type:
        node?.type && libraryDeclaration(node) && type.length > 300
          ? node.type.getText().replace(/\s+/g, ' ')
          : type,
      required:
        !(property.flags & SymbolFlags.Optional) &&
        !(
          node &&
          isParameterDeclaration(node) &&
          (node.questionToken || node.initializer || node.dotDotDotToken)
        ),
      description:
        property.getDocumentationComment(checker) ||
        supplementalDescription(property.name, node),
      inherited: !property.declarations.some(({ path }) => libraryFile(path)),
    };
  };
  const graph = createTypeGraph(checker, describe, documentedDeclaration);
  const controllerReference = createControllerReference(
    checker,
    graph,
    libraryDeclaration,
  );
  const entries = catalogEntries(program, checker, catalog, select);
  const components = entries.map(({ name, node }) => {
    const signature = checker.getTypeAtLocation(node).getCallSignatures()[0];
    if (!signature) throw new Error(`Missing component signature: ${name}`);
    const [parameter] = signature.getParameters();
    const props = parameter
      ? checker.getTypeOfSymbolAtLocation(parameter, node)
      : undefined;
    const properties = props
      ? [
          ...new Map(
            (props.isUnionType() ? props.getTypes() : [props])
              .flatMap((type) => checker.getPropertiesOfType(type))
              .map((property) => [property.name, property]),
          ).values(),
        ]
      : [];
    const members = properties.map(graph.member);
    const methods = new Map();
    // Controllers and handles enter the reference through a public prop or callback.
    for (const property of properties) {
      for (const member of controllerReference(property)) {
        methods.set(member.name, member);
      }
    }
    const families = groups
      .filter(([, , , names]) => names.split(' ').includes(name))
      .map(([title]) => title);
    if (name === 'Select') families.push('Multi/selects, autocomplete');
    if (name === 'IconToolbar') families.push('Menus and toolbars');
    if (name === 'HtmlEditor') families.push('HTML Editor');
    // Result subcomponents belong alongside the AI assistant composition.
    if (!families.length && name.startsWith('Ai'))
      families.push('AI assistant');
    if (!families.length)
      throw new Error(`Missing gallery API family: ${name}`);
    return {
      name,
      families,
      props: members.filter((item) => !/^on[A-Z]/.test(item.name)),
      events: members.filter((item) => /^on[A-Z]/.test(item.name)),
      methods: [...methods.values()],
      types: graph.collect([...members, ...methods.values()]),
    };
  });
  for (const source of direct) {
    components.push(directReference(source, program, checker, graph));
  }
  if (dashboard) {
    const module = checker.getSymbolAtLocation(
      program.getSourceFile(dashboardPath),
    );
    components.push(
      dashboardReference(checker.getExportsOfModule(module), checker, graph),
    );
  }
  return components;
}

/** Share inherited DOM declarations rather than repeating them for every control. */
export function apiModule(api) {
  const members = [];
  const ids = new Map();
  const intern = (member) => {
    const key = JSON.stringify(member);
    if (!ids.has(key)) {
      ids.set(key, members.length);
      members.push(member);
    }
    return ids.get(key);
  };
  const types = new Map(
    api.flatMap((component) => component.types.map((type) => [type.id, type])),
  );
  const components = api.map((component) => ({
    ...component,
    types: component.types.map((type) => type.id),
    props: component.props.map(intern),
    events: component.events.map(intern),
    methods: component.methods.map(intern),
    ...(component.widgetFields && {
      widgetFields: component.widgetFields.map(intern),
    }),
  }));
  return `const types = ${JSON.stringify(Object.fromEntries(types))}; const members = ${JSON.stringify(members)}; export default ${JSON.stringify(components)}.map(component => ({...component, types: component.types.map(id => types[id]), props: component.props.map(id => members[id]), events: component.events.map(id => members[id]), methods: component.methods.map(id => members[id]), ...(component.widgetFields && { widgetFields: component.widgetFields.map(id => members[id]) })}));`;
}
