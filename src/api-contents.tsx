import { h } from 'preact';
import type { ComponentApi } from './api-types';
import { PageContents } from './page-contents';

export function ApiContents({ component }: { component: ComponentApi }) {
  if (component.directImport) {
    const { native } = component.directImport;
    return (
      <PageContents
        label="API page contents"
        items={[
          { id: 'api-import', title: 'Import' },
          native
            ? { id: 'api-options', title: 'Options' }
            : { id: 'api-props', title: 'Props' },
          native
            ? { id: 'api-callbacks', title: 'Callbacks' }
            : { id: 'api-events-and-callbacks', title: 'Events and callbacks' },
          native
            ? { id: 'api-functions', title: 'Functions' }
            : { id: 'api-methods', title: 'Methods' },
        ]}
      />
    );
  }
  if (component.widgetFields) {
    return (
      <PageContents
        label="API page contents"
        items={[
          { id: 'api-options', title: 'Options' },
          { id: 'api-widget-fields', title: 'Widget fields' },
          { id: 'api-callbacks', title: 'Callbacks' },
          { id: 'api-functions', title: 'Functions' },
          { id: 'api-examples', title: 'Examples' },
        ]}
      />
    );
  }
  const items = [
    { id: 'api-props', title: 'Props' },
    { id: 'api-events-and-callbacks', title: 'Events and callbacks' },
    { id: 'api-methods', title: 'Methods' },
  ];
  if (
    [...component.props, ...component.events].some((member) => member.inherited)
  ) {
    items.push({ id: 'api-inherited', title: 'Inherited HTML attributes' });
  }
  return <PageContents label="API page contents" items={items} />;
}
