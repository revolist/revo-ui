// Opt-in ownership checks for application JSX, not shared component internals.
const attribute = (node, name) =>
  node.attributes.find(
    (item) => item.type === 'JSXAttribute' && item.name.name === name,
  );

function literal(node, name) {
  const value = attribute(node, name)?.value;
  if (value?.type === 'Literal') {
    return typeof value.value === 'string' ? value.value : undefined;
  }
  if (
    value?.type === 'JSXExpressionContainer' &&
    value.expression.type === 'Literal' &&
    typeof value.expression.value === 'string'
  ) {
    return value.expression.value;
  }
  return undefined;
}

function isNative(node, tag) {
  return (
    node?.name?.type === 'JSXIdentifier' &&
    node.name.name === tag &&
    !node.attributes.some((item) => item.type === 'JSXSpreadAttribute')
  );
}

function expression(node, name) {
  const value = attribute(node, name)?.value;
  return value?.type === 'JSXExpressionContainer' ? value.expression : value;
}

function isAbsentOrLiteralHandler(node) {
  const handler = expression(node, 'onClick');
  return (
    !handler ||
    handler.type === 'Literal' ||
    (handler.type === 'Identifier' && handler.name === 'undefined')
  );
}

function isNonBinary(node) {
  if (!node) {
    return true;
  }
  if (node.type === 'Literal') {
    return ![true, false, 'true', 'false'].includes(node.value);
  }
  if (node.type === 'TemplateLiteral' && !node.expressions.length) {
    return !['true', 'false'].includes(node.quasis[0].value.cooked);
  }
  if (node.type === 'ConditionalExpression') {
    return isNonBinary(node.consequent) || isNonBinary(node.alternate);
  }
  return node.type === 'Identifier' && node.name === 'undefined';
}

function isAction(node) {
  return (
    isNative(node, 'button') &&
    literal(node, 'type') === 'button' &&
    !isAbsentOrLiteralHandler(node)
  );
}

function hasOnlyAttributes(node, names) {
  return node.attributes.every(
    (item) => item.type === 'JSXAttribute' && names.includes(item.name.name),
  );
}

const groupRootAttributes = [
  'role',
  'aria-label',
  'class',
  'className',
  'title',
  'data-testid',
  'key',
];
const historyRootAttributes = ['role', 'aria-label', 'key'];
const commonActionAttributes = [
  'type',
  'onClick',
  'aria-label',
  'title',
  'disabled',
  'key',
];
const switchAttributes = [
  ...commonActionAttributes,
  'role',
  'aria-checked',
  'class',
  'className',
  'data-testid',
];
const segmentAttributes = [
  ...commonActionAttributes,
  'role',
  'aria-selected',
  'aria-checked',
  'aria-controls',
  'id',
  'tabIndex',
  'class',
  'className',
  'data-testid',
];

function directActions(element) {
  if (
    element?.type !== 'JSXElement' ||
    element.openingElement.name.type !== 'JSXIdentifier' ||
    element.openingElement.name.name !== 'div'
  ) {
    return [];
  }
  const children = element.children.filter(
    (child) =>
      !(child.type === 'JSXText' && !child.value.trim()) &&
      !(
        child.type === 'JSXExpressionContainer' &&
        child.expression.type === 'JSXEmptyExpression'
      ),
  );
  if (children.length < 2) {
    return [];
  }
  const actions = children.map((child) =>
    child.type === 'JSXElement' ? child.openingElement : null,
  );
  return actions.every(isAction) ? actions : [];
}

function actionLabel(node) {
  for (const name of ['aria-label', 'title']) {
    if (attribute(node, name)) {
      return literal(node, name)?.trim().toLowerCase();
    }
  }
  if (node.parent?.type !== 'JSXElement') {
    return undefined;
  }
  const content = node.parent.children;
  if (content.every((child) => child.type === 'JSXText')) {
    return content
      .map((child) => child.value)
      .join('')
      .trim()
      .toLowerCase();
  }
  return undefined;
}

function isHistoryGroup(root, actions) {
  return (
    literal(root, 'aria-label')?.trim().toLowerCase() === 'history' &&
    actions.length === 2 &&
    hasOnlyAttributes(root, historyRootAttributes) &&
    actions.every((item) => hasOnlyAttributes(item, commonActionAttributes)) &&
    actions.some((item) => actionLabel(item) === 'undo') &&
    actions.some((item) => actionLabel(item) === 'redo')
  );
}

function groupKind(element) {
  const root = element?.openingElement;
  if (
    !root ||
    root.attributes.some((item) => item.type === 'JSXSpreadAttribute')
  ) {
    return undefined;
  }
  const role = literal(root, 'role');
  if (!['group', 'tablist', 'radiogroup'].includes(role)) {
    return undefined;
  }
  const actions = directActions(element);
  if (!actions.length) {
    return undefined;
  }
  if (role === 'group') {
    return isHistoryGroup(root, actions) ? 'history' : undefined;
  }
  const itemRole = role === 'tablist' ? 'tab' : 'radio';
  if (
    !hasOnlyAttributes(root, groupRootAttributes) ||
    !actions.every(
      (item) =>
        literal(item, 'role') === itemRole &&
        hasOnlyAttributes(item, segmentAttributes),
    )
  ) {
    return undefined;
  }
  return role === 'tablist' ? 'tabs' : 'segments';
}

function buttonKind(node) {
  if (!isAction(node)) {
    return undefined;
  }
  const role = literal(node, 'role');
  if (role === 'switch' && attribute(node, 'aria-checked')) {
    return hasOnlyAttributes(node, switchAttributes) &&
      !isNonBinary(expression(node, 'aria-checked'))
      ? 'switch'
      : undefined;
  }
  // Focus-owning specialized controls and ambiguous/dynamic roles belong to
  // their interaction owner; do not make a blind component recommendation.
  if (
    attribute(node, 'role') ||
    [
      'aria-haspopup',
      'aria-expanded',
      'aria-controls',
      'aria-keyshortcuts',
    ].some((name) => attribute(node, name))
  ) {
    return undefined;
  }
  if (attribute(node, 'aria-pressed')) {
    const pressed = expression(node, 'aria-pressed');
    // ToggleButton has a boolean contract; a literal mixed/undefined state
    // is not a binary toggle.
    if (isNonBinary(pressed) || attribute(node, 'ref')) {
      return undefined;
    }
    return 'toggle';
  }
  return 'button';
}

const messages = {
  button:
    'Use Button from {{entry}} for a standard action; choose its variant and size. Keep the existing handler and native button semantics.',
  toggle:
    'Use ToggleButton from {{entry}} with pressed and onPressedChange; keep the controlled value and accessible label.',
  switch:
    'Use Switch from {{entry}} with checked, onChange and label (ariaLabel when needed); keep the controlled value.',
  tabs: 'Use SegmentedSwitch from {{entry}} with role="tablist", value, options and onChange; preserve tab/panel IDs, labels and keyboard behavior.',
  segments:
    'Use SegmentedSwitch from {{entry}} with role="radiogroup", value, options and onChange; preserve controlled selection and labels.',
  history:
    'Use HistoryControls from @revolist/ui/history-controls with canUndo/canRedo and onUndo/onRedo; the application owns replay and state.',
  historyReact:
    'Use ButtonGroup and SvgButton from {{entry}} for history actions; use label and disabled={!canUndo} / disabled={!canRedo} and preserve handlers. HistoryControls is a Preact export, not a React adapter.',
};

const preferSharedControls = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Prefer existing Revo UI components for ordinary application controls.',
    },
    schema: [
      {
        type: 'object',
        properties: { adapter: { enum: ['react', 'preact'] } },
        additionalProperties: false,
      },
    ],
    messages,
  },
  create(context) {
    const adapter = context.options[0]?.adapter ?? 'react';
    const entry = `@revolist/ui/${adapter}`;
    function report(node, kind) {
      if (!kind) {
        return;
      }
      const messageId =
        kind === 'history' && adapter === 'react' ? 'historyReact' : kind;
      context.report({ node, messageId, data: { entry } });
    }
    // JSXElement is visited before its descendants. Mark grouped actions
    // once instead of rescanning every sibling for each button.
    const grouped = new Set();
    function checkButton(node) {
      if (!grouped.has(node)) {
        report(node, buttonKind(node));
      }
    }
    return {
      JSXElement(node) {
        const kind = groupKind(node);
        if (kind) {
          directActions(node).forEach((action) => grouped.add(action));
          report(node.openingElement, kind);
        }
      },
      JSXOpeningElement: checkButton,
    };
  },
};

export default {
  meta: { name: 'revo-ui-design-system' },
  rules: { 'prefer-shared-controls': preferSharedControls },
};
