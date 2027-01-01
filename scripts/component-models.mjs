import { resolve } from 'node:path';
import {
  isIdentifier,
  isNoSubstitutionTemplateLiteral,
  isObjectLiteralExpression,
  isPropertyAssignment,
  isStringLiteral,
  isVariableStatement,
} from '@typescript/native/ast';
import { API } from '@typescript/native/sync';

function modelEntries(source) {
  for (const statement of source.statements) {
    if (!isVariableStatement(statement)) {
      continue;
    }
    const declaration = statement.declarationList.declarations.find(
      ({ name }) => isIdentifier(name) && name.text === 'componentModels',
    );
    if (
      declaration?.initializer &&
      isObjectLiteralExpression(declaration.initializer)
    ) {
      return declaration.initializer.properties;
    }
  }
  throw new Error('componentModels must be a static object contract');
}

function readModel(entry) {
  if (
    !isPropertyAssignment(entry) ||
    !isObjectLiteralExpression(entry.initializer)
  ) {
    throw new Error('Each component model must be a named object contract');
  }
  const fields = entry.initializer.properties.map((field) => {
    if (!isPropertyAssignment(field)) {
      throw new Error('Each component model field must be named');
    }
    const value = field.initializer;
    if (!isStringLiteral(value) && !isNoSubstitutionTemplateLiteral(value)) {
      throw new Error('Component model fields must be string literals');
    }
    return [field.name.getText(), value.text];
  });
  return [entry.name.getText(), Object.fromEntries(fields)];
}

export function readComponentModels(root) {
  const compiler = new API();
  try {
    const lease = compiler.createSourceFileFromFile(
      resolve(root, 'package/component-metadata.ts'),
    );
    try {
      return new Map(modelEntries(lease.sourceFile).map(readModel));
    } finally {
      lease.dispose();
    }
  } finally {
    compiler.close();
  }
}
