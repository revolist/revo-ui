/** Source for callbacks whose behavior is part of a playground sample. */
export function sampleCallback(name: string, language: 'js' | 'ts') {
  const typed = language === 'ts';
  const projects =
    "['Atlas', 'Northstar', 'Horizon'].map((value) => ({ value, label: value }))";
  switch (name) {
    case 'search':
      return `async ({ query }${typed ? ': { query: string }' : ''}) => ({ items: ${projects}.filter((project) => project.label.toLowerCase().includes(query.toLowerCase())) })`;
    case 'resolve':
      return `async ({ ids }${typed ? ': { ids: readonly (string | number)[] }' : ''}) => ${projects}.filter((project) => ids.includes(project.value))`;
    case 'formatValue':
      return `(value${typed ? ': number' : ''}) => \`${'${value}'}%\``;
    case 'removeLabel':
      return `(filter${typed ? ': { label: string }' : ''}) => \`Remove ${'${filter.label}'}\``;
    case 'colorAriaLabel':
      return `(option${typed ? ': { label: string }' : ''}) => option.label`;
    default:
      return undefined;
  }
}
