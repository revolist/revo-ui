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

export type ExampleSource = {
  file: string;
  source: string;
};

export function ExampleCode({
  title,
  usage,
  fullSource,
}: {
  title: string;
  usage?: string;
  fullSource?: ExampleSource;
}) {
  const example = examples.find((item) => item.title === title);
  const [expanded, setExpanded] = useState(false);
  const [full, setFull] = useState(false);
  if (!example) return null;
  const source = fullSource ?? example;
  const code = full ? source.source : (usage ?? example.code);
  return (
    <div class={`example-code${expanded ? ' is-expanded' : ''}`}>
      <div class="example-code-toolbar">
        <span>{full ? source.file : 'Usage · TSX'}</span>
        <div>
          {expanded && (
            <Button
              size="compact"
              variant="ghost"
              onClick={() => setFull(!full)}
            >
              {full ? 'Usage only' : 'Full source'}
            </Button>
          )}
          {expanded && <CopyCodeButton key={String(full)} code={code} />}
        </div>
      </div>
      <div
        id={`code-${slug(title)}`}
        class="example-code-body"
        aria-hidden={!expanded}
      >
        <pre tabIndex={expanded ? 0 : -1} aria-label={`${title} usage`}>
          <Highlight code={code} />
        </pre>
      </div>
      <div class="example-code-toggle">
        <Button
          aria-expanded={expanded}
          aria-controls={`code-${slug(title)}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Collapse code' : 'View code'}
        </Button>
      </div>
    </div>
  );
}

export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="compact"
      variant="ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? 'Copied' : 'Copy code'}
    </Button>
  );
}
