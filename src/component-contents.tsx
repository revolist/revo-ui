import { h, type RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { slug } from './example-source';
import { PageContents, type ContentsItem } from './page-contents';

export function ComponentContents({
  family,
  route,
  content,
  labelsVersion,
}: {
  family: string;
  route: string;
  content: RefObject<HTMLDivElement>;
  labelsVersion: number;
}) {
  const [examples, setExamples] = useState<ContentsItem[]>([]);
  useEffect(() => {
    // Read after context subscribers have applied the loaded API labels to nested examples.
    const entries = Array.from(
      content.current?.querySelectorAll<HTMLElement>('.catalog-example') ?? [],
    ).map((element) => ({
      id: element.id,
      title: element.querySelector('h3')?.textContent?.trim() ?? '',
    }));
    setExamples(entries.filter((entry) => entry.id && entry.title));
  }, [route, content, labelsVersion]);
  const items = [
    ...examples,
    {
      id: `${slug(family)}-api`,
      title: 'API reference',
    },
  ];
  return (
    <PageContents
      label="Component page contents"
      items={items}
      restoreFragment={false}
    />
  );
}
