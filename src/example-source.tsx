import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '@revolist/ui/preact';

// Vite supplies the authored source, so documentation stays aligned with its preview.
const sourceFiles = import.meta.glob('./*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
// Gallery-only preview adapters should not appear in copyable examples.
const files = Object.fromEntries(
  Object.entries(sourceFiles).map(([path, source]) => [
    path,
    source
      .replace(
        /^import \{ withThemePreview \} from ['"]\.\/theme-preview['"];\n/gm,
        '',
      )
      .replace(
        /^const (\w+)\s*=\s*withThemePreview\(\s*__themeOriginal_\1\s*,\s*['"][^'"]+['"]\s*,?\s*\);\s*$/gm,
        '',
      )
      .replace(
        /(\w+) as __themeOriginal_(\w+)/g,
        (_, original: string, local: string) =>
          original === local ? original : `${original} as ${local}`,
      ),
  ]),
);
export const slug = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const sections = [
  ...(files['./main.tsx'] ?? '').matchAll(
    /<Section\s+title="([^"]+)"[^>]*>([\s\S]*?)<\/Section>/g,
  ),
];
export const examples = Object.entries(files)
  .flatMap(([file, source]) =>
    [
      ...source.matchAll(
        /<(?:Example|Specimen)\s+title="([^"]+)"[^>]*>([\s\S]*?)<\/(?:Example|Specimen)>/g,
      ),
    ].map((match) => {
      const lines = match[2].replace(/^\n|\n\s*$/g, '').split('\n');
      const indent = Math.min(
        ...lines
          .filter((line) => line.trim())
          .map((line) => line.match(/^\s*/)![0].length),
      );
      const owner = [
        ...source.slice(0, match.index).matchAll(/export function (\w+)/g),
      ].at(-1)?.[1];
      const family = sections.find((section) =>
        file === './main.tsx'
          ? section[2].includes(match[0])
          : owner && section[2].includes(`<${owner}`),
      )?.[1];
      return {
        family,
        title: match[1],
        id: slug(match[1]),
        file: file.slice(2),
        source,
        code: lines.map((line) => line.slice(indent)).join('\n'),
      };
    }),
  )
  .sort((a, b) => a.title.localeCompare(b.title));

export function Highlight({ code }: { code: string }) {
  const tokens = code.split(
    /("[^"\n]*"|'[^'\n]*'|`[^`]*`|\/\/[^\n]*|\b(?:import|from|const|let|return|function|export|type|if|true|false|null)\b|\b[A-Z][A-Za-z0-9]*\b)/g,
  );
  return (
    <code>
      {tokens.map((token, index) => (
        <span
          key={index}
          class={
            /^["'`]/.test(token)
              ? 'syntax-string'
              : token.startsWith('//')
                ? 'syntax-comment'
                : /^(import|from|const|let|return|function|export|type|if|true|false|null)$/.test(
                      token,
                    )
                  ? 'syntax-keyword'
                  : /^[A-Z]\w*$/.test(token)
                    ? 'syntax-component'
                    : undefined
          }
        >
          {token}
        </span>
      ))}
    </code>
  );
}

export function ExampleCode({ title }: { title: string }) {
  const example = examples.find((item) => item.title === title);
  if (!example) {
    return null;
  }
  return (
    <CodeExample
      title={title}
      code={example.code}
      label="Usage · TSX"
      source={{ label: example.file, code: example.source }}
    />
  );
}

export function CodeExample({
  title,
  code,
  label,
  source,
  preview = true,
}: {
  title: string;
  code: string;
  label: string;
  source?: { label: string; code: string };
  preview?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const visibleCode = full && source ? source.code : code;
  const bodyId = `code-${slug(title)}`;
  const toggle = (
    <Button
      size={preview ? undefined : 'compact'}
      aria-expanded={expanded}
      aria-controls={bodyId}
      onClick={() => setExpanded(!expanded)}
    >
      {expanded ? 'Collapse code' : 'View code'}
    </Button>
  );
  return (
    <div class={`example-code${expanded ? ' is-expanded' : ''}`}>
      <div class="example-code-toolbar">
        <span>{full && source ? source.label : label}</span>
        <div>
          {expanded && source && (
            <Button
              size="compact"
              variant="ghost"
              onClick={() => setFull(!full)}
            >
              {full ? 'Usage only' : 'Full source'}
            </Button>
          )}
          {expanded && (
            <Button
              size="compact"
              variant="ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(visibleCode);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? 'Copied' : 'Copy code'}
            </Button>
          )}
          {!preview && toggle}
        </div>
      </div>
      <div
        id={bodyId}
        class="example-code-body"
        hidden={!expanded && !preview}
        aria-hidden={!expanded}
      >
        <pre tabIndex={expanded ? 0 : -1} aria-label={`${title} usage`}>
          <Highlight code={visibleCode} />
        </pre>
      </div>
      {preview && <div class="example-code-toggle">{toggle}</div>}
    </div>
  );
}
