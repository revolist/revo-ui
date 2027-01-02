import {
  getCombinedModifierFlags,
  ModifierFlags,
} from '@typescript/native/ast';
import { IndexKind, TypeFlags, TypeFormatFlags } from '@typescript/native/sync';

export function declarationOf(symbol) {
  return (symbol.valueDeclaration ?? symbol.declarations[0])?.resolve();
}

export function symbolType(checker, symbol, node) {
  return node
    ? checker.getTypeOfSymbolAtLocation(symbol, node)
    : checker.getTypeOfSymbol(symbol);
}

/** A shared graph retains recursive and generic contracts without depth truncation. */
export function createTypeGraph(checker, describe, documentedDeclaration) {
  const ids = new Map();
  const entries = new Map();
  const pending = [];
  const members = new Map();
  const format = (type, node, expand = false) =>
    checker.typeToString(
      type,
      node,
      TypeFormatFlags.NoTruncation |
        TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
        (expand ? TypeFormatFlags.InTypeAlias : 0),
    );
  const publicMember = (property) => {
    const node = declarationOf(property);
    return (
      !property.name.startsWith('#') &&
      !(
        node &&
        getCombinedModifierFlags(node) &
          (ModifierFlags.Private |
            ModifierFlags.Protected |
            ModifierFlags.Static)
      )
    );
  };
  const ensure = (type, node) => {
    const text = format(type, node);
    const expanded = format(type, node, true);
    const simple =
      TypeFlags.StringLike |
      TypeFlags.NumberLike |
      TypeFlags.BooleanLike |
      TypeFlags.BigIntLike |
      TypeFlags.ESSymbolLike |
      TypeFlags.Null |
      TypeFlags.Undefined |
      TypeFlags.Void |
      TypeFlags.Never |
      TypeFlags.Any |
      TypeFlags.Unknown;
    if (type.flags & simple && text === expanded) return undefined;
    const named = (
      text.replace(/"[^"]*"|'[^']*'/g, '').match(/\b[A-Za-z_$]\w*\b/g) ?? []
    ).some(
      (word) =>
        ![
          'string',
          'number',
          'boolean',
          'bigint',
          'symbol',
          'true',
          'false',
          'null',
          'undefined',
          'void',
          'never',
          'any',
          'unknown',
        ].includes(word),
    );
    if (
      type.isUnionType() &&
      !named &&
      type.getTypes().every((part) => part.flags & simple)
    )
      return undefined;
    if (ids.has(type.id)) return ids.get(type.id);
    const id = `type-${ids.size}`;
    ids.set(type.id, id);
    entries.set(id, {
      id,
      name: text,
      definition: expanded,
      description: '',
      properties: [],
      variants: [],
      calls: [],
      indexes: [],
    });
    pending.push({ id, type, node });
    return id;
  };
  const link = (type, node) => {
    const typeId = ensure(type, node);
    return { type: format(type, node), ...(typeId ? { typeId } : {}) };
  };
  const member = (property) => {
    const cached = members.get(property.id);
    if (cached) {
      return cached;
    }
    const node = declarationOf(property);
    const detail = describe(property);
    const typeId = ensure(symbolType(checker, property, node), node);
    const result = { ...detail, ...(typeId ? { typeId } : {}) };
    members.set(property.id, result);
    return result;
  };
  const flush = () => {
    for (let i = 0; i < pending.length; i++) {
      const { id, type, node } = pending[i];
      const entry = entries.get(id);
      const alias = type.getAliasSymbol();
      const symbol = alias ?? type.getSymbol();
      entry.description = symbol ? symbol.getDocumentationComment(checker) : '';
      if (type.isUnionType()) {
        const variants = type.getTypes();
        entry.variants = variants.map((part) => link(part, node));
        entry.definition = variants
          .map((part) => format(part, node, true))
          .join(' | ');
        continue;
      }
      if (checker.isArrayType(type) || checker.isTupleType(type)) {
        const element = checker.getIndexTypeOfType(type, IndexKind.Number);
        if (element) entry.element = link(element, node);
        if (checker.isTupleType(type))
          entry.variants = checker
            .getTypeArguments(type)
            .map((part) => link(part, node));
        continue;
      }
      const properties = checker.getPropertiesOfType(type).filter(publicMember);
      entry.properties = properties
        .filter(
          (property) =>
            !property.declarations?.length ||
            property.declarations.some(documentedDeclaration),
        )
        .map(member);
      for (const call of type.getCallSignatures()) {
        entry.calls.push({
          parameters: call.getParameters().map((parameter) => {
            const declaration = declarationOf(parameter) ?? node;
            const value = symbolType(checker, parameter, declaration);
            return { ...describe(parameter), ...link(value, declaration) };
          }),
          returns: link(checker.getReturnTypeOfSignature(call), node),
        });
      }
      // Browser/framework instances remain external references; never traverse DOM internals.
      const own =
        symbol?.declarations?.some(documentedDeclaration) ||
        entry.properties.length ||
        ['Record', 'Partial', 'Pick', 'Omit', 'Readonly', 'Required'].includes(
          alias?.name,
        );
      if (own)
        for (const index of checker.getIndexInfosOfType(type))
          entry.indexes.push({
            key: format(index.keyType, node),
            ...link(index.valueType, node),
          });
      if (
        !entry.properties.length &&
        !entry.calls.length &&
        !entry.indexes.length
      ) {
        entry.external =
          !!symbol?.declarations?.length &&
          !symbol.declarations.some(documentedDeclaration);
        if (type.flags & TypeFlags.TypeParameter) {
          entry.description ||=
            'Generic type parameter supplied by the data, value or item type used with this component.';
          const constraint = checker.getBaseConstraintOfType(type);
          if (constraint) entry.constraint = link(constraint, node);
        }
      }
    }
    pending.length = 0;
  };
  const collect = (members) => {
    flush();
    const found = new Map();
    const visit = (id) => {
      if (!id || found.has(id)) return;
      const entry = entries.get(id);
      found.set(id, entry);
      const scan = (value) => {
        if (!value || typeof value !== 'object') return;
        if (value.typeId) visit(value.typeId);
        for (const [key, child] of Object.entries(value))
          if (key !== 'typeId') scan(child);
      };
      scan(entry);
    };
    for (const member of members) visit(member.typeId);
    return [...found.values()];
  };
  return { member, collect };
}
